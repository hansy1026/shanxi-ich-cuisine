# 《三晋七味 · 中餐入遗》Google Flow（Nano Banana 3）全 24 张分图层提示词手册

> **使用方式总览（全程免手动抠图）**
> 1. 打开浏览器中的 **Google Flow**，模型选择 **Nano Banana 3**，画面比例统一设为 **16:9**，每条先生成 1–2 张挑最满意的一张下载。
> 2. **全部下载文件统一放到**：`D:\中餐申遗-山西\work\`（`.png` / `.jpg` / `.webp` 均可，只需**文件主名完全一致**，例如 `s0_scene_raw.png` 或 `s0_scene_raw.jpg`）。
> 3. **为什么分两步？**
>    - **第一阶段（8 张底图 `s0_scene` ～ `s7_scene`）**：直接纯文本生图（Text-to-Image）。
>    - **第二阶段（16 张中景 `z-mid` 与近景 `z-near`）**：在 Google Flow 里**上传/引用刚生成的对应底图 `sN_scene_raw` 作为参考图（Reference Image）**，再粘贴对应提示词，这样光影方向、色温、透视角度能与底图严丝合缝！
> 4. **原生透明背景（免手动抠图）**
>    - 第二阶段 16 条中景与近景提示词已统一改为原生透明背景（`isolated on a completely transparent background, RGBA PNG`），下载 **PNG** 即可保留 Alpha 透明通道。
>    - 我们的批处理脚本 [process_all_layers.py](file:///D:/中餐申遗-山西/scripts/process_all_layers.py) 会自动检测透明通道，跳过色度键抠图，直接走 `demolab` 官方 `clean-rgba` 去杂点、防溢色并对 `s0_near` / `s7_near` 自动左右对切。
> 5. 全部 24 张（或你先放好其中几幕想提前看效果）放入 `D:\中餐申遗-山西\work\` 后，直接告诉我 **“图放好了”**，我会自动跑完抠图、去溢色、左右大门/窗棂自动对切、4K WebP 导出与多端对比度 QA 验收！

---

## 第一阶段：8 张远景底图（`z-scene` · 纯文本生成 · 比例 `16:9`）

> **验收小技巧**：生成每张底图时，顺眼看一眼括号里标出的【文字留白区】是否干净、无杂乱招牌或过亮过暗跳跃——干净就能直接用！

### 1. 封面底图 → 保存为 `s0_scene_raw.png`
- **场景**：破晓晨雾 · 晋商青砖古院门楼
- **文字留白区**：中上部 50% 为**明亮柔和的破晓淡雾浅天**（承载深色巨型夹心大字「三晋七味」）
```text
Full-frame edge-to-edge 16:9 35mm natural-light documentary architectural photograph of a historic Shanxi merchant courtyard house in China at peaceful dawn, traditional grey brick gables and dark tiled roofs emerging through soft cool morning mist, with a gentle warm sunrise glow deep inside the courtyard. Keep the entire upper-center 50% of the frame an open, calm, luminous pale dawn mist sky with very low detail so monumental dark serif typography reads cleanly. Keep the outer left, right, and lower foreground edges simple and unobstructed so separate foreground wooden doors and stone steps can frame the scene cleanly. Subtle organic 35mm film grain, natural daylight, zero text, zero watermarks, zero people.
```

### 2. 第 1 幕底图（龙须拉面和刀削面）→ 保存为 `s1_scene_raw.png`
- **场景**：清晨热气 · 老式山西面馆灶台大锅
- **文字留白区**：左上 50% 为**深青灰抹灰土墙暗区**（承载米白标题与正文）
```text
Full-frame edge-to-edge 16:9 35mm natural-light documentary food-environment photograph of a traditional Shanxi noodle house kitchen at early morning. On the right half, warm golden morning sunlight slants through soft rising steam above a steaming copper boiling pot and aged elm wood noodle counter. Keep the entire upper-left 50% of the frame a calm, dark charcoal-grey traditional plaster wall in soft shadow with minimal detail so light cream typography reads with high contrast. Keep the lower-right corner understated for a separate foreground noodle bowl layer. Authentic 35mm film grain, warm documentary lighting, zero text, zero watermarks, zero people.
```

### 3. 第 2 幕底图（抿尖面和猫耳朵）→ 保存为 `s2_scene_raw.png`
- **场景**：上午斜阳 · 黄土晋中老灶屋
- **文字留白区**：右上 50% 为**深暖黄土暗墙阴凉区**（承载米白文字）
```text
Full-frame edge-to-edge 16:9 35mm natural-light documentary interior photograph of an authentic rural Jinzhong Shanxi cave-style kitchen in warm mid-morning sunlight. On the left half, crisp morning sun streams through a wooden lattice window onto a flour-dusted aged elm wood dough board and clay hearth. Keep the entire upper-right 50% of the frame a calm, deep shadowed earthen clay wall in dark warm umber tones with low detail so light cream typography reads cleanly down to its last line. Keep the lower-left and far-left edge simple for foreground props. Authentic 35mm Kodak film look, subtle grain, zero text, zero watermarks, zero people.
```

### 4. 第 3 幕底图（稷山传统面点）→ 保存为 `s3_scene_raw.png`
- **场景**：晌午日光 · 晋南稷山面点老作坊
- **文字留白区**：左上 50% 为**柔和明亮的暖米色日光素墙**（承载深墨棕文字）
```text
Full-frame edge-to-edge 16:9 35mm natural-light documentary photograph of a traditional Jishan pastry workshop in southern Shanxi at bright midday. On the right half, warm daylight illuminates aged wooden pastry shelves, woven bamboo trays, and a quiet traditional oil-frying hearth in the distance. Keep the entire upper-left 50% of the frame a bright, calm, pale warm-beige limewashed adobe wall bathed in soft diffused sunlight with very low clutter so dark espresso-brown typography reads with crisp high contrast. Keep the lower-right corner and top edge uncluttered for foreground layers. Authentic 35mm documentary grain, zero text, zero watermarks, zero people.
```

### 5. 第 4 幕底图（太谷饼）→ 保存为 `s4_scene_raw.png`
- **场景**：午后暖金 · 太谷晋商老饼铺与土烤炉
- **文字留白区**：右上 50% 为**深沉胡桃木格栅与暗影老墙**（承载米白文字）
```text
Full-frame edge-to-edge 16:9 35mm natural-light documentary photograph of a historic Taigu bakery shop along the Shanxi merchant tea road in warm late-afternoon golden sunlight. On the left half, amber afternoon sun hits an aged elm wood shop counter and the warm brick mouth of a traditional clay baking oven in the background. Keep the entire upper-right 50% of the frame calm, dark walnut-wood paneling and shadowed grey brick wall in deep warm shadow with low detail so light cream typography reads cleanly. Keep the lower-left corner simple for a separate foreground Taigu cake layer. Subtle 35mm film grain, authentic natural light, zero text, zero watermarks, zero people.
```

### 6. 第 5 幕底图（郭杜林晋式月饼）→ 保存为 `s5_scene_raw.png`
- **场景**：秋夜明月 · 太原青砖四合院中庭
- **文字留白区**：左上及中上 50% 为**深靛蓝秋夜晴空**（天然极高对比文字区）
```text
Full-frame edge-to-edge 16:9 35mm natural-light nocturnal documentary photograph of a traditional Taiyuan grey-brick courtyard house on a clear autumn Mid-Autumn night. A soft luminous full moon glows modestly in the upper-right deep indigo night sky above dark upturned tiled eaves, while a stone courtyard table below catches gentle warm amber lantern light. Keep the entire upper-left 55% of the frame an open, calm, deep midnight-indigo autumn night sky free of busy branches or bright lights so warm ivory typography reads effortlessly. Keep the lower-right and right margin understated for foreground mooncake and osmanthus layers. Authentic 35mm film grain, zero text, zero watermarks, zero people.
```

### 7. 第 6 幕底图（冠云平遥牛肉）→ 保存为 `s6_scene_raw.png`
- **场景**：初灯暮色 · 平遥古城青石长街与百年牛肉老铺
- **文字留白区**：左上 50% 为**深暮蓝灰青砖古城墙阴面**（承载米白文字）
```text
Full-frame edge-to-edge 16:9 35mm documentary dusk photograph of Pingyao Ancient City in Shanxi just as warm lanterns light up at blue hour. On the right half, rain-smoothed bluestone street leads toward a historic timber-fronted Pingyao beef shop glowing softly with warm amber interior light. Keep the entire upper-left 50% of the frame a calm, deep dusk-shadowed grey brick city wall and dark twilight sky with minimal detail so light cream typography reads with sharp high contrast. Keep the lower-right corner and outer archway borders clean for foreground layers. Authentic 35mm film look, subtle grain, zero text, zero watermarks, zero people.
```

### 8. 第 7 幕底图（六味斋酱肉 · 华灯收官）→ 保存为 `s7_scene_raw.png`
- **场景**：深夜暖灯 · 太原近三百年老字号酱卤堂口
- **文字留白区**：中上部 50% 为**深夜暗木老字号堂屋深暖暗区**（承载终幕正文与收官按钮）
```text
Full-frame edge-to-edge 16:9 35mm natural-light nocturnal documentary photograph inside a centuries-old Taiyuan braised meat shop at late evening. Along the lower third, a dark stoneware braising pot simmers gently with faint wisps of warm steam over glowing hearth light and an aged dark timber banquet counter. Keep the entire upper-center 52% of the frame a calm, deep espresso-dark aged wooden interior wall and shadowed rafters with soft warm ambient falloff and very low clutter so centered warm-ivory finale typography reads effortlessly. Keep the outer left, right, and lower edges uncluttered for foreground shutter frames and plated meat layers. Authentic 35mm film grain, zero text, zero watermarks, zero people.
```

---

## 第二阶段：16 张中景（`z-mid`）与近景（`z-near`）透明背景分层图（**附对应底图作参考图** · 比例 `16:9` · 原生透明背景 RGBA PNG）

> **操作步骤（极其重要）**：
> - 生成 `s0_mid_raw` 和 `s0_near_raw` 时，先在 Flow 里**上传/附上 `s0_scene_raw.png` 作为参考图**；
> - 生成 `s1_mid_raw` 和 `s1_near_raw` 时，换成**附上 `s1_scene_raw.png` 作为参考图**……以此类推！
> - 请在 Google Flow 中开启透明背景选项（如有）并下载 **PNG** 格式，直接存入 `D:\中餐申遗-山西\work\`。
> - 我们的 [process_all_layers.py](file:///D:/中餐申遗-山西/scripts/process_all_layers.py) 会自动识别原生 Alpha 透明通道，直接走 `demolab` 官方 `clean-rgba`（去杂点 + 边缘溢色保护 + 自动左右对切 `s0_near` 大门和 `s7_near` 窗棂）导出 4K WebP。

---

### 封面 s0 前景层（参考图：`s0_scene_raw.png`）

#### 9. `s0_mid_raw.png`（两侧低矮山西石雕抱鼓石与门槛 · 透明背景，不挡中轴垂花门洞）
```text
Matching the exact cool-warm dawn lighting, eye-level architectural perspective, and 35mm documentary texture of the reference image: two weathered traditional Shanxi carved grey stone gate drum piers (抱鼓石) and low carved stone threshold corners anchored strictly in the lower-left 24% and lower-right 24% corners of the 16:9 frame, bleeding cleanly off the bottom, left, and right lower edges while leaving the entire central walkway and upper 76% of the frame completely empty and transparent so the central courtyard doorway stays unobstructed. Crisp natural stone silhouette, dark ambient shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

