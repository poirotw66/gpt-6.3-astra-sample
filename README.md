# GPT 6.3 Astra 作品展示

[進入展示頁](https://www.bloss0m.com/gpt-6.3-astra-sample/)

一部短片與四款瀏覽器遊戲。展示頁保留原始提示詞，以下遊戲連結指向持續更新的版本。

| 作品 | 體驗 | 原始碼 |
| --- | --- | --- |
| The Last Light | [30 秒短片](https://www.bloss0m.com/gpt-6.3-astra-sample/the-last-light.mp4) · [分鏡](docs/shots.jpg) | [Python 3D 場景、動畫與音效](src/film) |
| 群島紀元 | [追蹤家族與開拓航線](https://www.bloss0m.com/gpt-6.3-astra-sample/Islefolk.html) | [單檔 HTML](docs/Islefolk.html) · [玩法與測試](src/islefolk) |
| 晨星牧場 | [佈置牧場、培養小馬與參加聯賽](https://www.bloss0m.com/gpt-6.3-astra-sample/StrideLab.html) | [Three.js 遊戲與測試](src/stride) |
| 劍落無聲 | [選俠出陣與合成武學](https://www.bloss0m.com/gpt-6.3-astra-sample/SilentSword.html) | [單檔 HTML](docs/SilentSword.html) · [原始與美術提示詞](src/silent-sword) |
| 殘照 | [練習太刀反擊與挑戰五擊試煉](https://www.bloss0m.com/gpt-6.3-astra-sample/Afterglow.html) · [極限示範](docs/Afterglow-Extreme.mp4) | [TypeScript 原始碼、操作與測試](src/afterglow) · [初版提示詞](src/afterglow/One-Prompt.md) |

## 執行與更新

在專案根目錄執行 `python -m http.server 8000 --directory docs`，開啟 http://localhost:8000/。

GitHub Pages 直接發布 main 分支的 /docs。更新靜態檔案並推送至 main 即可重新部署。

四款遊戲都在目前瀏覽器保存進度。《群島紀元》從右上選單手動存讀。《劍落無聲》結算後保留悟性與修行等級。《晨星牧場》需支援 WebGL 2，從離線版搬到網站時請先匯出牧場 JSON，再於網站匯入。《殘照》使用 WebGL 2，以鍵鼠或 Xbox 手把操作，練習紀錄存在目前瀏覽器。

修改《晨星牧場》後可在 src/stride 執行以下指令更新發行檔。

```sh
npm install
node build.cjs ../../docs/StrideLab.html
```

《殘照》的離線單檔重建與測試步驟見 [修練場說明](src/afterglow/README.md#本機重建)。

動畫製作環境與輸出步驟見 [製作說明](src/film/README.txt)。遊戲建置與測試見 [牧場說明](src/stride/README.txt)。
