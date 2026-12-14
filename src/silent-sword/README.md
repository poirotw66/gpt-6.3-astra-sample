# 劍落無聲

[線上試玩](https://www.bloss0m.com/gpt-6.3-astra-sample/SilentSword.html) · [單檔遊戲與原始碼](../../docs/SilentSword.html)

下載 HTML 後即可離線遊玩。用 WASD、方向鍵或拖曳移動，空白鍵或輕功按鈕閃避。拾取碧玉後以 1、2、3 或點選修習武學。守住陣地 90 秒，再擊敗赤霄樓主。

## 俠客與試煉

點「踏入江湖」沿用上次選擇，或從「換俠客與場景」自由搭配三名俠客和三個場景。霧隱劍客以流雲劍追擊近敵，雪嶺女俠每秒施展落梅針，蓮池武僧每 1.36 秒施展驚濤掌。所有角色都可修習其他武學。

每隔 12 秒，霧隱山門的秋風會吸回附近碧玉，雪嶺古寺的風雪會讓尋常敵人減速一半、持續 4 秒，月夜蓮池會綻放一朵青蓮、持續 6 秒。站在蓮花範圍內每秒回復 6 點氣血。

## 武學合成與修行

同一局內修得下列兩門武學，就會自動合成。七門武學和三門絕學各有專屬圖示。合成後，戰鬥欄會以絕學圖示取代主招圖示，右下角仍顯示主招重數。升級卡會標示能合成的招式，暫停時可查閱秘笈。

| 絕學 | 主招二重 | 心法或招式一重 | 效果 |
| --- | --- | --- | --- |
| 萬劍歸宗 | 流雲劍 | 星羅陣 | 每輪首劍第一次命中時向八方射出劍光 |
| 冰魄銀針 | 落梅針 | 踏雪行 | 飛針凍結尋常敵人 1.2 秒 |
| 金剛伏魔 | 驚濤掌 | 歸元訣 | 消除掌風內的紫芒，命中敵人時回復 3 點氣血 |

勝利或戰敗時每擊退 10 人可得 1 點悟性，每名護法另給 2 點，樓主另給 8 點。放棄本局不結算。於「修行」提升氣血上限、吸玉範圍或縮短輕功冷卻。每項最多三重，依序消耗 5、10、15 點悟性。所有俠客共用進度。

遊戲會在本機瀏覽器保存俠客、場景、悟性、修行重數和各場景戰績。清除瀏覽器資料或換裝置會失去進度。若無法寫入本機，進度只有當前頁面能用。

## 山門與樓主

角色會面向移動方向，停步時保留朝向。山門標示起點，竹林、紅楓和石燈可穿越，靠近時會淡出。

第 30 秒登場的斷風護法會沿箭頭突進，第 60 秒的紫蓮護法會向四周放出紫芒。擊敗護法會吸回場上散落的碧玉，赤丹仍留在原地。升級選單會顯示選取後的招式效果。

第 90 秒登場的赤霄樓主依序使用三招。落星陣會在紅圈填滿時落下，赤霞輪會沿紫色光線發射，破雲突會沿箭頭直衝。看到箭頭時往側面移動即可避開。樓主半血後進入焚血狀態，落星陣由三處增加至五處，赤霞輪由十二道增加至十八道，出招間隔縮短。

## 本機驗證

在已安裝 Google Chrome 並可載入 Playwright 的環境，於專案根目錄執行 `node src/silent-sword/smoke.cjs`。測試涵蓋鍵盤、拖曳、輕功、升級選招、兩種視窗尺寸下的護法與樓主招式、勝利及重新開局。另執行 `node src/silent-sword/journey.cjs` 檢查圖集解碼、九種俠客與場景組合的固定種子模擬通關、絕學效果、地圖事件、修行與讀檔失敗時的行為。

## 原始提示詞

我想做一款類似吸血鬼倖存者的金庸武俠風格的這種吸血鬼倖存者的遊戲類型的遊戲。你可以快速給我一個非常精細的 demo。

## ImageGen 美術提示詞

原版三張 PNG 與十張 WebP 均已嵌入 HTML。三名俠客各有正面、背面與側面步態，左右共用側面翻轉。三地的庭院物件各用一張圖集，每地各有地面材質。斷風護法、紫蓮護法與焚血樓主共用一張橫排圖集。下方保留原版三張圖的提示詞。新角色、護法、樓主變身與場景的[八張素材提示詞及尺寸](artwork.md)另列。

### 水墨封面

```text
Create a cinematic 16:9 wide title screen key art for an original Chinese wuxia indie game. Stunning traditional expressive Chinese ink wash painting with dramatic dry brush edges, ink spatter, aged ivory rice paper granulation, smoky desaturated dark jade mountains and a single vermilion sun. On the right third a large dynamic lone wandering swordsman seen from behind in three-quarter view with bamboo conical hat, black and dark teal flowing layered robes, long vivid scarlet scarf streaming to the right, perched on rocky pine cliff, sword glinting, contemplating a distant towering pagoda amid mist and jagged peaks. Flock of tiny black birds above mist. LEFT 43% is pale warm blank parchment mist with very faint mountain silhouettes at bottom, for future menu. Absolutely NO text, letters, seals or interface. Masterful detailed painterly concept art.
```

### 青石庭院

```text
Square seamless tileable game background texture. Straight orthographic overhead birds eye view looking straight down onto the floor of an ancient Chinese wuxia temple courtyard. Hand painted in detailed moody ink wash, mid tone muted cool jade grey stone paving large worn rectangular flagstones with very soft darker seams, moss in cracks, faint worn taoist circular carvings on a few stones, sparse tiny scattered russet maple leaves, soft dappled bamboo leaf shadows cast across stones. Uniform brightness to all edges, understated low contrast negative space for action game characters. Only floor, no horizon, no objects, no walls no people no text no UI.
```

### 角色圖集

生成時開啟透明背景。遊戲依原圖裁切角色，替換圖集時需同步調整 cacheSprite 的座標。

```text
Square TRANSPARENT PNG 2x2 sprite sheet for a premium Chinese wuxia action RPG. Exactly FOUR isolated full body sprites with transparent padding between equal quadrants. Each character centered precisely in its own quadrant at 25% and 75% axes, fully contained. Same scale. Beautiful ink wash cel shaded handpainted game sprites, bold dark contour, compact stylized 3-head-high chibi proportions, three-quarter slightly overhead view all facing RIGHT, in dynamic running combat poses, fabric flowing behind. TOP LEFT hero wandering swordsman, large tan conical straw hat obscuring eyes, white and teal robe, long vivid red scarf flying left, bright silver jian. TOP RIGHT enemy black masked hooded ninja bandit in dark charcoal black with red sash, small dagger. BOTTOM LEFT purple-robed sinister masked cultist with topknot, purple magic in hand. BOTTOM RIGHT majestic enemy boss in vivid crimson and gold ornate ancient Chinese armor with golden horned demon mask and black flowing cape. No shadows, no text, no grid, no backdrop, no frames.
```