#### 10. `s0_near_raw.png`（左右对称朱漆老木大门与砖雕门框 · 透明背景，后续自动左右对切）
```text
Matching the exact dawn lighting and weathered historic Shanxi architecture of the reference image: symmetrical pair of weathered dark vermilion lacquered traditional wooden courtyard doors with aged brass knockers and carved grey brick door jambs framing the outer left 24% and outer right 24% of the 16:9 frame, bleeding completely off the left, right, top, and bottom outer edges, leaving the entire central 52% doorway opening completely empty and transparent so the courtyard view and sandwiched giant title stay wide open. Crisp dark natural silhouettes, dark ambient shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

---

### 第 1 幕 s1 前景层（参考图：`s1_scene_raw.png` · 龙须拉面和刀削面）

#### 11. `s1_mid_raw.png`（青花瓷碗刀削面与银丝龙须面 · 透明背景）
```text
Matching the exact warm morning side-lighting, natural color temperature, and eye-level tabletop perspective of the reference image: two authentic rustic blue-and-white stoneware bowls resting firmly on a dark aged elm wood table corner in the lower-right 42% of the 16:9 frame (bleeding cleanly off the bottom and right edges) — one brimming with hand-cut Shanxi willow-leaf knife-shaved noodles topped with braised pork saozi sauce and chopped scallions, beside a second bowl of ultra-fine silky Dragon Beard hand-pulled noodles in clear broth, with bamboo chopsticks resting across the rim. Leave the entire left 55% and upper 58% of the 16:9 frame completely empty and transparent so the dark plaster copy pocket and steaming copper pot stay unobstructed. Realistic perspective and contact shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

