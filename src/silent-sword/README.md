# 劍落無聲

[線上試玩](https://www.bloss0m.com/gpt-6.3-astra-sample/SilentSword.html) · [單檔遊戲與原始碼](../../docs/SilentSword.html)

下載 HTML 後即可離線遊玩。用 WASD、方向鍵或拖曳移動，空白鍵或輕功按鈕閃避。拾取碧玉後以 1、2、3 或點選修習武學。守住山門 90 秒，再擊敗赤霄樓主。

## 山門與樓主

角色會面向移動方向，停步時保留朝向。山門標示起點，竹林、紅楓和石燈可穿越，靠近時會淡出。

赤霄樓主依序使用三招。落星陣會在紅圈填滿時落下，赤霞輪會沿紫色光線發射，破雲突會沿箭頭直衝。看到箭頭時往側面移動即可避開。樓主半血後進入焚血狀態，落星陣由三處增加至五處，赤霞輪由十二道增加至十八道，出招間隔縮短。

## 本機驗證

在已安裝 Google Chrome 並可載入 Playwright 的環境，於專案根目錄執行 `node src/silent-sword/smoke.cjs`。測試涵蓋鍵盤、拖曳、輕功、兩種視窗尺寸下的樓主招式、勝利及重新開局。

## 原始提示詞

我想做一款類似吸血鬼倖存者的金庸武俠風格的這種吸血鬼倖存者的遊戲類型的遊戲。你可以快速給我一個非常精細的 demo。

## ImageGen 美術提示詞

原版三張 PNG 與新增的兩張透明 WebP 圖集都已嵌入 HTML。新版主角使用 walkSheet，正面、背面與側面各一列，左右共用側面翻轉。庭院使用 yardSheet，依序為山門、紅楓、石燈與竹林。下方保留原版三張圖的提示詞。以下是製作時分別使用的提示詞。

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
