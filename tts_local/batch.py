#!/usr/bin/env python
"""BreezyVoice batch synthesis (model loaded once).

Usage:
  batch.py jobs.json            # [{"text": "...", "voice": "teacher", "out": "a.wav"}, ...]
  batch.py -                    # same JSON on stdin
  batch.py --text T --voice V --out O   # single item (used by synth.sh)

Voices live in voices/<name>.wav + voices/<name>.txt (prompt transcript).
Output: 22050 Hz mono 16-bit wav. Exit code != 0 if any item failed.
Manual pronunciation fixes: append bopomofo after a character, e.g. "長[:ㄔㄤ2]",
or add word rules to polyphones.tsv. Polyphones are otherwise auto-tagged by G2PW.
Options/env: --best-of N / BEST_OF=N  (pick most intelligible of N takes via Whisper; ~N x slower)
             --seed S / SEED=S, BREEZY_ASR=medium|small, BREEZY_TEXT_MODE=trad|simp
"""
import argparse, json, os, re, sys, time, types

HERE = os.path.dirname(os.path.abspath(__file__))
BV = os.path.join(HERE, "BreezyVoice")
sys.path[:0] = [BV, os.path.join(BV, "third_party", "Matcha-TTS")]
MODEL = os.environ.get("BREEZY_MODEL", "MediaTek-Research/BreezyVoice-300M")


def load_jobs(args):
    if args.text is not None:
        return [{"text": args.text, "voice": args.voice, "out": args.out}]
    raw = sys.stdin.read() if args.jobs == "-" else open(args.jobs, encoding="utf-8").read()
    return json.loads(raw)


def clean(text):
    # Normalise whitespace/ASCII punctuation the model handles poorly; keep [:bopomofo] tags.
    text = re.sub(r"\s+", "", text.strip())
    text = text.translate(str.maketrans({",": "，", "!": "！", "?": "？", ";": "；", ":": "：", "~": "～"}))
    text = re.sub(r"[…⋯]+", "，", text)
    if not re.search(r"[。！？]$", text):
        text += "。"
    return text


def chunks(text, max_chars=50):
    """Split at 。！？ but merge short sentences (very short chunks like 「我懂了！」 come out mumbled)."""
    out = []
    for sent in [x for x in re.split(r"(?<=[。！？])", text) if x.strip()]:
        n = lambda t: len(re.sub(r"\[.*?\]", "", t))
        if out and n(out[-1]) + n(sent) <= max_chars:
            out[-1] += sent
        else:
            out.append(sent)
    return out


