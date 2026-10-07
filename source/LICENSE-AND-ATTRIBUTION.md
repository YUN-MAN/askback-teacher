# 授權與出處 / Licence and attribution

## 影片與字幕 / Source video and subtitles

本包 `videos/` 與 `subtitles/` 的全部內容取自 **均一教育平台 Junyi Academy**
（財團法人均一平台教育基金會）官方 YouTube 頻道：

- **均一自製／委製課程**：V01–V06、V09–V11、V18（國小自然與數學、國中數學、高中數學）
- **「均一 x 酷課雲」合製系列**（臺北市政府教育局酷課雲）：V08、V15–V17、V19、V20
- **教師個人提供的教學影片**：V04（朱志青老師）、V12（陳信羽老師）、V13 與 V14
  （新竹光華國中簡志祥老師生物實驗影片）
- **引進內容**：V07 為 Google CS First 中文版

V11 為 103 年國中教育會考數學科試題解析，題目出自國中教育會考，影片為均一的解題講解。

均一聲明其課程內容與頻道影片「除特別標示外」採以下授權。本包 20 部影片的說明欄皆未另行
標示授權，故依此預設聲明適用。合製系列與教師個人提供的影片，於正式對外發布前建議再向均一
確認一次。

**字幕**：`subtitles/` 內 9 份字幕（V01、V02、V07、V08、V15–V17、V19、V20）為頻道發布的人工 zh-TW 字幕軌，授權同上；雙語軌只保留中文行。其餘 11 部頻道沒有發布字幕，本包也不附。

- 授權：**CC BY-NC-SA 3.0 TW**
- 授權條款全文：https://creativecommons.org/licenses/by-nc-sa/3.0/tw/
- 均一授權說明頁：https://www.junyiacademy.org/about/licence
- 官方頻道：https://www.youtube.com/@JunyiAcademy

每部影片的原始標題、來源網址、時長與檔案雜湊記錄於 `video_manifest.json`。
`videos/` 中的 MP4 為**轉碼版本**（降低解析度以縮小體積），完整片長與時間軸均未變動。

## 本作業新增的內容 / Added material

`cases.jsonl` 的提問、學習者背景與迷思描述，以及助教包 `reference_all.json`
的參考重點與 40 道遷移題，以及 `ASSIGNMENT.md` 等說明文件，
均為本作業新作。由於這些內容是基於上述 CC BY-NC-SA 素材的改作，依 **ShareAlike**
條款，同樣以 **CC BY-NC-SA 3.0 TW** 釋出。

## 程式工具 / Tools

`prepare_case.py` 及 `build/` 下的產製腳本為本作業新作，
採 **MIT** 授權。不包含任何模型權重。

## 使用限制 / Restrictions

1. **非商業使用**。本素材僅供教學與研究，不得作商業用途。
2. **保留姓名標示**。任何再利用須標明均一教育平台為原始來源。
3. **相同方式分享**。基於本素材的改作須以相同授權釋出。
4. **不得暗示背書**。均一平台與影片中的原講者並未認可本作業產出的任何 AI 合成內容。
   所有生成影片必須標示「AI 生成教學示範，非原講者本人」。
5. **無聲紋／肖像授權**。本包不包含原講者的聲音或肖像克隆授權。

## 若要公開發布 / If you publish this

把本素材或其衍生內容放上公開 repo 時，必須一併保留本檔案與 `video_manifest.json`，
並在 repo 根目錄說明素材來源與授權。ShareAlike 會延伸到你的衍生內容。