#### 12. `s1_near_raw.png`（近景瓦形铁削面刀与竹笊篱边框 · 透明背景）
```text
Matching the exact warm morning lighting and 35mm documentary texture of the reference image: ultra-close-up near-lens framing elements anchored strictly along the far-right and top-right outer border (occupying only the right 22% of the 16:9 frame and bleeding completely off the right and top edges): a traditional curved iron Shanxi noodle-shaving blade (瓦形削面刀) with a worn wooden handle and the woven edge of a bamboo noodle strainer with two fresh pale dough strips mid-motion. Leave the remaining 78% of the 16:9 frame completely empty and transparent so the background sightline stays wide open. Natural shallow depth of field, dark ambient shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

---

### 第 2 幕 s2 前景层（参考图：`s2_scene_raw.png` · 抿尖面和猫耳朵）

#### 13. `s2_mid_raw.png`（老铜孔抿尖床与竹筛猫耳朵 · 透明背景）
```text
Matching the exact warm mid-morning sunlight, perspective, and rustic Jinzhong kitchen palette of the reference image: a weathered wooden-framed perforated brass minjian noodle press (抿尖床) resting beside a shallow woven bamboo winnowing tray filled with freshly thumb-rolled Shanxi cat-ear pasta (猫耳朵) and a small stoneware bowl of rich braised eggplant-pork sauce, anchored firmly along the lower-left 44% of the 16:9 frame and bleeding cleanly off the bottom and left edges. Leave the entire right 52% and upper 56% of the 16:9 frame completely empty and transparent so the shadowed earthen wall copy pocket stays wide open. Realistic perspective and contact shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

