---
name: askback-teacher
description: Turn a cut-off Junyi Academy lesson (prefix.mp4 + optional prefix.vtt + case_input.json in input/) and one student question into a 30–90 s supplementary teaching video in Traditional Chinese, using Remotion motion graphics and a Taiwan-Mandarin voice. Use when asked to make an AskBack / AI-teacher supplementary video for a case in input/.
---

# AskBack AI Teacher — agent workflow

You are the teacher. You read the case, write the lesson, and write one animated scene.
Scripts do the rest (voice, render, checks). Follow the steps in order. Do not skip a check.

**Final output:** `output/answer.mp4` in the folder that contains `input/` (render.sh copies it there and prints the path).
**Hard rules** (graded; `check.py` and `LessonFrame` enforce most of them):
- 30–90 s long. Picture **and** voice.
- Every frame shows 「AI 生成教學示範，非原講者本人」 (automatic via `LessonFrame`; never remove it).
- Use only content from before the question time. Read only files in `input/`.
- Keep the original video's teaching style (see §4). Do not use the original speaker's voice or face.
- Traditional Chinese (zh-TW) for all on-screen text and narration.

## 0. Setup (once, ~3 min)

```bash
cd <this repo>
./setup.sh                 # Node 22 + Remotion + headless Chrome, Python venv, fonts, ffmpeg if missing
export PATH="$HOME/.local/bin:$PATH"   # setup.sh installs missing tools here; repeat in every new shell
./setup_local_tts.sh       # OPTIONAL, needs an NVIDIA GPU: human-sounding local voice (BreezyVoice)
```
No API keys are needed. Without the GPU voice, `tts.py` uses edge-tts automatically.
If `setup_local_tts.sh` fails, continue with edge-tts. A video with a plainer voice beats no video.

## 1. Look at the case

```bash
.venv/bin/python pipeline/look.py <path>/input --out work/<ID>/look     # <ID> = case_id in case_input.json
```
Then read all of these: `input/case_input.json`, `work/<ID>/look/transcript.txt`,
`work/<ID>/look/contact.jpg` (8 frames), `work/<ID>/look/last.jpg` (the moment of the question).
Write down for yourself: grade, the misconception (`learner_profile.misconception`), what the video
already taught (`known_concepts`, `context_summary`, transcript), and the visual style (background,
colours, fonts, characters, notation).

## 2. Plan the explanation (ELI5)

Find **one picture** that makes the misconception visibly wrong. Examples that worked:

| Case | Misconception | The picture |
|---|---|---|
| V11 math √ | √a+√b = √(a+b) | √n is the side of a square of area n. Sides 3+4=7, but the merged square has side 5. Then √2 = one apple: 3 apples + 15 apples. |
| V19 Lenz's law | induced field always opposite | Flux = count the arrows through the coil (2→6→2). Coil "hates change": more → opposite arrows, fewer → same-direction arrows. |
| V01 insects | small + crawls = insect | Pull the ant apart into 3 pieces; count 6 legs on the middle piece; the spider has 2 pieces and 8 legs. |

Structure (7–10 beats): **hook** (repeat the question, say "let's check") → **show** (the picture,
2–4 beats) → **rule** (one sentence the student can remember) → **apply** to the student's own numbers
or example → **back** (send the student back to the video, naming what comes next without spoiling it).
Reuse the original video's own examples (its numbers, its apparatus, its characters).
Stay correct: check every number and every physics/biology statement twice.

## 3. Write `work/<ID>/script.json`

```json
{
  "case_id": "V11", "fps": 30,
  "voices": {"teacher": "zh-TW-HsiaoChenNeural"},
  "local_voices": {"teacher": "teacher"},
  "beats": [
    {"id": "hook", "speaker": "teacher", "text": "spoken text", "caption": "on-screen caption"}
  ]
}
```
`voices` maps each speaker to an edge-tts voice (fallback). `local_voices` maps each speaker to a
BreezyVoice voice: `teacher`, `kitten` or `kitten_bright`. `caption` is optional (defaults to `text`).

Writing rules (plain language, ASD-STE100 style, adapted to Chinese):
- One idea per beat. Narration ≤ 40 characters per sentence, captions ≤ 22 characters.
- Active voice. Same word for the same thing every time (do not switch 磁通量/通量/磁力線數).
- Spoken `text`: write numbers and symbols as words (「根號十八」, not √18; 「D 選項」 → 「選 D」).
  Avoid rare four-character idioms in speech; the TTS may misread them. Captions may use symbols.
