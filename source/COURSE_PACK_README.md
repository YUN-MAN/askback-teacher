# askback-junyi

「AskBack：AI 老師」作業的均一版素材包。作業規格見 [ASSIGNMENT.md](ASSIGNMENT.md)。

## 內容

| 檔案 | 說明 |
|---|---|
| `index.html` | 題目瀏覽頁：影片、提問、提問時間，以及繳交說明 |
| `ASSIGNMENT.md` | 作業規格：要做什麼、怎麼繳交、怎麼評分 |
| `videos/V01–V20.mp4` | 20 部教學影片（完整片長，轉碼縮小，橫跨三個年段與九種製作風格） |
| `subtitles/V**.vtt` | 9 部影片的頻道人工字幕（其餘 11 部頻道沒有字幕） |
| `cases.jsonl` | 20 題的提問時間、提問與學生背景 |
| `prepare_case.py` | 把一題裁切成只到提問時間的輸入 |
| `video_manifest.json` | 每部影片的來源、授權、時長與雜湊 |
| `checksums.sha256` | 全部檔案的雜湊 |

> **字幕**：頻道有發布人工字幕的 9 部（V01、V02、V07、V08、V15–V17、V19、V20）附在 `subtitles/`；其餘 11 部頻道沒有字幕。

## 繳交

只交一個 skill 連結。助教會把連結交給 Claude Code 或 Codex，Agent 能下載並成功產出補充教學影片即可。skill 內容不另外規定。

## 自己先測一次

```bash
python3 -m pip install imageio-ffmpeg   # 若系統沒有 ffmpeg
python3 prepare_case.py V01 --out test
```

把 `test/V01/` 改名成 `input/`，在同一層開啟 Claude Code 或 Codex，貼上 `index.html` 繳交說明裡的指令。

## 驗證素材完整性

```bash
shasum -a 256 -c checksums.sha256
```

## 授權

影片來自均一教育平台 Junyi Academy，採 CC BY-NC-SA 3.0 TW。詳見 [LICENSE-AND-ATTRIBUTION.md](LICENSE-AND-ATTRIBUTION.md)。