#### 14. `s2_near_raw.png`（左侧青砖门柱、干红辣椒串与黑釉醋壶 · 透明背景）
```text
Matching the exact warm morning lighting and rustic Shanxi texture of the reference image: close-up vertical weathered grey brick doorway pillar anchored strictly along the far-left 18% of the 16:9 frame (bleeding completely off the top, bottom, and left outer edges), with a dried red chili pepper string hanging beside the pillar and the dark curved spout of a traditional black-glazed Shanxi vinegar jug peeking at the lower-left corner. Leave the remaining 82% of the 16:9 frame completely empty and transparent. Crisp natural silhouette, dark ambient shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

---

### 第 3 幕 s3 前景层（参考图：`s3_scene_raw.png` · 稷山传统面点）

#### 15. `s3_mid_raw.png`（粗陶盘与竹笸箩里琥珀金黄稷山麻花与酥饼 · 透明背景）
```text
Matching the exact bright midday natural light, palette, and tabletop perspective of the reference image: a matte stoneware platter and shallow woven bamboo basket stacked generously with glossy golden-amber twisted crispy Jishan fried dough twists (稷山麻花) beside flaky golden baked Jishan flatbreads, resting on a weathered wooden counter anchored strictly in the lower-right 42% of the 16:9 frame and bleeding cleanly off the bottom and right edges. Leave the entire upper 58% and left 54% of the 16:9 frame completely empty and transparent so the pale adobe wall copy pocket stays clean. Realistic perspective and contact shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