- Dialogue lessons: give each character a `speaker` and a voice. Use `kitten_bright` for a child/animal,
  `teacher` for the adult. edge-tts voices: zh-TW-HsiaoChenNeural, zh-TW-HsiaoYuNeural, zh-TW-YunJheNeural.

Voice it and get the timing (re-run after every text change):
```bash
.venv/bin/python pipeline/tts.py work/<ID>/script.json --out remotion/public/<ID>
```
If the voice service is down, wait a minute and rerun; `tts.py` already retries, switches to another zh-TW
voice, and uses OpenAI speech when `OPENAI_API_KEY` is set. It fails if the total is outside 30–90 s. Shorten or extend beats, then re-run.
**Verify pronunciation** (GPU voice): `cd tts_local && ../.venv/bin/python asr_check.py ../remotion/public/<ID>/beat_*.wav`.
For any wrong line: rephrase it (best), or add bopomofo after a character (`黏[:ㄋㄧㄢ2]`), then
`ASKBACK_TTS=breezy BEST_OF=4 RETAKE=5,8 .venv/bin/python pipeline/tts.py ...` to redo only beats 5 and 8.

## 4. Write the scene `remotion/src/lessons/<ID>.tsx`

Copy the closest example and change it. Register it in `remotion/src/lessons/index.ts`.

| Original style (`style` in the case) | Start from | Look |
|---|---|---|
| 電子黑板手寫 / 手寫解題 | `lessons/V11.tsx` | black board, yellow-green chalk handwriting (`Write`, `Sqrt`), red marks |
| 動畫角色劇 | `lessons/V01.tsx` | pastel scenes, `Cat`/`Frog` dialogue (`Bubble`), quiz-card recap |
| 插畫動態圖卡 | `lessons/V19.tsx` | lined notebook paper, flat SVG apparatus, counters, rule card |
| 投影片圖解 / 投影片＋立體圖形 | `lessons/V19.tsx` layout | white slides, title bar, bullets that reveal one by one, tables |
| 實驗實拍 | `lessons/V19.tsx` layout | clean schematic drawings of the apparatus in the same observation order |
| 真人講師＋螢幕錄影 | `lessons/V11.tsx` layout | a mock screen (e.g. Scratch blocks) that lights up step by step |

Kit (`remotion/src/kit/`):
- `LessonFrame` — wrap everything. Adds fonts, the voice, captions and the AI label.
- `useAt()` — `at('beatId', 0.5)` = the frame halfway through that beat. **Key every animation to a
  beat, never to seconds**, so picture and voice stay in sync.
- `useProgress(from, dur)`, `FadeIn`, `Pop`, `Write` (handwriting reveal), `DrawPath`, `Arrow`, `Cross`,
  `Tick`, `CircleMark`, `Sqrt`, `Cat`, `Frog`, `Bubble` (`until` hides it), `useTalking`.

Motion-graphics rules:
1. Show, then tell: the picture moves while the voice explains it.
2. Make abstract things countable or measurable (cells, arrows, apples, numbered legs).
3. One focus at a time: dim the rest to ~30 %.
4. Big: main text ≥ 36 px on the 1280×720 canvas. Keep y > 600 free (captions), top-right free (AI label).
5. React rule: never call a hook inside a condition or inside JSX — compute values first.

Preview stills before the full render (cheap, ~5 s each):
```bash
pipeline/sheet.sh <ID> out/<ID>_sheet.jpg 300 700 1200 1600     # frames = 30 × seconds
```
Open the sheet image. Fix overlaps, clipped text and empty areas. Repeat until clean.

## 5. Render and check

```bash
./render.sh <ID>                 # voice → render → keyframes → check → ./output/answer.mp4
SKIP_TTS=1 ./render.sh <ID>      # after visual-only changes
```
All commands in this file run from the repo folder. If the repo is not in the same folder as `input/`,
run render from the folder that contains `input/` instead: `<repo>/render.sh <ID>`.
Confirm that `output/answer.mp4` exists next to `input/` before you finish.

`check.py` must print PASS. Then extract 3 frames and look at them once more:
`ffmpeg -ss 20 -i output/<ID>.mp4 -frames:v 1 out/check.jpg`.

## 6. Done

Report: the output path, the length, the one-sentence idea, and any line you could not verify.

## Reference

- `docs/` — public demo page with the three example videos (GitHub Pages).
- `work/V01|V11|V19/script.json` + `remotion/src/lessons/V01|V11|V19.tsx` — complete worked examples.
- `pipeline/prepare_case.py` — make an `input/` folder from the full course pack (for testing).
- `source/` — the assignment spec and the material licence. Source videos are not in this repo.
