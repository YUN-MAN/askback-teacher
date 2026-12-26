# AskBack AI 老師（均一版）

學生看教學影片時卡住了。這個 skill 讀「影片到發問那一秒」和「學生的問題」，
做一支 30–90 秒的補充教學影片。影片用原片的教法，解開學生的誤解，最後帶回原片。

**示範頁（三支成品影片）：https://jimmynycu.github.io/askback-skill/**

> 每一支影片都標示「AI 生成教學示範，非原講者本人」。

## 給 AI 代理（Claude Code / Codex）

讀 [`SKILL.md`](SKILL.md)，照步驟做。助教只需要在 `input/` 的上一層說一句：

```
請下載這個 repo：https://github.com/YUN-MAN/askback-teacher ，完整讀過它的說明後，照它的做法為 input/ 裡的這一題產生補充教學影片。
```

成品：`./output/answer.mp4`。

## 給人看：系統怎麼運作

1. **看影片。** `look.py` 擷取 8 張畫面。沒有字幕時，用 Whisper 聽寫。
2. **找誤解。** AI 代理讀問題和學生背景，找出想錯的地方。
3. **寫旁白。** 代理把解釋切成 7–10 個短句（段落）。一句只講一件事。
4. **配語音。** `tts.py` 把每個段落念成一個音檔。有 GPU 時用 BreezyVoice（台灣口音），沒有時用 edge-tts。
5. **做動畫。** 代理寫一個 Remotion 場景。每個動作綁在一個段落上，所以畫面和聲音同步。
6. **檢查。** `check.py` 檢查長度、聲音和畫面。不合格就停止。

動畫的 3 個規則：

- 先有聲音，再有畫面。音檔長度決定畫面時間。
- 每個動作綁在段落上，不綁在秒數上。
- 把抽象的東西變成看得到：根號變成正方形的邊，磁通量變成可以數的箭頭。

## 自己做一次

需要：Linux、ffmpeg、git、網路。GPU 可有可無。

```bash
git clone https://github.com/YUN-MAN/askback-teacher && cd askback-teacher
./setup.sh                      # 安裝 Node、Remotion、Python 套件、字型
./setup_local_tts.sh            # 選用：GPU 上的台灣口音語音（約 8 GB）

# 重現三支示範影片（旁白音檔已在 repo 裡，所以不用重新配音）
SKIP_TTS=1 ./render.sh V11
SKIP_TTS=1 ./render.sh V19
SKIP_TTS=1 ./render.sh V01
```

做新的一題：把課程素材包的影片放好，然後：

```bash
python3 pipeline/prepare_case.py V04 --root <素材包資料夾> --out test   # 產生 test/V04/
mv test/V04 input
# 再請 AI 代理照 SKILL.md 做
```

## 資料夾

| 路徑 | 內容 |
|---|---|
| `SKILL.md` | 給 AI 代理的完整流程 |
| `pipeline/` | `look.py` 看影片、`tts.py` 配音、`check.py` 檢查、`sheet.sh` 預覽、`prepare_case.py` 準備題目 |
| `remotion/src/kit/` | 動畫元件：手寫、根號、打勾打叉、箭頭、角色、AI 標示、字幕 |
| `remotion/src/lessons/` | 三支示範影片的場景（V01、V11、V19） |
| `remotion/public/<ID>/` | 每支影片的旁白音檔和時間表 |
| `work/<ID>/script.json` | 每支影片的旁白稿 |
| `tts_local/` | 本機語音（BreezyVoice）的程式和示範聲音 |
| `docs/` | 示範網頁和三支成品影片（GitHub Pages） |
| `source/` | 作業說明、題目清單、素材授權 |

## 授權

- 程式碼：MIT（見 `LICENSE`）。
- 原始教材：均一教育平台 Junyi Academy，CC BY-NC-SA 3.0 TW（見 `source/LICENSE-AND-ATTRIBUTION.md`）。
  成品影片是改作，所以同樣採 CC BY-NC-SA 3.0 TW，只限非商業使用。均一平台和原講者沒有背書。
- 原始影片不放在這個 repo。請從課程素材包取得。
- 示範聲音：BreezyVoice 與 CosyVoice 內建的示範音檔（Apache-2.0），見 `tts_local/voices/SOURCES.txt`。
- 字型：Noto Sans TC、霞鶩文楷 TC（SIL OFL）。
- Remotion 對個人和 3 人以下團隊免費；公司使用請看 Remotion 授權。