#### 16. `s3_near_raw.png`（顶部垂挂靛蓝粗麻布面坊门帘/招幌 · 透明背景）
```text
Matching the exact midday lighting and rustic Shanxi craft workshop atmosphere of the reference image: a weathered traditional indigo-dyed coarse linen shop valance curtain (布帘/招幌) hanging from a worn dark wooden rod strictly along the top 22% of the 16:9 frame, bleeding cleanly off the top, left, and right upper edges with natural fabric folds and zero text on the cloth. Leave the entire lower 78% of the 16:9 frame completely empty and transparent. Crisp natural fabric silhouette, dark ambient shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

---

### 第 4 幕 s4 前景层（参考图：`s4_scene_raw.png` · 太谷饼）

#### 17. `s4_mid_raw.png`（牛皮油纸包裹的白芝麻太谷饼与粗陶茶盏 · 透明背景）
```text
Matching the exact warm golden late-afternoon side light and wooden counter perspective of the reference image: freshly baked thick round golden-amber Taigu cakes (太谷饼) generously coated with toasted white sesame seeds, stacked neatly on folded rustic kraft oil-paper with one cake gently broken in half showing its soft tender crumb, beside a matte black stoneware cup of hot tea, anchored strictly in the lower-left 42% of the 16:9 frame and bleeding cleanly off the bottom and left edges. Leave the entire right 54% and upper 58% of the 16:9 frame completely empty and transparent so the dark walnut wall copy pocket and clay oven stay unobstructed. Realistic perspective and contact shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

#### 18. `s4_near_raw.png`（左侧老榆木雕花柜柱与算盘/茶箱边缘 · 透明背景）
```text
Matching the exact golden afternoon lighting and antique Shanxi merchant shop aesthetic of the reference image: a solid vertical carved dark elm-wood counter pillar and the close-up corner of a vintage wooden abacus and tea chest anchored strictly along the far-left 18% of the 16:9 frame, bleeding completely off the top, bottom, and left outer edges. Leave the remaining 82% of the 16:9 frame completely empty and transparent. Rich dark wood silhouette, dark ambient shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

---

### 第 5 幕 s5 前景层（参考图：`s5_scene_raw.png` · 郭杜林晋式月饼）

#### 19. `s5_mid_raw.png`（左下近景百年胡桃木饼模与切开的郭杜林月饼 · 透明背景，与右侧赏月石桌对角平衡）
```text
Matching the exact soft nocturnal warm-lantern lighting and dark courtyard stone palette of the reference image: a close-up foreground dark slate tea tray anchored strictly in the lower-left 38% width and lower 32% height of the 16:9 frame (bleeding cleanly off the bottom and left edges) holding an antique hand-carved walnut wood mooncake mold (老胡桃木月饼模) beside golden flaky Shanxi Guodulin mooncakes — one mooncake neatly sliced in half revealing walnut pieces, candied citrus peel, and traditional green-and-red candied strands — and a small warm-lit tea cup. Keep the entire upper 68% (preserving the night sky copy pocket) and right 60% (preserving the courtyard stone table and full moon) completely empty and transparent. Realistic perspective and contact shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

#### 20. `s5_near_raw.png`（右侧暗影桂花枝叶与一盏暖黄纸灯笼 · 透明背景）
```text
Matching the exact autumn night mood and warm lantern glow of the reference image: close-up dark silhouetted osmanthus tree branches with clusters of tiny golden blossoms and dark green leaves, plus one softly glowing warm amber traditional paper lantern hanging strictly along the far-right and upper-right outer border (occupying only the right 24% of the 16:9 frame and bleeding completely off the right and top edges). Leave the remaining 76% of the 16:9 frame completely empty and transparent so the moon and night sky stay unobstructed. Crisp natural foliage silhouette, dark ambient shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

---

### 第 6 幕 s6 前景层（参考图：`s6_scene_raw.png` · 冠云平遥牛肉）

#### 21. `s6_mid_raw.png`（青石老砧板切片红润平遥牛肉、铁片刀与小碟陈醋 · 透明背景）
```text
Matching the exact warm dusk lantern lighting and tabletop perspective of the reference image: thinly sliced rosy-red Pingyao cured beef (平遥牛肉) showing fine glistening marbled grain arranged neatly on a heavy weathered bluestone chopping block beside a forged dark iron chef knife and a small ceramic dipping dish of aged dark Shanxi vinegar, anchored strictly in the lower-right 42% of the 16:9 frame and bleeding cleanly off the bottom and right edges. Leave the entire upper 58% and left 54% of the 16:9 frame completely empty and transparent so the dusk brick city wall copy pocket stays wide open. Realistic perspective and contact shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