def load_overrides():
    """polyphones.tsv: <word>\t<word with [:bopomofo] tags>, e.g. 邊長\t邊長[:ㄔㄤ2]"""
    rules, path = [], os.path.join(HERE, "polyphones.tsv")
    if os.path.isfile(path):
        for line in open(path, encoding="utf-8"):
            if line.strip() and not line.startswith("#") and "\t" in line:
                a, b = line.rstrip("\n").split("\t", 1)
                rules.append((a, b))
    return sorted(rules, key=lambda r: -len(r[0]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("jobs", nargs="?")
    ap.add_argument("--text"); ap.add_argument("--voice"); ap.add_argument("--out")
    ap.add_argument("--seed", type=int, default=int(os.environ.get("SEED", 1234)))
    ap.add_argument("--best-of", type=int, default=int(os.environ.get("BEST_OF", 1)),
                    help="synthesize up to N takes, keep the one whose Whisper transcript best matches the text")
    args = ap.parse_args()
    if args.text is None and args.jobs is None:
        ap.error("give a jobs JSON path, '-' or --text/--voice/--out")
    jobs = load_jobs(args)
    for j in jobs:
        for k in ("text", "voice", "out"):
            if not j.get(k):
                sys.exit(f"[batch] job missing '{k}': {j}")
        if not os.path.isfile(os.path.join(HERE, "voices", j["voice"] + ".wav")):
            sys.exit(f"[batch] unknown voice '{j['voice']}' (see {HERE}/voices)")

    t0 = time.time()
    import torch, soundfile as sf
    from single_inference import CustomCosyVoice, get_bopomofo_rare
    from g2pw import G2PWConverter
    import torchaudio.functional as AF

    def load_wav(path, sr):  # soundfile instead of torchaudio's sox backend (segfaults here)
        data, orig = sf.read(path, dtype="float32", always_2d=True)
        wav = torch.from_numpy(data.mean(axis=1)).unsqueeze(0)
        return AF.resample(wav, orig, sr) if orig != sr else wav
    import opencc
    cv = CustomCosyVoice(MODEL)
    g2p = G2PWConverter()
    s2t, t2s = opencc.OpenCC("s2twp"), opencc.OpenCC("t2s")
    overrides = load_overrides()
    simplify = os.environ.get("BREEZY_TEXT_MODE", "trad") == "simp"

    def prep(text):
        """Traditional text -> model input with auto/override bopomofo for polyphones.
        G2PW runs on the *Traditional* text (BreezyVoice's own pipeline simplifies first,
        which made G2PW mis-read e.g. 邊長 as ㄓㄤ3)."""
        text = clean(text)
        if re.search(r"[0-9A-Za-z%]", re.sub(r"\[.*?\]", "", text)):  # digits/latin -> WeText, back to Trad
            text = clean(s2t.convert(cv.frontend.zh_tn_model.normalize(text)).replace(".", "。"))
        for a, b in overrides:
            text = re.sub(re.escape(a) + r"(?!\[)", b, text)
        text = get_bopomofo_rare(text, g2p)
        if simplify:
            text = t2s.convert(text)  # bopomofo tags are unaffected
        return text
    print(f"[batch] model loaded in {time.time() - t0:.1f}s", file=sys.stderr, flush=True)

    asr = None
    if args.best_of > 1:  # openai-whisper (torch, same CUDA) to pick the most intelligible take
        import whisper
        asr = whisper.load_model(os.environ.get("BREEZY_ASR", "medium"),
                                 download_root=os.path.join(os.environ.get("HF_HOME", HERE), "whisper"))
        print(f"[batch] ASR loaded ({time.time() - t0:.1f}s total)", file=sys.stderr, flush=True)
    digits = str.maketrans("0123456789", "零一二三四五六七八九")

    def cer(ref, audio):
        import numpy as np
        wav16 = AF.resample(torch.from_numpy(audio).unsqueeze(0), 22050, 16000).squeeze(0).numpy().astype(np.float32)
        hyp = asr.transcribe(wav16, language="zh", fp16=True, initial_prompt="以下是繁體中文的句子。")["text"]
        norm = lambda t: re.sub(r"[^\u4e00-\u9fff]", "", t2s.convert(re.sub(r"\[.*?\]", "", t)).translate(digits))
        r, h = norm(ref), norm(hyp)
        d = list(range(len(h) + 1))  # Levenshtein
        for i, rc in enumerate(r, 1):
            prev, d[0] = d[0], i
            for k, hc in enumerate(h, 1):
                prev, d[k] = d[k], min(d[k] + 1, d[k - 1] + 1, prev + (rc != hc))
        return d[len(h)] / max(len(r), 1), hyp

    def prompt_features(name):
        wav = os.path.join(HERE, "voices", name + ".wav")
        txt = os.path.join(HERE, "voices", name + ".txt")
        cache = os.path.join(HERE, "voices", ".cache", name + ".pt")
        stamp = (os.path.getmtime(wav), os.path.getmtime(txt))
        if os.path.isfile(cache):
            c = torch.load(cache)
            if c.get("stamp") == stamp:
                return c["pin"]
        ptxt = open(txt, encoding="utf-8").read().strip()
        pin = cv.frontend.frontend_zero_shot("。", prep(ptxt), load_wav(wav, 16000))
        os.makedirs(os.path.dirname(cache), exist_ok=True)
        torch.save({"stamp": stamp, "pin": pin}, cache)
        return pin

    def synth(pin, text, seed):
        torch.manual_seed(seed); torch.cuda.manual_seed_all(seed)
        pieces = []
        with torch.no_grad():
            for sent in chunks(text):
                tok, tok_len = cv.frontend._extract_text_token(sent)
                pieces.append(cv.model.inference(**{**pin, "text": tok, "text_len": tok_len})["tts_speech"])
        return torch.cat(pieces, dim=1).squeeze(0).numpy()

    voices, failed = {}, 0
    for j in jobs:
        t1 = time.time()
        try:
            name = j["voice"]
            if name not in voices:  # speech tokens / mel / speaker embedding, cached on disk
                voices[name] = prompt_features(name)
            text = prep(j["text"])
            best = None
            for n in range(max(1, args.best_of)):
                audio = synth(voices[name], text, args.seed + n)
                if audio.size == 0 or float(abs(audio).max()) < 1e-3:
                    continue
                score, hyp = cer(j["text"], audio) if asr else (0.0, "")
                if best is None or score < best[0]:
                    best = (score, audio, hyp, n)
                if score == 0:
                    break
            if best is None:
                raise RuntimeError("empty/silent output")
            score, audio, hyp, n = best
            out = os.path.abspath(j["out"])
            os.makedirs(os.path.dirname(out), exist_ok=True)
            tmp = out + ".part.wav"
            sf.write(tmp, audio, 22050, subtype="PCM_16")
            fx = os.path.join(HERE, "voices", name + ".fx")  # optional ffmpeg -af post-filter (e.g. pitch up)
            if os.path.isfile(fx):
                import subprocess
                tmp2 = out + ".fx.wav"
                subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", tmp, "-af",
                                open(fx).read().strip(), "-ar", "22050", "-ac", "1", "-c:a", "pcm_s16le", tmp2],
                               check=True)
                os.replace(tmp2, tmp)
            os.replace(tmp, out)
            extra = f" take={n} cer={score:.2f} asr={hyp}" if asr else ""
            print(f"[batch] ok {out} dur={audio.size / 22050:.2f}s wall={time.time() - t1:.2f}s text={text}{extra}",
                  file=sys.stderr, flush=True)
        except Exception as e:  # keep going, report at end
            failed += 1
            print(f"[batch] FAIL {j.get('out')}: {e!r}", file=sys.stderr, flush=True)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
