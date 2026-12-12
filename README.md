# GPT 6.3 Astra 作品展示

[進入展示頁](https://www.bloss0m.com/gpt-6.3-astra-sample/)

四個創作實驗。晨星牧場包含初版之後陸續加入的繁育、照護與聯賽功能。

| 作品 | 體驗 | 原始碼 |
| --- | --- | --- |
| The Last Light | [30 秒短片](https://www.bloss0m.com/gpt-6.3-astra-sample/the-last-light.mp4) · [分鏡](docs/shots.jpg) | [Python 3D 場景、動畫與音效](src/film) |
| 群島紀元 | [觀察 100 位居民](https://www.bloss0m.com/gpt-6.3-astra-sample/Islefolk.html) | [單檔 HTML](docs/Islefolk.html) |
| 晨星牧場 | [培養小馬與參加聯賽](https://www.bloss0m.com/gpt-6.3-astra-sample/StrideLab.html) | [Three.js 遊戲與測試](src/stride) |
| 劍落無聲 | [守住霧隱山門](https://www.bloss0m.com/gpt-6.3-astra-sample/SilentSword.html) | [單檔 HTML](docs/SilentSword.html) · [原始與美術提示詞](src/silent-sword) |

## 執行與更新

在專案根目錄執行 `python -m http.server 8000 --directory docs`，開啟 http://localhost:8000/。

GitHub Pages 直接發布 main 分支的 /docs。更新靜態檔案並推送至 main 即可重新部署。

晨星牧場需支援 WebGL 2。存檔留在目前瀏覽器，從離線版搬到網站時請先匯出 JSON，再於網站匯入。修改遊戲後可在 src/stride 執行以下指令更新發行檔。

```sh
npm install
node build.cjs ../../docs/StrideLab.html
```

動畫製作環境與輸出步驟見 [製作說明](src/film/README.txt)。遊戲建置與測試見 [牧場說明](src/stride/README.txt)。