#### 22. `s6_near_raw.png`（平遥古城青砖拱形门洞近景画框 · 透明背景）
```text
Matching the exact blue-hour dusk lighting and historic Pingyao grey-brick masonry of the reference image: a close-up dark weathered grey-brick arched gateway frame of Pingyao Ancient City framing the outer left 16%, outer right 16%, and top 15% arch curve of the 16:9 frame, bleeding completely off all outer edges while leaving a huge open central archway covering the central 68% width and lower 85% height completely empty and transparent. Deep authentic brick silhouette, dark ambient shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

---

### 第 7 幕 s7 前景层（参考图：`s7_scene_raw.png` · 六味斋酱肉华灯收官）

#### 23. `s7_mid_raw.png`（木案上琥珀六味斋酱肘花切片、瓷碟与热小米粥 · 透明背景）
```text
Matching the exact warm late-evening amber lantern lighting and dark timber counter perspective of the reference image: glossy amber-glazed sliced Shanxi Liuweizhai braised pork knuckle roll (六味斋酱肘花) showing translucent savory meat jelly and tender lean layers arranged on a dark celadon ceramic platter beside a rustic bowl of golden yellow millet porridge and bamboo chopsticks, anchored cleanly along the bottom-center 34% of the 16:9 frame and bleeding off the bottom edge. Leave the entire upper 66% of the 16:9 frame completely empty and transparent so the upper dark wooden wall finale copy pocket stays wide open. Realistic perspective and contact shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

#### 24. `s7_near_raw.png`（左右对称古城雕花深木窗棂 · 透明背景，后续自动左右对切）
```text
Matching the exact warm nocturnal lantern lighting and dark historic woodwork of the reference image: symmetrical pair of intricately carved dark aged Chinese wooden lattice window shutters anchored along the far-left 18% and far-right 18% of the 16:9 frame, bleeding completely off the left, right, top, and bottom outer edges, leaving the entire central 64% window opening completely empty and transparent. Rich carved dark timber silhouette, dark ambient shadows, no white rim light, isolated on a completely transparent background, RGBA PNG.
```

---

## 快速自检清单（放入 `D:\中餐申遗-山西\work\` 的 24 个文件名）

| 幕次 | 底图（已完成） | 中景（附底图参考 · 透明 PNG） | 近景（附底图参考 · 透明 PNG） |
| :--- | :--- | :--- | :--- |
| **s0 封面** | `s0_scene_raw.png` ✅ | `s0_mid_raw.png` | `s0_near_raw.png`（对开门） |
| **s1 刀削面/龙须面** | `s1_scene_raw.png` ✅ | `s1_mid_raw.png` | `s1_near_raw.png` |
| **s2 抿尖/猫耳朵** | `s2_scene_raw.png` ✅ | `s2_mid_raw.png` | `s2_near_raw.png` |
| **s3 稷山面点** | `s3_scene_raw.png` ✅ | `s3_mid_raw.png` | `s3_near_raw.png` |
| **s4 太谷饼** | `s4_scene_raw.png` ✅ | `s4_mid_raw.png` | `s4_near_raw.png` |
| **s5 郭杜林月饼** | `s5_scene_raw.png` ✅ | `s5_mid_raw.png` | `s5_near_raw.png` |
| **s6 平遥牛肉** | `s6_scene_raw.png` ✅ | `s6_mid_raw.png` | `s6_near_raw.png` |
| **s7 六味斋酱肉** | `s7_scene_raw.png` ✅ | `s7_mid_raw.png` | `s7_near_raw.png`（对开窗） |
