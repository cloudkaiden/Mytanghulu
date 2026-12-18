# 夜市糖葫芦 · 视觉素材与图集提示词

来源清单：`docs/art-assets.json`；资产 **92** 项（视觉 77、音频 15）。
本版修订：`2026-12-17-jimeng-replacement-v1`；原始图集 **44** 张、实际单元格 **138** 个；文末新增 **3** 个替换任务。

> 本文件只包含提示词和切图规划，不代表图片、音频已经生成。资产数量按 assetId 计；图集单元格按 variant/frame 展开，因此单元格数会多于视觉资产数。
> **2026-12-17 替换提醒：** R1C3 已改为绿葡萄，R2C1 已改为整只苹果；菠萝块、8位顾客和老板请直接使用文末“2026-12-17 待即梦替换任务”，或打开 `docs/jimeng-prompts-2026-12-17.json`。当前运行时对应图片均为临时占位。
> **2026-12-17 六格签规范：** 一根签固定6格，1号在最上、6号在最下；3格订单使用1/3/5，4/5/6格订单从1开始连续排列；整只苹果占2格，3件新手单不放苹果。旧的8颗长串与苹果3格描述作废。

## 一、本轮视觉新标准

- 风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术
- 色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度
- 小屏优先：物品在 20–40 逻辑像素下先靠外轮廓和种类特征辨认，不能只靠颜色、细线或装饰。
- 局部露出也不能误判：同一物品的图标在窄边、旋转和遮挡下仍应保持主轮廓清楚；不把关键识别特征只放在图标中心。
- 订单/托盘/后续队列复用同一物品图，但必须提供浅底或高对比描边方案，避免水果颜色融入同色订单卡。

### 单果穿签与运行时合成规则

- 锅里、飞行和托盘中的水果均使用单个可穿签果实，不使用多颗果簇或整根糖葫芦图标。
- 当前订单使用同一根空竹签和对应 fruit.<itemType> 逐层合成；filled=0 只显示空签，filled=1/2/3 按真实数量显示。
- 穿串动画由程序驱动 lift → flight → thread → seated；动画不改变订单和槽位规则，只表现 core.lastDrain 记录的真实消耗。
- 飞行中的果实会在原位置、目标托盘格或目标签位隐藏重复静态图像，落位后由对应静态层接管。
- 糖壳高光和成串星芒是可选叠加层，不是单果基础图的一部分；未穿签的锅内水果不提前包糖壳。
- 图集无网格线、编号和标签；row/column 从 1 开始，先行后列；每个 variant/frame 单独占一格。
- 大背景、应用图标、标题和运行时截图不强行并入小图标矩阵；运行时截图/合成图不需要 AI 出图。

### 通用负向提示词

- 不要竞品角色、竞品UI、商标、水印、二维码、现实品牌、现实地名、现实人物
- 不要烘焙玩法文字、数字、百分比、公式、概率、收益承诺或提现元素
- 不要复杂背景、过多细碎装饰、低对比轮廓、模糊、噪点、脏污、血腥、恐怖、宗教符号
- 不要改变同一物品的品种、数量和关键结构，不要多余肢体，不要透视错误
- 不要把不同资产画成相同造型，不要为了细节牺牲20–40逻辑像素下的剪影辨识度
- 不要在图集里画网格线、格子编号、英文标签、水印、边框、参考线或切割线
- 不要让主体跨出单元格、互相粘连、投影连接到相邻格子，不要改变行列顺序或留下无法识别的空格内容

### 出图与切图验收

- 先按 sheetId 出整图，不把同一图集拆成独立物品提示词；模型若无法稳定输出指定行列，优先减少每批格数，不改资产顺序。
- 生成后核对整图像素尺寸是否等于 columns×cellWidth 与 rows×cellHeight；若模型输出尺寸不同，等比缩放或重绘，不能直接按比例猜测切图。
- 逐格核对 assetId、variant、frame；normal/pressed/disabled 等状态不得互换，动画帧不得缺失或合并。
- 检查无网格线、编号、文字、水印；主体不跨格，邻格没有残留碎片或投影。
- 按 manifest 切图后，在320×568屏幕把物品缩到20–40逻辑像素，检查相似种类是否仍能靠轮廓区分。
- 把水果/花材放到对应深色订单卡、浅色托盘和遮挡场景中各检查一次；若融入底色，优先加浅底或描边，不靠放大细节。
- 九宫格按 assetId 单独保存边距并测试拉伸；按钮 pressed/disabled 不改变热区和布局。
- 正式接入时保留加载失败的程序化绘制回退；图片路径、assetId、variant/frame 映射必须与本文件一致。

## 二、实际出图任务：图集总表

| sheetId | 行列 | 单格 | 整图 | 占用格 | 透明 |
|---|---:|---:|---:|---:|---|
| `sheet_01_items` | 2×4 | 256×256 | 1024×512 | 8/8 | 是 |
| `sheet_02_misc-skewer` | 1×1 | 128×512 | 128×512 | 1/1 | 是 |
| `sheet_03_order-panel` | 1×1 | 900×280 | 900×280 | 1/1 | 是 |
| `sheet_04_order-cards` | 1×2 | 360×240 | 720×240 | 2/2 | 是 |
| `sheet_05_order-cards` | 1×2 | 180×240 | 360×240 | 1/2 | 是 |
| `sheet_06_progress-dots` | 1×2 | 64×64 | 128×64 | 2/2 | 是 |
| `sheet_07_tray-slots` | 1×1 | 1000×220 | 1000×220 | 1/1 | 是 |
| `sheet_08_tray-slots` | 1×3 | 144×144 | 432×144 | 3/3 | 是 |
| `sheet_09_board` | 2×1 | 1000×800 | 1000×1600 | 2/2 | 是 |
| `sheet_10_board` | 1×1 | 512×512 | 512×512 | 1/1 | 否 |
| `sheet_11_cards` | 2×2 | 360×240 | 720×480 | 3/4 | 是 |
| `sheet_12_cards` | 1×1 | 256×256 | 256×256 | 1/1 | 是 |
| `sheet_13_board` | 1×1 | 240×320 | 240×320 | 1/1 | 是 |
| `sheet_14_scene-small` | 1×2 | 128×128 | 256×128 | 2/2 | 是 |
| `sheet_15_scene-wide` | 1×1 | 1080×360 | 1080×360 | 1/1 | 是 |
| `sheet_16_scene-props` | 1×1 | 720×240 | 720×240 | 1/1 | 是 |
| `sheet_17_scene-props` | 1×2 | 256×384 | 512×384 | 2/2 | 是 |
| `sheet_18_scene-props` | 1×1 | 512×512 | 512×512 | 1/1 | 是 |
| `sheet_19_scene-wide` | 1×1 | 1170×500 | 1170×500 | 1/1 | 是 |
| `sheet_20_scene-small` | 1×2 | 160×240 | 320×240 | 2/2 | 是 |
| `sheet_21_panel-modals` | 1×1 | 720×640 | 720×640 | 1/1 | 是 |
| `sheet_22_panel-home-cards` | 1×3 | 720×480 | 2160×480 | 3/3 | 是 |
| `sheet_23_panel-howto` | 1×1 | 900×220 | 900×220 | 1/1 | 是 |
| `sheet_24_panel-tool` | 1×2 | 300×180 | 600×180 | 2/2 | 是 |
| `sheet_25_button-primary` | 2×3 | 360×144 | 1080×288 | 6/6 | 是 |
| `sheet_26_button-secondary` | 1×3 | 320×132 | 960×132 | 3/3 | 是 |
| `sheet_27_button-home` | 1×2 | 200×120 | 400×120 | 2/2 | 是 |
| `sheet_28_progress-bars` | 1×2 | 64×24 | 128×24 | 2/2 | 是 |
| `sheet_29_toast-badges` | 1×1 | 720×108 | 720×108 | 1/1 | 是 |
| `sheet_30_toast-badges` | 1×1 | 360×96 | 360×96 | 1/1 | 是 |
| `sheet_31_small-icons` | 2×4 | 128×128 | 512×256 | 6/8 | 是 |
| `sheet_32_small-icons` | 1×1 | 96×96 | 96×96 | 1/1 | 是 |
| `sheet_33_misc-ui` | 2×4 | 192×192 | 768×384 | 8/8 | 是 |
| `sheet_34_tool-icons` | 3×4 | 128×128 | 512×384 | 12/12 | 是 |
| `sheet_35_fx-hint-ring` | 1×6 | 192×192 | 1152×192 | 6/6 | 是 |
| `sheet_36_fx-skewer-burst` | 2×8 | 256×256 | 2048×512 | 12/16 | 是 |
| `sheet_37_particles` | 2×4 | 512×256 | 2048×512 | 6/8 | 是 |
| `sheet_38_fx-tap-ripple` | 1×6 | 128×128 | 768×128 | 6/6 | 是 |
| `sheet_39_fx-syrup-sweep` | 3×4 | 512×640 | 2048×1920 | 10/12 | 是 |
| `sheet_40_fx-unlock` | 1×8 | 256×256 | 2048×256 | 8/8 | 是 |
| `sheet_41_result-components` | 1×1 | 810×228 | 810×228 | 1/1 | 是 |
| `sheet_42_result-components` | 1×1 | 720×300 | 720×300 | 1/1 | 是 |
| `sheet_43_result-components` | 1×1 | 256×256 | 256×256 | 1/1 | 是 |
| `sheet_44_result-components` | 1×1 | 900×420 | 900×420 | 1/1 | 是 |

## Sheet 1: sheet_01_items

规格：**2 行 × 4 列**；单格 256×256px；整图 1024×512px；无间距、无外边距。

```text
生成一张4列×2行的游戏素材矩阵图集，共8个等大单元格，实际使用8格，剩余格留完全透明。单格256×256px，整图1024×512px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。严格只画一个可直接穿签的单果/单块果肉，完整外轮廓，统一略俯视三分之二视角，主体占单格约72%，居中，四周预留旋转和投影空间；不画果盘、完整果簇、组合切面、竹签、糖壳或背景；先保证20–40逻辑像素下的剪影，再添加少量材质细节；同类物品不能只靠颜色区分。 本图资产顺序严格如下：
R1C1 fruit.hawthorn [default]：单颗去柄山楂，只能一颗，鲜红果皮和浅色果点，近圆球轮廓，顶部一个很小的穿签凹点；不是三颗果簇，没有果梗、叶子或切面
R1C2 fruit.strawberry [default]：单颗去萼草莓，红色心形果肉和少量大粒浅黄籽点，绿色萼片与长梗全部去除；不是多颗、半颗或带完整绿叶的草莓
R1C3 fruit.grape [default]：单颗完整绿葡萄，只能一颗，鲜亮青绿色椭球果皮，表面水润，顶部一个小穿签凹点；不是整串葡萄，没有果梗、叶子或其他果粒，不要红色、紫色或深蓝色果皮
R1C4 fruit.orange [default]：单瓣去衣橘子果肉，饱满月牙形，橙色果肉和简洁分瓣纹理；不是完整橘子，不带不可食用的外皮、绿叶、橘络或第二瓣
R2C1 fruit.apple [default]：一整只完整红苹果，圆润大果形，红色果皮，顶部有短棕色果梗和一片小绿叶；必须是完整苹果，不是苹果瓣、切块或半颗，没有切开的果肉剖面、果核、籽或多块组合
R2C2 fruit.kiwi [default]：单块去皮猕猴桃厚块或厚圆片，绿色果肉、浅白果心和少量环形黑籽，不出现棕色外皮；不是带皮整果，也不是多块堆叠
R2C3 fruit.banana [default]：单段去皮香蕉果肉，短粗圆柱状、两端略圆、奶黄色，带轻微棱面；不带香蕉皮，不是整根带皮香蕉或两根香蕉
R2C4 fruit.blueberry [default]：单颗去蒂蓝莓，深蓝圆形果皮、柔和果粉和顶部小穿签凹点；不是蓝莓簇，没有叶子、星形花萼残留或切开剖面
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 4-column by 2-row game sprite sheet with 8 equal cells and 8 occupied cells; unused cells fully transparent. Cell size 256x256px, sheet 1024x512px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 fruit.hawthorn [default]：单颗去柄山楂，只能一颗，鲜红果皮和浅色果点，近圆球轮廓，顶部一个很小的穿签凹点；不是三颗果簇，没有果梗、叶子或切面 | R1C2 fruit.strawberry [default]：单颗去萼草莓，红色心形果肉和少量大粒浅黄籽点，绿色萼片与长梗全部去除；不是多颗、半颗或带完整绿叶的草莓 | R1C3 fruit.grape [default]：单颗完整绿葡萄，只能一颗，鲜亮青绿色椭球果皮，表面水润，顶部一个小穿签凹点；不是整串葡萄，没有果梗、叶子或其他果粒，不要红色、紫色或深蓝色果皮 | R1C4 fruit.orange [default]：单瓣去衣橘子果肉，饱满月牙形，橙色果肉和简洁分瓣纹理；不是完整橘子，不带不可食用的外皮、绿叶、橘络或第二瓣 | R2C1 fruit.apple [default]：一整只完整红苹果，圆润大果形，红色果皮，顶部有短棕色果梗和一片小绿叶；必须是完整苹果，不是苹果瓣、切块或半颗，没有切开的果肉剖面、果核、籽或多块组合 | R2C2 fruit.kiwi [default]：单块去皮猕猴桃厚块或厚圆片，绿色果肉、浅白果心和少量环形黑籽，不出现棕色外皮；不是带皮整果，也不是多块堆叠 | R2C3 fruit.banana [default]：单段去皮香蕉果肉，短粗圆柱状、两端略圆、奶黄色，带轻微棱面；不带香蕉皮，不是整根带皮香蕉或两根香蕉 | R2C4 fruit.blueberry [default]：单颗去蒂蓝莓，深蓝圆形果皮、柔和果粉和顶部小穿签凹点；不是蓝莓簇，没有叶子、星形花萼残留或切开剖面. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `fruit.hawthorn` | default |
| 1 | 2 | `fruit.strawberry` | default |
| 1 | 3 | `fruit.grape` | default |
| 1 | 4 | `fruit.orange` | default |
| 2 | 1 | `fruit.apple` | default |
| 2 | 2 | `fruit.kiwi` | default |
| 2 | 3 | `fruit.banana` | default |
| 2 | 4 | `fruit.blueberry` | default |

## Sheet 2: sheet_02_misc-skewer

规格：**1 行 × 1 列**；单格 128×512px；整图 128×512px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格128×512px，整图128×512px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。独立空竹签素材，签身完整、竖直居中，占单格高度约86%、宽度保持细长；上端签尖和下端手持段清楚，暖色竹材与轻微竹节，不画任何水果、糖壳或装饰。 本图资产顺序严格如下：
R1C1 skewer.stick [default]：一根独立空竹签，只有竹签本身，上端签尖、下端手持段、少量竹节和暖色木纹；没有水果、糖壳、盘子、手、文字或背景
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 128x512px, sheet 128x512px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 skewer.stick [default]：一根独立空竹签，只有竹签本身，上端签尖、下端手持段、少量竹节和暖色木纹；没有水果、糖壳、盘子、手、文字或背景. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `skewer.stick` | default |

## Sheet 3: sheet_03_order-panel

规格：**1 行 × 1 列**；单格 900×280px；整图 900×280px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格900×280px，整图900×280px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。订单组件，中性纸底，预留图标、名称、数量与三个进度位；不画文字、数字或水果以外的信息；九宫格边角固定，中心干净可拉伸。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：order.panel left=48, right=48, top=40, bottom=40 px。 本图资产顺序严格如下：
R1C1 order.panel [default]：暖色牛皮纸/米白纸面，边缘有柔和阴影
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 900x280px, sheet 900x280px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 order.panel [default]：暖色牛皮纸/米白纸面，边缘有柔和阴影. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `order.panel` | default |

## Sheet 4: sheet_04_order-cards

规格：**1 行 × 2 列**；单格 360×240px；整图 720×240px；无间距、无外边距。

```text
生成一张2列×1行的游戏素材矩阵图集，共2个等大单元格，实际使用2格，剩余格留完全透明。单格360×240px，整图720×240px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。订单组件，中性纸底，预留图标、名称、数量与三个进度位；不画文字、数字或水果以外的信息；九宫格边角固定，中心干净可拉伸。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：order.card.current left=32, right=32, top=32, bottom=32 px。 本图资产顺序严格如下：
R1C1 order.card.current [normal]：建议用中性纸底，由水果图标和类型色条区分订单，避免为八种水果各做一版背景；empty 用于“待补充”
R1C2 order.card.current [empty]：建议用中性纸底，由水果图标和类型色条区分订单，避免为八种水果各做一版背景；empty 用于“待补充”；空态：只保留容器轮廓和低对比内底，不画水果、进度或文字
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 2-column by 1-row game sprite sheet with 2 equal cells and 2 occupied cells; unused cells fully transparent. Cell size 360x240px, sheet 720x240px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 order.card.current [normal]：建议用中性纸底，由水果图标和类型色条区分订单，避免为八种水果各做一版背景；empty 用于“待补充” | R1C2 order.card.current [empty]：建议用中性纸底，由水果图标和类型色条区分订单，避免为八种水果各做一版背景；empty 用于“待补充”；空态：只保留容器轮廓和低对比内底，不画水果、进度或文字. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `order.card.current` | normal |
| 1 | 2 | `order.card.current` | empty |

## Sheet 5: sheet_05_order-cards

规格：**1 行 × 2 列**；单格 180×240px；整图 360×240px；无间距、无外边距。

```text
生成一张2列×1行的游戏素材矩阵图集，共2个等大单元格，实际使用1格，剩余格留完全透明。单格180×240px，整图360×240px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。订单组件，中性纸底，预留图标、名称、数量与三个进度位；不画文字、数字或水果以外的信息；九宫格边角固定，中心干净可拉伸。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：order.card.pending left=24, right=24, top=24, bottom=24 px。 本图资产顺序严格如下：
R1C1 order.card.pending [default]：只放水果图标/名称和排队标记，不增加复杂纹理；空队列可由程序绘制“空”
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 2-column by 1-row game sprite sheet with 2 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 180x240px, sheet 360x240px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 order.card.pending [default]：只放水果图标/名称和排队标记，不增加复杂纹理；空队列可由程序绘制“空”. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `order.card.pending` | default |

## Sheet 6: sheet_06_progress-dots

规格：**1 行 × 2 列**；单格 64×64px；整图 128×64px；无间距、无外边距。

```text
生成一张2列×1行的游戏素材矩阵图集，共2个等大单元格，实际使用2格，剩余格留完全透明。单格64×64px，整图128×64px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。订单组件，中性纸底，预留图标、名称、数量与三个进度位；不画文字、数字或水果以外的信息；九宫格边角固定，中心干净可拉伸。 本图资产顺序严格如下：
R1C1 order.progress_dot [empty]：filled 建议用近白mask并允许程序按水果类型着色；空态保留足够对比，不能与背景糊在一起；空态：只保留容器轮廓和低对比内底，不画水果、进度或文字
R1C2 order.progress_dot [filled]：filled 建议用近白mask并允许程序按水果类型着色；空态保留足够对比，不能与背景糊在一起；填满态：使用明快但不刺眼的完成色，保持与空态相同的外形和尺寸
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 2-column by 1-row game sprite sheet with 2 equal cells and 2 occupied cells; unused cells fully transparent. Cell size 64x64px, sheet 128x64px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 order.progress_dot [empty]：filled 建议用近白mask并允许程序按水果类型着色；空态保留足够对比，不能与背景糊在一起；空态：只保留容器轮廓和低对比内底，不画水果、进度或文字 | R1C2 order.progress_dot [filled]：filled 建议用近白mask并允许程序按水果类型着色；空态保留足够对比，不能与背景糊在一起；填满态：使用明快但不刺眼的完成色，保持与空态相同的外形和尺寸. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `order.progress_dot` | empty |
| 1 | 2 | `order.progress_dot` | filled |

## Sheet 7: sheet_07_tray-slots

规格：**1 行 × 1 列**；单格 1000×220px；整图 1000×220px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格1000×220px，整图1000×220px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。与整套游戏一致的原创休闲游戏素材，主体完整、居中，按清单处理透明背景，不包含文字和水印。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：tray.panel left=40, right=40, top=36, bottom=36 px。 本图资产顺序严格如下：
R1C1 tray.panel [default]：可解释为牛皮纸托盘或木托盘；保持七个格位的视觉节奏，标题区不压格位
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 1000x220px, sheet 1000x220px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 tray.panel [default]：可解释为牛皮纸托盘或木托盘；保持七个格位的视觉节奏，标题区不压格位. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `tray.panel` | default |

## Sheet 8: sheet_08_tray-slots

规格：**1 行 × 3 列**；单格 144×144px；整图 432×144px；无间距、无外边距。

```text
生成一张3列×1行的游戏素材矩阵图集，共3个等大单元格，实际使用3格，剩余格留完全透明。单格144×144px，整图432×144px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。与整套游戏一致的原创休闲游戏素材，主体完整、居中，按清单处理透明背景，不包含文字和水印。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：tray.slot left=20, right=20, top=20, bottom=20 px。 本图资产顺序严格如下：
R1C1 tray.slot [empty]：danger 只做温和红橙描边，不使用闪烁高频警示；占用状态以水果图标为主，槽底不应抢视觉；空态：只保留容器轮廓和低对比内底，不画水果、进度或文字
R1C2 tray.slot [filled]：danger 只做温和红橙描边，不使用闪烁高频警示；占用状态以水果图标为主，槽底不应抢视觉；填满态：使用明快但不刺眼的完成色，保持与空态相同的外形和尺寸
R1C3 tray.slot [danger]：danger 只做温和红橙描边，不使用闪烁高频警示；占用状态以水果图标为主，槽底不应抢视觉；将满警示态：在 occupied 基础上使用琥珀色或柔和红色边缘，不使用闪烁文字和骷髅等负面元素
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 3-column by 1-row game sprite sheet with 3 equal cells and 3 occupied cells; unused cells fully transparent. Cell size 144x144px, sheet 432x144px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 tray.slot [empty]：danger 只做温和红橙描边，不使用闪烁高频警示；占用状态以水果图标为主，槽底不应抢视觉；空态：只保留容器轮廓和低对比内底，不画水果、进度或文字 | R1C2 tray.slot [filled]：danger 只做温和红橙描边，不使用闪烁高频警示；占用状态以水果图标为主，槽底不应抢视觉；填满态：使用明快但不刺眼的完成色，保持与空态相同的外形和尺寸 | R1C3 tray.slot [danger]：danger 只做温和红橙描边，不使用闪烁高频警示；占用状态以水果图标为主，槽底不应抢视觉；将满警示态：在 occupied 基础上使用琥珀色或柔和红色边缘，不使用闪烁文字和骷髅等负面元素. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `tray.slot` | empty |
| 1 | 2 | `tray.slot` | filled |
| 1 | 3 | `tray.slot` | danger |

## Sheet 9: sheet_09_board

规格：**2 行 × 1 列**；单格 1000×800px；整图 1000×1600px；无间距、无外边距。

```text
生成一张1列×2行的游戏素材矩阵图集，共2个等大单元格，实际使用2格，剩余格留完全透明。单格1000×800px，整图1000×1600px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。牌桌/工作台组件，低纹理对比，边缘清楚但不抢物品；卡牌正面不得画具体水果种类，避免与运行时图标冲突；九宫格边距按资产清单保留。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：board.frame left=56, right=56, top=48, bottom=48 px；board.surface left=40, right=40, top=40, bottom=40 px。 本图资产顺序严格如下：
R1C1 board.frame [default]：圆角与现有布局一致，边框不要过厚；遮挡判断仍使用程序矩形，图片透明边缘不能改变热区
R2C1 board.surface [default]：浅木或竹席纹理，整体明度高于水果但低于白色订单卡；避免强对比条纹干扰遮挡辨认
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 2-row game sprite sheet with 2 equal cells and 2 occupied cells; unused cells fully transparent. Cell size 1000x800px, sheet 1000x1600px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 board.frame [default]：圆角与现有布局一致，边框不要过厚；遮挡判断仍使用程序矩形，图片透明边缘不能改变热区 | R2C1 board.surface [default]：浅木或竹席纹理，整体明度高于水果但低于白色订单卡；避免强对比条纹干扰遮挡辨认. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `board.frame` | default |
| 2 | 1 | `board.surface` | default |

## Sheet 10: sheet_10_board

规格：**1 行 × 1 列**；单格 512×512px；整图 512×512px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格512×512px，整图512×512px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。牌桌/工作台组件，低纹理对比，边缘清楚但不抢物品；卡牌正面不得画具体水果种类，避免与运行时图标冲突；九宫格边距按资产清单保留。 本图资产顺序严格如下：
R1C1 board.texture [default]：仅在需要更细材质时制作
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。按资产用途绘制完整背景。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 512x512px, sheet 512x512px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 board.texture [default]：仅在需要更细材质时制作. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `board.texture` | default |

## Sheet 11: sheet_11_cards

规格：**2 行 × 2 列**；单格 360×240px；整图 720×480px；无间距、无外边距。

```text
生成一张2列×2行的游戏素材矩阵图集，共4个等大单元格，实际使用3格，剩余格留完全透明。单格360×240px，整图720×480px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。牌桌/工作台组件，低纹理对比，边缘清楚但不抢物品；卡牌正面不得画具体水果种类，避免与运行时图标冲突；九宫格边距按资产清单保留。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：card.fruit_face left=28, right=28, top=28, bottom=28 px；card.back left=28, right=28, top=28, bottom=28 px。 本图资产顺序严格如下：
R1C1 card.fruit_face [default]：米白纸底、左侧类型色条可继续由程序着色；exposed 只比 default 多一圈浅亮边，不能遮挡水果
R1C2 card.fruit_face [exposed]：米白纸底、左侧类型色条可继续由程序着色；exposed 只比 default 多一圈浅亮边，不能遮挡水果；可拿/已露出态：在 default 基础上增加克制的暖白描边或轻微提亮，不改变卡牌尺寸和水果种类
R2C1 card.back [default]：背面不显示水果种类；中央“?”优先由运行时文字绘制，底图只保留筒/袋纹样，避免图像文字影响适配
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 2-column by 2-row game sprite sheet with 4 equal cells and 3 occupied cells; unused cells fully transparent. Cell size 360x240px, sheet 720x480px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 card.fruit_face [default]：米白纸底、左侧类型色条可继续由程序着色；exposed 只比 default 多一圈浅亮边，不能遮挡水果 | R1C2 card.fruit_face [exposed]：米白纸底、左侧类型色条可继续由程序着色；exposed 只比 default 多一圈浅亮边，不能遮挡水果；可拿/已露出态：在 default 基础上增加克制的暖白描边或轻微提亮，不改变卡牌尺寸和水果种类 | R2C1 card.back [default]：背面不显示水果种类；中央“?”优先由运行时文字绘制，底图只保留筒/袋纹样，避免图像文字影响适配. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `card.fruit_face` | default |
| 1 | 2 | `card.fruit_face` | exposed |
| 2 | 1 | `card.back` | default |

## Sheet 12: sheet_12_cards

规格：**1 行 × 1 列**；单格 256×256px；整图 256×256px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格256×256px，整图256×256px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。牌桌/工作台组件，低纹理对比，边缘清楚但不抢物品；卡牌正面不得画具体水果种类，避免与运行时图标冲突；九宫格边距按资产清单保留。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：card.shadow left=40, right=40, top=40, bottom=40 px。 本图资产顺序严格如下：
R1C1 card.shadow [default]：若继续使用运行时阴影，本项可不交付；不要使用硬黑边或大范围模糊
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 256x256px, sheet 256x256px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 card.shadow [default]：若继续使用运行时阴影，本项可不交付；不要使用硬黑边或大范围模糊. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `card.shadow` | default |

## Sheet 13: sheet_13_board

规格：**1 行 × 1 列**；单格 240×320px；整图 240×320px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格240×320px，整图240×320px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。牌桌/工作台组件，低纹理对比，边缘清楚但不抢物品；卡牌正面不得画具体水果种类，避免与运行时图标冲突；九宫格边距按资产清单保留。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：board.reserve_pad left=24, right=24, top=24, bottom=24 px。 本图资产顺序严格如下：
R1C1 board.reserve_pad [default]：后续若要明确“备用区不与主牌堆遮挡”再接入；不改变现有布局和规则
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 240x320px, sheet 240x320px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 board.reserve_pad [default]：后续若要明确“备用区不与主牌堆遮挡”再接入；不改变现有布局和规则. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `board.reserve_pad` | default |

## Sheet 14: sheet_14_scene-small

规格：**1 行 × 2 列**；单格 128×128px；整图 256×128px；无间距、无外边距。

```text
生成一张2列×1行的游戏素材矩阵图集，共2个等大单元格，实际使用2格，剩余格留完全透明。单格128×128px，整图256×128px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。虚构的中国夜市小吃摊，木质摊位、暖色灯泡、竹签筒和牛皮纸包装，不出现真实品牌和文字招牌；场景装饰透明底优先，造型完整，细节适度，不出现可读招牌文字。 本图资产顺序严格如下：
R1C1 stall.bulb [warm]：两种暖色即可，不做高频闪烁；如需呼吸效果，用程序控制透明度；颜色变体 warm：只改变指定配色，不改变造型、结构、视角和尺寸
R1C2 stall.bulb [coral]：两种暖色即可，不做高频闪烁；如需呼吸效果，用程序控制透明度；颜色变体 coral：只改变指定配色，不改变造型、结构、视角和尺寸
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 2-column by 1-row game sprite sheet with 2 equal cells and 2 occupied cells; unused cells fully transparent. Cell size 128x128px, sheet 256x128px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 stall.bulb [warm]：两种暖色即可，不做高频闪烁；如需呼吸效果，用程序控制透明度；颜色变体 warm：只改变指定配色，不改变造型、结构、视角和尺寸 | R1C2 stall.bulb [coral]：两种暖色即可，不做高频闪烁；如需呼吸效果，用程序控制透明度；颜色变体 coral：只改变指定配色，不改变造型、结构、视角和尺寸. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `stall.bulb` | warm |
| 1 | 2 | `stall.bulb` | coral |

## Sheet 15: sheet_15_scene-wide

规格：**1 行 × 1 列**；单格 1080×360px；整图 1080×360px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格1080×360px，整图1080×360px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。虚构的中国夜市小吃摊，木质摊位、暖色灯泡、竹签筒和牛皮纸包装，不出现真实品牌和文字招牌；场景装饰透明底优先，造型完整，细节适度，不出现可读招牌文字。 本图资产顺序严格如下：
R1C1 stall.awning [default]：原创条纹或布边，不使用任何现实连锁小吃店的招牌配色组合与标识；若背景已包含遮阳篷则不要重复叠加
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 1080x360px, sheet 1080x360px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 stall.awning [default]：原创条纹或布边，不使用任何现实连锁小吃店的招牌配色组合与标识；若背景已包含遮阳篷则不要重复叠加. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `stall.awning` | default |

## Sheet 16: sheet_16_scene-props

规格：**1 行 × 1 列**；单格 720×240px；整图 720×240px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格720×240px，整图720×240px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。虚构的中国夜市小吃摊，木质摊位、暖色灯泡、竹签筒和牛皮纸包装，不出现真实品牌和文字招牌；场景装饰透明底优先，造型完整，细节适度，不出现可读招牌文字。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：stall.signboard left=48, right=48, top=36, bottom=36 px。 本图资产顺序严格如下：
R1C1 stall.signboard [default]：招牌本身不含现实地名、人名或品牌；标题文字仍由运行时绘制，便于调整
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 720x240px, sheet 720x240px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 stall.signboard [default]：招牌本身不含现实地名、人名或品牌；标题文字仍由运行时绘制，便于调整. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `stall.signboard` | default |

## Sheet 17: sheet_17_scene-props

规格：**1 行 × 2 列**；单格 256×384px；整图 512×384px；无间距、无外边距。

```text
生成一张2列×1行的游戏素材矩阵图集，共2个等大单元格，实际使用2格，剩余格留完全透明。单格256×384px，整图512×384px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。虚构的中国夜市小吃摊，木质摊位、暖色灯泡、竹签筒和牛皮纸包装，不出现真实品牌和文字招牌；场景装饰透明底优先，造型完整，细节适度，不出现可读招牌文字。 本图资产顺序严格如下：
R1C1 stall.bamboo_tube [default]：造型圆润、开口清楚；不要让密集竹签变成难以缩小辨认的细线
R1C2 stall.paper_bag [default]：袋面保持空白或只有原创几何压纹，不写收益、品牌和现实店铺信息
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 2-column by 1-row game sprite sheet with 2 equal cells and 2 occupied cells; unused cells fully transparent. Cell size 256x384px, sheet 512x384px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 stall.bamboo_tube [default]：造型圆润、开口清楚；不要让密集竹签变成难以缩小辨认的细线 | R1C2 stall.paper_bag [default]：袋面保持空白或只有原创几何压纹，不写收益、品牌和现实店铺信息. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `stall.bamboo_tube` | default |
| 1 | 2 | `stall.paper_bag` | default |

## Sheet 18: sheet_18_scene-props

规格：**1 行 × 1 列**；单格 512×512px；整图 512×512px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格512×512px，整图512×512px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。虚构的中国夜市小吃摊，木质摊位、暖色灯泡、竹签筒和牛皮纸包装，不出现真实品牌和文字招牌；场景装饰透明底优先，造型完整，细节适度，不出现可读招牌文字。 本图资产顺序严格如下：
R1C1 stall.syrup_pot [default]：糖锅与糖浆演出道具，仅用于完成反馈，不对应熬糖玩法
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 512x512px, sheet 512x512px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 stall.syrup_pot [default]：糖锅与糖浆演出道具，仅用于完成反馈，不对应熬糖玩法. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `stall.syrup_pot` | default |

## Sheet 19: sheet_19_scene-wide

规格：**1 行 × 1 列**；单格 1170×500px；整图 1170×500px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格1170×500px，整图1170×500px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。虚构的中国夜市小吃摊，木质摊位、暖色灯泡、竹签筒和牛皮纸包装，不出现真实品牌和文字招牌；场景装饰透明底优先，造型完整，细节适度，不出现可读招牌文字。 本图资产顺序严格如下：
R1C1 night.skyline [default]：只出现虚构摊位轮廓、灯笼和棚子，不出现可读文字、现实地标或品牌
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 1170x500px, sheet 1170x500px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 night.skyline [default]：只出现虚构摊位轮廓、灯笼和棚子，不出现可读文字、现实地标或品牌. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `night.skyline` | default |

## Sheet 20: sheet_20_scene-small

规格：**1 行 × 2 列**；单格 160×240px；整图 320×240px；无间距、无外边距。

```text
生成一张2列×1行的游戏素材矩阵图集，共2个等大单元格，实际使用2格，剩余格留完全透明。单格160×240px，整图320×240px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。虚构的中国夜市小吃摊，木质摊位、暖色灯泡、竹签筒和牛皮纸包装，不出现真实品牌和文字招牌；场景装饰透明底优先，造型完整，细节适度，不出现可读招牌文字。 本图资产顺序严格如下：
R1C1 night.lantern [red]：灯面不写现实地名或宗教/运势文字；不使用真实组织标志；颜色变体 red：只改变指定配色，不改变造型、结构、视角和尺寸
R1C2 night.lantern [gold]：灯面不写现实地名或宗教/运势文字；不使用真实组织标志；颜色变体 gold：只改变指定配色，不改变造型、结构、视角和尺寸
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 2-column by 1-row game sprite sheet with 2 equal cells and 2 occupied cells; unused cells fully transparent. Cell size 160x240px, sheet 320x240px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 night.lantern [red]：灯面不写现实地名或宗教/运势文字；不使用真实组织标志；颜色变体 red：只改变指定配色，不改变造型、结构、视角和尺寸 | R1C2 night.lantern [gold]：灯面不写现实地名或宗教/运势文字；不使用真实组织标志；颜色变体 gold：只改变指定配色，不改变造型、结构、视角和尺寸. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `night.lantern` | red |
| 1 | 2 | `night.lantern` | gold |

## Sheet 21: sheet_21_panel-modals

规格：**1 行 × 1 列**；单格 720×640px；整图 720×640px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格720×640px，整图720×640px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：ui.panel.modal left=56, right=56, top=56, bottom=56 px。 本图资产顺序严格如下：
R1C1 ui.panel.modal [default]：米白/奶油色纸面，圆角 20–22 逻辑像素；顶部可留标题装饰区，底部按钮区需平整
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 720x640px, sheet 720x640px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.panel.modal [default]：米白/奶油色纸面，圆角 20–22 逻辑像素；顶部可留标题装饰区，底部按钮区需平整. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.panel.modal` | default |

## Sheet 22: sheet_22_panel-home-cards

规格：**1 行 × 3 列**；单格 720×480px；整图 2160×480px；无间距、无外边距。

```text
生成一张3列×1行的游戏素材矩阵图集，共3个等大单元格，实际使用3格，剩余格留完全透明。单格720×480px，整图2160×480px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：ui.panel.home_card left=48, right=48, top=40, bottom=40 px。 本图资产顺序严格如下：
R1C1 ui.panel.home_card [practice]：练习和挑战用不同强调色，锁定态降低饱和但仍清楚；左侧色条和右侧图标位置由程序保留；变体 practice：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸
R1C2 ui.panel.home_card [challenge]：练习和挑战用不同强调色，锁定态降低饱和但仍清楚；左侧色条和右侧图标位置由程序保留；变体 challenge：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸
R1C3 ui.panel.home_card [locked]：练习和挑战用不同强调色，锁定态降低饱和但仍清楚；左侧色条和右侧图标位置由程序保留；未解锁态：降低饱和度并保留锁图标位置，不画额外文字
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 3-column by 1-row game sprite sheet with 3 equal cells and 3 occupied cells; unused cells fully transparent. Cell size 720x480px, sheet 2160x480px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.panel.home_card [practice]：练习和挑战用不同强调色，锁定态降低饱和但仍清楚；左侧色条和右侧图标位置由程序保留；变体 practice：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸 | R1C2 ui.panel.home_card [challenge]：练习和挑战用不同强调色，锁定态降低饱和但仍清楚；左侧色条和右侧图标位置由程序保留；变体 challenge：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸 | R1C3 ui.panel.home_card [locked]：练习和挑战用不同强调色，锁定态降低饱和但仍清楚；左侧色条和右侧图标位置由程序保留；未解锁态：降低饱和度并保留锁图标位置，不画额外文字. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.panel.home_card` | practice |
| 1 | 2 | `ui.panel.home_card` | challenge |
| 1 | 3 | `ui.panel.home_card` | locked |

## Sheet 23: sheet_23_panel-howto

规格：**1 行 × 1 列**；单格 900×220px；整图 900×220px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格900×220px，整图900×220px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：ui.panel.howto left=36, right=36, top=28, bottom=28 px。 本图资产顺序严格如下：
R1C1 ui.panel.howto [default]：深色半透明质感可继续由程序实现；若出图，只需低对比底板，不把说明文字烘焙进图片
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 900x220px, sheet 900x220px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.panel.howto [default]：深色半透明质感可继续由程序实现；若出图，只需低对比底板，不把说明文字烘焙进图片. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.panel.howto` | default |

## Sheet 24: sheet_24_panel-tool

规格：**1 行 × 2 列**；单格 300×180px；整图 600×180px；无间距、无外边距。

```text
生成一张2列×1行的游戏素材矩阵图集，共2个等大单元格，实际使用2格，剩余格留完全透明。单格300×180px，整图600×180px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：ui.panel.tool left=28, right=28, top=28, bottom=28 px。 本图资产顺序严格如下：
R1C1 ui.panel.tool [normal]：图标、名称和次数文字分层绘制
R1C2 ui.panel.tool [disabled]：图标、名称和次数文字分层绘制；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 2-column by 1-row game sprite sheet with 2 equal cells and 2 occupied cells; unused cells fully transparent. Cell size 300x180px, sheet 600x180px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.panel.tool [normal]：图标、名称和次数文字分层绘制 | R1C2 ui.panel.tool [disabled]：图标、名称和次数文字分层绘制；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.panel.tool` | normal |
| 1 | 2 | `ui.panel.tool` | disabled |

## Sheet 25: sheet_25_button-primary

规格：**2 行 × 3 列**；单格 360×144px；整图 1080×288px；无间距、无外边距。

```text
生成一张3列×2行的游戏素材矩阵图集，共6个等大单元格，实际使用6格，剩余格留完全透明。单格360×144px，整图1080×288px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：ui.button.primary left=48, right=48, top=40, bottom=40 px；ui.button.green left=48, right=48, top=40, bottom=40 px。 本图资产顺序严格如下：
R1C1 ui.button.primary [normal]：normal 带柔和底部厚度，pressed 下沉 2–3 像素；文字由运行时绘制，主要按钮高度不得低于 40
R1C2 ui.button.primary [pressed]：normal 带柔和底部厚度，pressed 下沉 2–3 像素；文字由运行时绘制，主要按钮高度不得低于 40；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标
R1C3 ui.button.primary [disabled]：normal 带柔和底部厚度，pressed 下沉 2–3 像素；文字由运行时绘制，主要按钮高度不得低于 40；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字
R2C1 ui.button.green [normal]：绿色只用于积极确认，不与水果猕猴桃色混淆；广告标识保持通用，不使用任何真实广告平台商标
R2C2 ui.button.green [pressed]：绿色只用于积极确认，不与水果猕猴桃色混淆；广告标识保持通用，不使用任何真实广告平台商标；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标
R2C3 ui.button.green [disabled]：绿色只用于积极确认，不与水果猕猴桃色混淆；广告标识保持通用，不使用任何真实广告平台商标；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 3-column by 2-row game sprite sheet with 6 equal cells and 6 occupied cells; unused cells fully transparent. Cell size 360x144px, sheet 1080x288px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.button.primary [normal]：normal 带柔和底部厚度，pressed 下沉 2–3 像素；文字由运行时绘制，主要按钮高度不得低于 40 | R1C2 ui.button.primary [pressed]：normal 带柔和底部厚度，pressed 下沉 2–3 像素；文字由运行时绘制，主要按钮高度不得低于 40；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标 | R1C3 ui.button.primary [disabled]：normal 带柔和底部厚度，pressed 下沉 2–3 像素；文字由运行时绘制，主要按钮高度不得低于 40；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字 | R2C1 ui.button.green [normal]：绿色只用于积极确认，不与水果猕猴桃色混淆；广告标识保持通用，不使用任何真实广告平台商标 | R2C2 ui.button.green [pressed]：绿色只用于积极确认，不与水果猕猴桃色混淆；广告标识保持通用，不使用任何真实广告平台商标；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标 | R2C3 ui.button.green [disabled]：绿色只用于积极确认，不与水果猕猴桃色混淆；广告标识保持通用，不使用任何真实广告平台商标；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.button.primary` | normal |
| 1 | 2 | `ui.button.primary` | pressed |
| 1 | 3 | `ui.button.primary` | disabled |
| 2 | 1 | `ui.button.green` | normal |
| 2 | 2 | `ui.button.green` | pressed |
| 2 | 3 | `ui.button.green` | disabled |

## Sheet 26: sheet_26_button-secondary

规格：**1 行 × 3 列**；单格 320×132px；整图 960×132px；无间距、无外边距。

```text
生成一张3列×1行的游戏素材矩阵图集，共3个等大单元格，实际使用3格，剩余格留完全透明。单格320×132px，整图960×132px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：ui.button.secondary left=44, right=44, top=36, bottom=36 px。 本图资产顺序严格如下：
R1C1 ui.button.secondary [normal]：浅木/米色调，文字使用深棕色；按下态明确但不抢主按钮
R1C2 ui.button.secondary [pressed]：浅木/米色调，文字使用深棕色；按下态明确但不抢主按钮；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标
R1C3 ui.button.secondary [disabled]：浅木/米色调，文字使用深棕色；按下态明确但不抢主按钮；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 3-column by 1-row game sprite sheet with 3 equal cells and 3 occupied cells; unused cells fully transparent. Cell size 320x132px, sheet 960x132px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.button.secondary [normal]：浅木/米色调，文字使用深棕色；按下态明确但不抢主按钮 | R1C2 ui.button.secondary [pressed]：浅木/米色调，文字使用深棕色；按下态明确但不抢主按钮；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标 | R1C3 ui.button.secondary [disabled]：浅木/米色调，文字使用深棕色；按下态明确但不抢主按钮；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.button.secondary` | normal |
| 1 | 2 | `ui.button.secondary` | pressed |
| 1 | 3 | `ui.button.secondary` | disabled |

## Sheet 27: sheet_27_button-home

规格：**1 行 × 2 列**；单格 200×120px；整图 400×120px；无间距、无外边距。

```text
生成一张2列×1行的游戏素材矩阵图集，共2个等大单元格，实际使用2格，剩余格留完全透明。单格200×120px，整图400×120px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：ui.button.home left=28, right=28, top=24, bottom=24 px。 本图资产顺序严格如下：
R1C1 ui.button.home [normal]：可继续显示“首页”文字；若改用房子/摊位图标，需同时保留可理解的文字或无障碍名称
R1C2 ui.button.home [pressed]：可继续显示“首页”文字；若改用房子/摊位图标，需同时保留可理解的文字或无障碍名称；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 2-column by 1-row game sprite sheet with 2 equal cells and 2 occupied cells; unused cells fully transparent. Cell size 200x120px, sheet 400x120px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.button.home [normal]：可继续显示“首页”文字；若改用房子/摊位图标，需同时保留可理解的文字或无障碍名称 | R1C2 ui.button.home [pressed]：可继续显示“首页”文字；若改用房子/摊位图标，需同时保留可理解的文字或无障碍名称；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.button.home` | normal |
| 1 | 2 | `ui.button.home` | pressed |

## Sheet 28: sheet_28_progress-bars

规格：**1 行 × 2 列**；单格 64×24px；整图 128×24px；无间距、无外边距。

```text
生成一张2列×1行的游戏素材矩阵图集，共2个等大单元格，实际使用2格，剩余格留完全透明。单格64×24px，整图128×24px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：ui.progress.track left=12, right=12, top=12, bottom=12 px；ui.progress.fill left=12, right=12, top=12, bottom=12 px。 本图资产顺序严格如下：
R1C1 ui.progress.track [default]：圆角胶囊，颜色低对比
R1C2 ui.progress.fill [default]：使用绿色或金色，与 track 明度区分；进度变化由程序裁剪宽度
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 2-column by 1-row game sprite sheet with 2 equal cells and 2 occupied cells; unused cells fully transparent. Cell size 64x24px, sheet 128x24px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.progress.track [default]：圆角胶囊，颜色低对比 | R1C2 ui.progress.fill [default]：使用绿色或金色，与 track 明度区分；进度变化由程序裁剪宽度. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.progress.track` | default |
| 1 | 2 | `ui.progress.fill` | default |

## Sheet 29: sheet_29_toast-badges

规格：**1 行 × 1 列**；单格 720×108px；整图 720×108px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格720×108px，整图720×108px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：ui.toast left=36, right=36, top=28, bottom=28 px。 本图资产顺序严格如下：
R1C1 ui.toast [default]：深棕半透明底，文字白色；图片不含具体提示文案
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 720x108px, sheet 720x108px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.toast [default]：深棕半透明底，文字白色；图片不含具体提示文案. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.toast` | default |

## Sheet 30: sheet_30_toast-badges

规格：**1 行 × 1 列**；单格 360×96px；整图 360×96px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格360×96px，整图360×96px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：ui.badge.gold left=32, right=32, top=24, bottom=24 px。 本图资产顺序严格如下：
R1C1 ui.badge.gold [default]：保留中央文字区，不烘焙“+1”等可能变化的数值；玩家可见数值由运行时按实际完成数生成
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 360x96px, sheet 360x96px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.badge.gold [default]：保留中央文字区，不烘焙“+1”等可能变化的数值；玩家可见数值由运行时按实际完成数生成. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.badge.gold` | default |

## Sheet 31: sheet_31_small-icons

规格：**2 行 × 4 列**；单格 128×128px；整图 512×256px；无间距、无外边距。

```text
生成一张4列×2行的游戏素材矩阵图集，共8个等大单元格，实际使用6格，剩余格留完全透明。单格128×128px，整图512×256px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。 本图资产顺序严格如下：
R1C1 ui.icon.lock [default]：圆润挂锁，不用写实金属或复杂纹理；锁定卡片仍可点击查看原因
R1C2 ui.icon.home [default]：与 ui.button.home 搭配；若图标在小屏不够清楚，保留“首页”文字
R1C3 ui.icon.sound [on]：后续设置入口的音效开关图标；开关状态 on：图形语义明确，off 可使用简洁斜杠，不添加文字
R1C4 ui.icon.sound [off]：后续设置入口的音效开关图标；开关状态 off：图形语义明确，off 可使用简洁斜杠，不添加文字
R2C1 ui.icon.music [on]：与音效图标保持同一线宽和圆角；开关状态 on：图形语义明确，off 可使用简洁斜杠，不添加文字
R2C2 ui.icon.music [off]：与音效图标保持同一线宽和圆角；开关状态 off：图形语义明确，off 可使用简洁斜杠，不添加文字
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 4-column by 2-row game sprite sheet with 8 equal cells and 6 occupied cells; unused cells fully transparent. Cell size 128x128px, sheet 512x256px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.icon.lock [default]：圆润挂锁，不用写实金属或复杂纹理；锁定卡片仍可点击查看原因 | R1C2 ui.icon.home [default]：与 ui.button.home 搭配；若图标在小屏不够清楚，保留“首页”文字 | R1C3 ui.icon.sound [on]：后续设置入口的音效开关图标；开关状态 on：图形语义明确，off 可使用简洁斜杠，不添加文字 | R1C4 ui.icon.sound [off]：后续设置入口的音效开关图标；开关状态 off：图形语义明确，off 可使用简洁斜杠，不添加文字 | R2C1 ui.icon.music [on]：与音效图标保持同一线宽和圆角；开关状态 on：图形语义明确，off 可使用简洁斜杠，不添加文字 | R2C2 ui.icon.music [off]：与音效图标保持同一线宽和圆角；开关状态 off：图形语义明确，off 可使用简洁斜杠，不添加文字. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.icon.lock` | default |
| 1 | 2 | `ui.icon.home` | default |
| 1 | 3 | `ui.icon.sound` | on |
| 1 | 4 | `ui.icon.sound` | off |
| 2 | 1 | `ui.icon.music` | on |
| 2 | 2 | `ui.icon.music` | off |

## Sheet 32: sheet_32_small-icons

规格：**1 行 × 1 列**；单格 96×96px；整图 96×96px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格96×96px，整图96×96px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。 本图资产顺序严格如下：
R1C1 ui.icon.ad [default]：使用原创三角形/胶片符号，不含任何广告平台 Logo
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 96x96px, sheet 96x96px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.icon.ad [default]：使用原创三角形/胶片符号，不含任何广告平台 Logo. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.icon.ad` | default |

## Sheet 33: sheet_33_misc-ui

规格：**2 行 × 4 列**；单格 192×192px；整图 768×384px；无间距、无外边距。

```text
生成一张4列×2行的游戏素材矩阵图集，共8个等大单元格，实际使用8格，剩余格留完全透明。单格192×192px，整图768×384px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。休闲游戏UI组件，圆角、纸张或浅木质感、柔和阴影、清楚层级；不烘焙文字；按钮 normal/pressed/disabled 必须保持相同尺寸，仅改变明度、位移和饱和度。 本图资产顺序严格如下：
R1C1 ui.guide.hand [tap-loop/frame-01]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C2 ui.guide.hand [tap-loop/frame-02]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C3 ui.guide.hand [tap-loop/frame-03]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C4 ui.guide.hand [tap-loop/frame-04]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R2C1 ui.guide.hand [tap-loop/frame-05]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R2C2 ui.guide.hand [tap-loop/frame-06]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R2C3 ui.guide.hand [tap-loop/frame-07]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R2C4 ui.guide.hand [tap-loop/frame-08]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 4-column by 2-row game sprite sheet with 8 equal cells and 8 occupied cells; unused cells fully transparent. Cell size 192x192px, sheet 768x384px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 ui.guide.hand [tap-loop/frame-01]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C2 ui.guide.hand [tap-loop/frame-02]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C3 ui.guide.hand [tap-loop/frame-03]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C4 ui.guide.hand [tap-loop/frame-04]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R2C1 ui.guide.hand [tap-loop/frame-05]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R2C2 ui.guide.hand [tap-loop/frame-06]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R2C3 ui.guide.hand [tap-loop/frame-07]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R2C4 ui.guide.hand [tap-loop/frame-08]：原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `ui.guide.hand` | tap-loop/frame-01 |
| 1 | 2 | `ui.guide.hand` | tap-loop/frame-02 |
| 1 | 3 | `ui.guide.hand` | tap-loop/frame-03 |
| 1 | 4 | `ui.guide.hand` | tap-loop/frame-04 |
| 2 | 1 | `ui.guide.hand` | tap-loop/frame-05 |
| 2 | 2 | `ui.guide.hand` | tap-loop/frame-06 |
| 2 | 3 | `ui.guide.hand` | tap-loop/frame-07 |
| 2 | 4 | `ui.guide.hand` | tap-loop/frame-08 |

## Sheet 34: sheet_34_tool-icons

规格：**3 行 × 4 列**；单格 128×128px；整图 512×384px；无间距、无外边距。

```text
生成一张4列×3行的游戏素材矩阵图集，共12个等大单元格，实际使用12格，剩余格留完全透明。单格128×128px，整图512×384px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。单个工具图标，粗轮廓、少细节、高识别度，透明底，居中，适合30–36逻辑像素；状态之间只改变颜色、明暗或按压位移，不改变图形含义，不画文字。 本图资产顺序严格如下：
R1C1 tool.hint [normal]：图形与下方“提示”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比
R1C2 tool.hint [pressed]：图形与下方“提示”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标
R1C3 tool.hint [disabled]：图形与下方“提示”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字
R1C4 tool.undo [normal]：图形与下方“撤销”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比
R2C1 tool.undo [pressed]：图形与下方“撤销”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标
R2C2 tool.undo [disabled]：图形与下方“撤销”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字
R2C3 tool.shake [normal]：图形与下方“颠锅”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比
R2C4 tool.shake [pressed]：图形与下方“颠锅”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标
R3C1 tool.shake [disabled]：图形与下方“颠锅”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字
R3C2 tool.restart [normal]：图形与下方“重开”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比
R3C3 tool.restart [pressed]：图形与下方“重开”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标
R3C4 tool.restart [disabled]：图形与下方“重开”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 4-column by 3-row game sprite sheet with 12 equal cells and 12 occupied cells; unused cells fully transparent. Cell size 128x128px, sheet 512x384px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 tool.hint [normal]：图形与下方“提示”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比 | R1C2 tool.hint [pressed]：图形与下方“提示”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标 | R1C3 tool.hint [disabled]：图形与下方“提示”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字 | R1C4 tool.undo [normal]：图形与下方“撤销”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比 | R2C1 tool.undo [pressed]：图形与下方“撤销”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标 | R2C2 tool.undo [disabled]：图形与下方“撤销”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字 | R2C3 tool.shake [normal]：图形与下方“颠锅”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比 | R2C4 tool.shake [pressed]：图形与下方“颠锅”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标 | R3C1 tool.shake [disabled]：图形与下方“颠锅”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字 | R3C2 tool.restart [normal]：图形与下方“重开”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比 | R3C3 tool.restart [pressed]：图形与下方“重开”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；按下态：在 normal 基础上轻微下压、明度略降或整体缩小约2%，保持轮廓和布局，不换成另一个图标 | R3C4 tool.restart [disabled]：图形与下方“重开”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比；禁用态：降低饱和度与对比度，保留清晰外形，不增加锁、叉或文字. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `tool.hint` | normal |
| 1 | 2 | `tool.hint` | pressed |
| 1 | 3 | `tool.hint` | disabled |
| 1 | 4 | `tool.undo` | normal |
| 2 | 1 | `tool.undo` | pressed |
| 2 | 2 | `tool.undo` | disabled |
| 2 | 3 | `tool.shake` | normal |
| 2 | 4 | `tool.shake` | pressed |
| 3 | 1 | `tool.shake` | disabled |
| 3 | 2 | `tool.restart` | normal |
| 3 | 3 | `tool.restart` | pressed |
| 3 | 4 | `tool.restart` | disabled |

## Sheet 35: sheet_35_fx-hint-ring

规格：**1 行 × 6 列**；单格 192×192px；整图 1152×192px；无间距、无外边距。

```text
生成一张6列×1行的游戏素材矩阵图集，共6个等大单元格，实际使用6格，剩余格留完全透明。单格192×192px，整图1152×192px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。特效序列的每一帧独立占一格，格内动作居中，帧间连续，不能把多个动作阶段叠在同一格；透明底，粒子不越过单元格，不遮挡其他格。 本图资产顺序严格如下：
R1C1 fx.hint_ring [loop/frame-01]：6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C2 fx.hint_ring [loop/frame-02]：6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C3 fx.hint_ring [loop/frame-03]：6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C4 fx.hint_ring [loop/frame-04]：6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C5 fx.hint_ring [loop/frame-05]：6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C6 fx.hint_ring [loop/frame-06]：6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 6-column by 1-row game sprite sheet with 6 equal cells and 6 occupied cells; unused cells fully transparent. Cell size 192x192px, sheet 1152x192px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 fx.hint_ring [loop/frame-01]：6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C2 fx.hint_ring [loop/frame-02]：6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C3 fx.hint_ring [loop/frame-03]：6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C4 fx.hint_ring [loop/frame-04]：6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C5 fx.hint_ring [loop/frame-05]：6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C6 fx.hint_ring [loop/frame-06]：6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `fx.hint_ring` | loop/frame-01 |
| 1 | 2 | `fx.hint_ring` | loop/frame-02 |
| 1 | 3 | `fx.hint_ring` | loop/frame-03 |
| 1 | 4 | `fx.hint_ring` | loop/frame-04 |
| 1 | 5 | `fx.hint_ring` | loop/frame-05 |
| 1 | 6 | `fx.hint_ring` | loop/frame-06 |

## Sheet 36: sheet_36_fx-skewer-burst

规格：**2 行 × 8 列**；单格 256×256px；整图 2048×512px；无间距、无外边距。

```text
生成一张8列×2行的游戏素材矩阵图集，共16个等大单元格，实际使用12格，剩余格留完全透明。单格256×256px，整图2048×512px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。特效序列的每一帧独立占一格，格内动作居中，帧间连续，不能把多个动作阶段叠在同一格；透明底，粒子不越过单元格，不遮挡其他格。 本图资产顺序严格如下：
R1C1 fx.skewer_burst [one-shot/frame-01]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C2 fx.skewer_burst [one-shot/frame-02]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C3 fx.skewer_burst [one-shot/frame-03]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C4 fx.skewer_burst [one-shot/frame-04]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C5 fx.skewer_burst [one-shot/frame-05]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C6 fx.skewer_burst [one-shot/frame-06]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C7 fx.skewer_burst [one-shot/frame-07]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C8 fx.skewer_burst [one-shot/frame-08]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R2C1 fx.skewer_burst [one-shot/frame-09]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R2C2 fx.skewer_burst [one-shot/frame-10]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R2C3 fx.skewer_burst [one-shot/frame-11]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R2C4 fx.skewer_burst [one-shot/frame-12]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 8-column by 2-row game sprite sheet with 16 equal cells and 12 occupied cells; unused cells fully transparent. Cell size 256x256px, sheet 2048x512px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 fx.skewer_burst [one-shot/frame-01]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C2 fx.skewer_burst [one-shot/frame-02]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C3 fx.skewer_burst [one-shot/frame-03]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C4 fx.skewer_burst [one-shot/frame-04]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C5 fx.skewer_burst [one-shot/frame-05]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C6 fx.skewer_burst [one-shot/frame-06]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C7 fx.skewer_burst [one-shot/frame-07]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C8 fx.skewer_burst [one-shot/frame-08]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R2C1 fx.skewer_burst [one-shot/frame-09]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R2C2 fx.skewer_burst [one-shot/frame-10]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R2C3 fx.skewer_burst [one-shot/frame-11]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R2C4 fx.skewer_burst [one-shot/frame-12]：12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `fx.skewer_burst` | one-shot/frame-01 |
| 1 | 2 | `fx.skewer_burst` | one-shot/frame-02 |
| 1 | 3 | `fx.skewer_burst` | one-shot/frame-03 |
| 1 | 4 | `fx.skewer_burst` | one-shot/frame-04 |
| 1 | 5 | `fx.skewer_burst` | one-shot/frame-05 |
| 1 | 6 | `fx.skewer_burst` | one-shot/frame-06 |
| 1 | 7 | `fx.skewer_burst` | one-shot/frame-07 |
| 1 | 8 | `fx.skewer_burst` | one-shot/frame-08 |
| 2 | 1 | `fx.skewer_burst` | one-shot/frame-09 |
| 2 | 2 | `fx.skewer_burst` | one-shot/frame-10 |
| 2 | 3 | `fx.skewer_burst` | one-shot/frame-11 |
| 2 | 4 | `fx.skewer_burst` | one-shot/frame-12 |

## Sheet 37: sheet_37_particles

规格：**2 行 × 4 列**；单格 512×256px；整图 2048×512px；无间距、无外边距。

```text
生成一张4列×2行的游戏素材矩阵图集，共8个等大单元格，实际使用6格，剩余格留完全透明。单格512×256px，整图2048×512px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。特效序列的每一帧独立占一格，格内动作居中，帧间连续，不能把多个动作阶段叠在同一格；透明底，粒子不越过单元格，不遮挡其他格。 本图资产顺序严格如下：
R1C1 fx.confetti [rect]：一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号；变体 rect：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸
R1C2 fx.confetti [circle]：一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号；变体 circle：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸
R1C3 fx.confetti [star]：一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号；变体 star：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸
R1C4 fx.confetti [sugar]：一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号；变体 sugar：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸
R2C1 fx.confetti [ribbon]：一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号；变体 ribbon：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸
R2C2 fx.confetti [spark]：一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号；变体 spark：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 4-column by 2-row game sprite sheet with 8 equal cells and 6 occupied cells; unused cells fully transparent. Cell size 512x256px, sheet 2048x512px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 fx.confetti [rect]：一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号；变体 rect：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸 | R1C2 fx.confetti [circle]：一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号；变体 circle：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸 | R1C3 fx.confetti [star]：一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号；变体 star：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸 | R1C4 fx.confetti [sugar]：一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号；变体 sugar：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸 | R2C1 fx.confetti [ribbon]：一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号；变体 ribbon：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸 | R2C2 fx.confetti [spark]：一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号；变体 spark：严格对应清单中的该状态或主题，保持与其他变体相同的造型比例、视角、光照和单格尺寸. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `fx.confetti` | rect |
| 1 | 2 | `fx.confetti` | circle |
| 1 | 3 | `fx.confetti` | star |
| 1 | 4 | `fx.confetti` | sugar |
| 2 | 1 | `fx.confetti` | ribbon |
| 2 | 2 | `fx.confetti` | spark |

## Sheet 38: sheet_38_fx-tap-ripple

规格：**1 行 × 6 列**；单格 128×128px；整图 768×128px；无间距、无外边距。

```text
生成一张6列×1行的游戏素材矩阵图集，共6个等大单元格，实际使用6格，剩余格留完全透明。单格128×128px，整图768×128px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。特效序列的每一帧独立占一格，格内动作居中，帧间连续，不能把多个动作阶段叠在同一格；透明底，粒子不越过单元格，不遮挡其他格。 本图资产顺序严格如下：
R1C1 fx.tap_ripple [one-shot/frame-01]：6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C2 fx.tap_ripple [one-shot/frame-02]：6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C3 fx.tap_ripple [one-shot/frame-03]：6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C4 fx.tap_ripple [one-shot/frame-04]：6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C5 fx.tap_ripple [one-shot/frame-05]：6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C6 fx.tap_ripple [one-shot/frame-06]：6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 6-column by 1-row game sprite sheet with 6 equal cells and 6 occupied cells; unused cells fully transparent. Cell size 128x128px, sheet 768x128px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 fx.tap_ripple [one-shot/frame-01]：6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C2 fx.tap_ripple [one-shot/frame-02]：6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C3 fx.tap_ripple [one-shot/frame-03]：6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C4 fx.tap_ripple [one-shot/frame-04]：6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C5 fx.tap_ripple [one-shot/frame-05]：6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C6 fx.tap_ripple [one-shot/frame-06]：6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `fx.tap_ripple` | one-shot/frame-01 |
| 1 | 2 | `fx.tap_ripple` | one-shot/frame-02 |
| 1 | 3 | `fx.tap_ripple` | one-shot/frame-03 |
| 1 | 4 | `fx.tap_ripple` | one-shot/frame-04 |
| 1 | 5 | `fx.tap_ripple` | one-shot/frame-05 |
| 1 | 6 | `fx.tap_ripple` | one-shot/frame-06 |

## Sheet 39: sheet_39_fx-syrup-sweep

规格：**3 行 × 4 列**；单格 512×640px；整图 2048×1920px；无间距、无外边距。

```text
生成一张4列×3行的游戏素材矩阵图集，共12个等大单元格，实际使用10格，剩余格留完全透明。单格512×640px，整图2048×1920px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。特效序列的每一帧独立占一格，格内动作居中，帧间连续，不能把多个动作阶段叠在同一格；透明底，粒子不越过单元格，不遮挡其他格。 本图资产顺序严格如下：
R1C1 fx.syrup_sweep [one-shot/frame-01]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C2 fx.syrup_sweep [one-shot/frame-02]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C3 fx.syrup_sweep [one-shot/frame-03]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C4 fx.syrup_sweep [one-shot/frame-04]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R2C1 fx.syrup_sweep [one-shot/frame-05]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R2C2 fx.syrup_sweep [one-shot/frame-06]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R2C3 fx.syrup_sweep [one-shot/frame-07]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R2C4 fx.syrup_sweep [one-shot/frame-08]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R3C1 fx.syrup_sweep [one-shot/frame-09]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R3C2 fx.syrup_sweep [one-shot/frame-10]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 4-column by 3-row game sprite sheet with 12 equal cells and 10 occupied cells; unused cells fully transparent. Cell size 512x640px, sheet 2048x1920px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 fx.syrup_sweep [one-shot/frame-01]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C2 fx.syrup_sweep [one-shot/frame-02]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C3 fx.syrup_sweep [one-shot/frame-03]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C4 fx.syrup_sweep [one-shot/frame-04]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R2C1 fx.syrup_sweep [one-shot/frame-05]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R2C2 fx.syrup_sweep [one-shot/frame-06]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R2C3 fx.syrup_sweep [one-shot/frame-07]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R2C4 fx.syrup_sweep [one-shot/frame-08]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R3C1 fx.syrup_sweep [one-shot/frame-09]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R3C2 fx.syrup_sweep [one-shot/frame-10]：10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `fx.syrup_sweep` | one-shot/frame-01 |
| 1 | 2 | `fx.syrup_sweep` | one-shot/frame-02 |
| 1 | 3 | `fx.syrup_sweep` | one-shot/frame-03 |
| 1 | 4 | `fx.syrup_sweep` | one-shot/frame-04 |
| 2 | 1 | `fx.syrup_sweep` | one-shot/frame-05 |
| 2 | 2 | `fx.syrup_sweep` | one-shot/frame-06 |
| 2 | 3 | `fx.syrup_sweep` | one-shot/frame-07 |
| 2 | 4 | `fx.syrup_sweep` | one-shot/frame-08 |
| 3 | 1 | `fx.syrup_sweep` | one-shot/frame-09 |
| 3 | 2 | `fx.syrup_sweep` | one-shot/frame-10 |

## Sheet 40: sheet_40_fx-unlock

规格：**1 行 × 8 列**；单格 256×256px；整图 2048×256px；无间距、无外边距。

```text
生成一张8列×1行的游戏素材矩阵图集，共8个等大单元格，实际使用8格，剩余格留完全透明。单格256×256px，整图2048×256px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。特效序列的每一帧独立占一格，格内动作居中，帧间连续，不能把多个动作阶段叠在同一格；透明底，粒子不越过单元格，不遮挡其他格。 本图资产顺序严格如下：
R1C1 fx.unlock [one-shot/frame-01]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C2 fx.unlock [one-shot/frame-02]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C3 fx.unlock [one-shot/frame-03]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C4 fx.unlock [one-shot/frame-04]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C5 fx.unlock [one-shot/frame-05]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C6 fx.unlock [one-shot/frame-06]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C7 fx.unlock [one-shot/frame-07]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
R1C8 fx.unlock [one-shot/frame-08]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 8-column by 1-row game sprite sheet with 8 equal cells and 8 occupied cells; unused cells fully transparent. Cell size 256x256px, sheet 2048x256px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 fx.unlock [one-shot/frame-01]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C2 fx.unlock [one-shot/frame-02]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C3 fx.unlock [one-shot/frame-03]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C4 fx.unlock [one-shot/frame-04]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C5 fx.unlock [one-shot/frame-05]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C6 fx.unlock [one-shot/frame-06]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C7 fx.unlock [one-shot/frame-07]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起 | R1C8 fx.unlock [one-shot/frame-08]：8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制；本格是连续动画中的一个独立时间帧，只画该帧动作，不把多帧叠在一起. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `fx.unlock` | one-shot/frame-01 |
| 1 | 2 | `fx.unlock` | one-shot/frame-02 |
| 1 | 3 | `fx.unlock` | one-shot/frame-03 |
| 1 | 4 | `fx.unlock` | one-shot/frame-04 |
| 1 | 5 | `fx.unlock` | one-shot/frame-05 |
| 1 | 6 | `fx.unlock` | one-shot/frame-06 |
| 1 | 7 | `fx.unlock` | one-shot/frame-07 |
| 1 | 8 | `fx.unlock` | one-shot/frame-08 |

## Sheet 41: sheet_41_result-components

规格：**1 行 × 1 列**；单格 810×228px；整图 810×228px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格810×228px，整图810×228px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。通关结算展示组件，突出成品和成就感，预留标题、用时与按钮区域，不画具体数值和文字。九宫格边距按资产分别保存，均以各自单格源尺寸为基准，不按整张图集计算：result.stage left=36, right=36, top=28, bottom=28 px。 本图资产顺序严格如下：
R1C1 result.stage [default]：边缘简洁，能托住糖葫芦和纸托盘；不要在展示区预置“通关”等文字
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 810x228px, sheet 810x228px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 result.stage [default]：边缘简洁，能托住糖葫芦和纸托盘；不要在展示区预置“通关”等文字. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `result.stage` | default |

## Sheet 42: sheet_42_result-components

规格：**1 行 × 1 列**；单格 720×300px；整图 720×300px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格720×300px，整图720×300px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。通关结算展示组件，突出成品和成就感，预留标题、用时与按钮区域，不画具体数值和文字。 本图资产顺序严格如下：
R1C1 result.paper_tray [default]：透视与糖葫芦一致，纸面无品牌、无现实店铺名；可带轻微褶皱和柔和投影
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 720x300px, sheet 720x300px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 result.paper_tray [default]：透视与糖葫芦一致，纸面无品牌、无现实店铺名；可带轻微褶皱和柔和投影. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `result.paper_tray` | default |

## Sheet 43: sheet_43_result-components

规格：**1 行 × 1 列**；单格 256×256px；整图 256×256px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格256×256px，整图256×256px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。通关结算展示组件，突出成品和成就感，预留标题、用时与按钮区域，不画具体数值和文字。 本图资产顺序严格如下：
R1C1 result.seal [default]：只用原创图形或“完成”等中性短字，不使用现实组织印章、品牌或收益承诺
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 256x256px, sheet 256x256px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 result.seal [default]：只用原创图形或“完成”等中性短字，不使用现实组织印章、品牌或收益承诺. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `result.seal` | default |

## Sheet 44: sheet_44_result-components

规格：**1 行 × 1 列**；单格 900×420px；整图 900×420px；无间距、无外边距。

```text
生成一张1列×1行的游戏素材矩阵图集，共1个等大单元格，实际使用1格，剩余格留完全透明。单格900×420px，整图900×420px，无间距、无外边距、无网格线。所有单元格使用统一视角、统一光源方向、统一描边和材质比例；每格只画下方指定内容，主体完整居中、不得跨格、不得与邻格共享投影。通关结算展示组件，突出成品和成就感，预留标题、用时与按钮区域，不画具体数值和文字。 本图资产顺序严格如下：
R1C1 result.skewer_stand [default]：仅在需要“本次摊位全部成果”全景时制作
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。整张图集使用透明背景，格子之间不要画底色块或分割线。 不添加任何编号或文字标签，严格按行列顺序输出，不要自行重新排序、合并相似项或补充额外物品。
```

English supplement:

Create a 1-column by 1-row game sprite sheet with 1 equal cells and 1 occupied cells; unused cells fully transparent. Cell size 900x420px, sheet 900x420px, no padding, gutter, grid lines or labels. Consistent camera, lighting, outline and material scale across every cell; each object stays inside its own cell with no crossing or connected shadows. Follow this exact row-major roster: R1C1 result.skewer_stand [default]：仅在需要“本次摊位全部成果”全景时制作. Original casual mobile game art, crisp silhouette, readable at 20-40 logical pixels, production-ready. Do not reorder, merge or add objects.

| 行 | 列 | assetId | variant / frame |
|---:|---:|---|---|
| 1 | 1 | `result.skewer_stand` | default |

## 三、独立图、运行时图与音频

### skewer.complete.hawthorn

生成方式：`runtime-composite-no-static-prompt`；用途：hawthorn口味糖葫芦的运行时合成展示：空竹签 + 三颗对应单果 + 可选糖光，不生成固定整根成品图；规格：384×640px

该糖葫芦不需要 AI 生成整根静态图。运行时以 skewer.stick 为竹签层，按真实订单 filled 数量叠加对应 fruit.<itemType> 单果层；完成时可叠加糖光与星芒。请不要输出固定三颗、固定排列或带文字的成品图。


### skewer.complete.strawberry

生成方式：`runtime-composite-no-static-prompt`；用途：strawberry口味糖葫芦的运行时合成展示：空竹签 + 三颗对应单果 + 可选糖光，不生成固定整根成品图；规格：384×640px

该糖葫芦不需要 AI 生成整根静态图。运行时以 skewer.stick 为竹签层，按真实订单 filled 数量叠加对应 fruit.<itemType> 单果层；完成时可叠加糖光与星芒。请不要输出固定三颗、固定排列或带文字的成品图。


### skewer.complete.grape

生成方式：`runtime-composite-no-static-prompt`；用途：grape口味糖葫芦的运行时合成展示：空竹签 + 三颗对应单果 + 可选糖光，不生成固定整根成品图；规格：384×640px

该糖葫芦不需要 AI 生成整根静态图。运行时以 skewer.stick 为竹签层，按真实订单 filled 数量叠加对应 fruit.<itemType> 单果层；完成时可叠加糖光与星芒。请不要输出固定三颗、固定排列或带文字的成品图。


### skewer.complete.orange

生成方式：`runtime-composite-no-static-prompt`；用途：orange口味糖葫芦的运行时合成展示：空竹签 + 三颗对应单果 + 可选糖光，不生成固定整根成品图；规格：384×640px

该糖葫芦不需要 AI 生成整根静态图。运行时以 skewer.stick 为竹签层，按真实订单 filled 数量叠加对应 fruit.<itemType> 单果层；完成时可叠加糖光与星芒。请不要输出固定三颗、固定排列或带文字的成品图。


### skewer.complete.apple

生成方式：`runtime-composite-no-static-prompt`；用途：apple口味糖葫芦的运行时合成展示：空竹签 + 三颗对应单果 + 可选糖光，不生成固定整根成品图；规格：384×640px

该糖葫芦不需要 AI 生成整根静态图。运行时以 skewer.stick 为竹签层，按真实订单 filled 数量叠加对应 fruit.<itemType> 单果层；完成时可叠加糖光与星芒。请不要输出固定三颗、固定排列或带文字的成品图。


### skewer.complete.kiwi

生成方式：`runtime-composite-no-static-prompt`；用途：kiwi口味糖葫芦的运行时合成展示：空竹签 + 三颗对应单果 + 可选糖光，不生成固定整根成品图；规格：384×640px

该糖葫芦不需要 AI 生成整根静态图。运行时以 skewer.stick 为竹签层，按真实订单 filled 数量叠加对应 fruit.<itemType> 单果层；完成时可叠加糖光与星芒。请不要输出固定三颗、固定排列或带文字的成品图。


### skewer.complete.banana

生成方式：`runtime-composite-no-static-prompt`；用途：banana口味糖葫芦的运行时合成展示：空竹签 + 三颗对应单果 + 可选糖光，不生成固定整根成品图；规格：384×640px

该糖葫芦不需要 AI 生成整根静态图。运行时以 skewer.stick 为竹签层，按真实订单 filled 数量叠加对应 fruit.<itemType> 单果层；完成时可叠加糖光与星芒。请不要输出固定三颗、固定排列或带文字的成品图。


### skewer.complete.blueberry

生成方式：`runtime-composite-no-static-prompt`；用途：blueberry口味糖葫芦的运行时合成展示：空竹签 + 三颗对应单果 + 可选糖光，不生成固定整根成品图；规格：384×640px

该糖葫芦不需要 AI 生成整根静态图。运行时以 skewer.stick 为竹签层，按真实订单 filled 数量叠加对应 fruit.<itemType> 单果层；完成时可叠加糖光与星芒。请不要输出固定三颗、固定排列或带文字的成品图。


### background.home

生成方式：`standalone`；用途：首页夜市天空与远景摊位背景；规格：1170×2532px

夜市糖葫芦独立视觉资产：首页夜市天空与远景摊位背景。主体设计：深蓝紫夜空、虚化暖色灯火和虚构摊位轮廓；上方保留安全区，中下区域不能与两张模式卡争夺注意力。竖屏手机游戏背景，中央和下方保留低对比操作区，无文字、无显眼角色，不与可点击物品争夺注意力。整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。按用途绘制完整背景。  建议源尺寸 1170×2532px。不要文字、数字、水印、竞品UI或额外物品。


### background.play

生成方式：`standalone`；用途：对局页牌桌之外的暖色夜市环境背景；规格：1170×2532px

夜市糖葫芦独立视觉资产：对局页牌桌之外的暖色夜市环境背景。主体设计：低对比、轻微虚化，避免水果色点与背景混淆；顶部计时和底部按钮区域需保持足够明度对比。竖屏手机游戏背景，中央和下方保留低对比操作区，无文字、无显眼角色，不与可点击物品争夺注意力。整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。按用途绘制完整背景。  建议源尺寸 1170×2532px。不要文字、数字、水印、竞品UI或额外物品。


### result.compare_frame

生成方式：`standalone`；用途：“凌乱果堆 → 成品糖葫芦”通关前后对比卡边框；规格：1080×1440px

夜市糖葫芦独立视觉资产：“凌乱果堆 → 成品糖葫芦”通关前后对比卡边框。主体设计：预留 before/after 两个等大图片窗和运行时文字区；不烘焙具体用时、次数、百分比或收益文案。通关结算展示组件，突出成品和成就感，预留标题、用时与按钮区域，不画具体数值和文字。整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。透明PNG背景，无场景底，无地面投影块。 九宫格边距 64/64/64/64 px。 建议源尺寸 1080×1440px。不要文字、数字、水印、竞品UI或额外物品。


### result.before_snapshot

生成方式：`runtime-capture-no-image-generation`；用途：通关前后对比中的“通关前”果堆图，由开局或中段画面运行时生成；规格：1080×1350px

这是运行时截取本局开局/中段真实画面生成的对比图，不应使用 AI 绘制一张静态果堆冒充玩家对局。提示词仅用于说明后期处理：保留真实牌堆与槽位，统一裁切、圆角、暗角和色彩，不添加虚构数值。


### result.after_snapshot

生成方式：`runtime-composite-no-static-prompt`；用途：通关前后对比中的“通关后”成品/空摊图，由结算成果组合生成；规格：1080×1350px

这是通关后由真实成品、店铺背景、用时和结算信息在运行时合成的分享图，不需要生成固定静态图片。AI 只可生成其中的背景、成品、边框和装饰组件，不要生成伪造的玩家数据。


### brand.title

生成方式：`standalone`；用途：首页“夜市糖葫芦”原创标题字或木牌标题组合；规格：720×240px

夜市糖葫芦独立视觉资产：首页“夜市糖葫芦”原创标题字或木牌标题组合。主体设计：必须自行设计或取得字体/字形授权，不照搬竞品标题。游戏标题图形或招牌底板，不直接生成可读文字，透明底，适合首页顶部。整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。透明PNG背景，无场景底，无地面投影块。  建议源尺寸 720×240px。不要文字、数字、水印、竞品UI或额外物品。


### app.icon

生成方式：`standalone`；用途：抖音小游戏入口/应用图标；规格：1024×1024px

夜市糖葫芦独立视觉资产：抖音小游戏入口/应用图标。主体设计：不要在图标中写大量文字或模仿现实品牌；平台需要根目录 icon.png 或后台上传时，从本条目导出，不要另做不一致的图标。应用图标，单一核心主体，大轮廓、高对比，缩小后仍清楚，不画文字，不使用现实品牌。整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术。色彩：奶油纸黄、木棕、糖壳金红和水果鲜亮色；背景降低饱和与对比，果堆和托盘保持高明度。按用途绘制完整背景。  建议源尺寸 1024×1024px。不要文字、数字、水印、竞品UI或额外物品。


### audio.bgm.night_market

生成方式：`audio-only`；用途：首页与对局共用的轻松夜市背景音乐，可无缝循环；规格：60–90秒

首页与对局共用的轻松夜市背景音乐，可无缝循环。制作可无缝循环的背景音乐，时长60–90秒，情绪轻松温暖，编曲简洁，给点击音效留空间；原创旋律，不采样现实歌曲，不含人声。

English supplement: 首页与对局共用的轻松夜市背景音乐，可无缝循环. Original seamless loop background music for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.button

生成方式：`audio-only`；用途：普通按钮点击；规格：0.15–0.35秒

普通按钮点击。制作短音效，时长0.15–0.35秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 普通按钮点击. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.pick

生成方式：`audio-only`；用途：成功拿起水果；规格：0.15–0.35秒

成功拿起水果。制作短音效，时长0.15–0.35秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 成功拿起水果. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.blocked

生成方式：`audio-only`；用途：点击被压住的水果；规格：0.2–0.4秒

点击被压住的水果。制作短音效，时长0.2–0.4秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 点击被压住的水果. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.tray

生成方式：`audio-only`；用途：水果放入托盘；规格：0.2–0.45秒

水果放入托盘。制作短音效，时长0.2–0.45秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 水果放入托盘. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.thread

生成方式：`audio-only`；用途：水果穿到竹签上；规格：0.2–0.45秒

水果穿到竹签上。制作短音效，时长0.2–0.45秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 水果穿到竹签上. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.complete

生成方式：`audio-only`；用途：一根竹签完成；规格：0.7–1.3秒

一根竹签完成。制作短音效，时长0.7–1.3秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 一根竹签完成. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.win

生成方式：`audio-only`；用途：全部水果完成/通关；规格：1.5–2.8秒

全部水果完成/通关。制作短音效，时长1.5–2.8秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 全部水果完成/通关. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.lose

生成方式：`audio-only`；用途：托盘满导致失败；规格：0.8–1.5秒

托盘满导致失败。制作短音效，时长0.8–1.5秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 托盘满导致失败. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.hint

生成方式：`audio-only`；用途：使用提示并标出目标；规格：0.4–0.8秒

使用提示并标出目标。制作短音效，时长0.4–0.8秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 使用提示并标出目标. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.undo

生成方式：`audio-only`；用途：撤销上一次拿取；规格：0.3–0.6秒

撤销上一次拿取。制作短音效，时长0.3–0.6秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 撤销上一次拿取. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.shake

生成方式：`audio-only`；用途：颠锅重排果堆；规格：0.6–1.2秒

颠锅重排果堆。制作短音效，时长0.6–1.2秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 颠锅重排果堆. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.revive

生成方式：`audio-only`；用途：广告看完后退回三件水果；规格：0.8–1.4秒

广告看完后退回三件水果。制作短音效，时长0.8–1.4秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 广告看完后退回三件水果. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.syrup

生成方式：`audio-only`；用途：可选糖浆扫光演出音效；规格：0.8–1.5秒

可选糖浆扫光演出音效。制作短音效，时长0.8–1.5秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 可选糖浆扫光演出音效. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

### audio.sfx.unlock

生成方式：`audio-only`；用途：练习完成、挑战入口解锁的可选音效；规格：0.8–1.4秒

练习完成、挑战入口解锁的可选音效。制作短音效，时长0.8–1.4秒，起音清楚、收尾干净、不刺耳、不盖过其他声音；不含人声、音乐旋律碎片或现实采样。

English supplement: 练习完成、挑战入口解锁的可选音效. Original short game sound effect for a cozy casual mobile game, clean production, no vocals, no recognizable real-world song sample.

## 四、资产 → 图集坐标索引

| assetId | 方式 | sheet / 文件 | 单元格 |
|---|---|---|---|
| `fruit.hawthorn` | atlas | `sheet_01_items` | default=R1C1 |
| `fruit.strawberry` | atlas | `sheet_01_items` | default=R1C2 |
| `fruit.grape` | atlas | `sheet_01_items` | default=R1C3 |
| `fruit.orange` | atlas | `sheet_01_items` | default=R1C4 |
| `fruit.apple` | atlas | `sheet_01_items` | default=R2C1 |
| `fruit.kiwi` | atlas | `sheet_01_items` | default=R2C2 |
| `fruit.banana` | atlas | `sheet_01_items` | default=R2C3 |
| `fruit.blueberry` | atlas | `sheet_01_items` | default=R2C4 |
| `skewer.stick` | atlas | `sheet_02_misc-skewer` | default=R1C1 |
| `skewer.complete.hawthorn` | runtime-composite-no-static-prompt | `skewer_complete_hawthorn.png` | — |
| `skewer.complete.strawberry` | runtime-composite-no-static-prompt | `skewer_complete_strawberry.png` | — |
| `skewer.complete.grape` | runtime-composite-no-static-prompt | `skewer_complete_grape.png` | — |
| `skewer.complete.orange` | runtime-composite-no-static-prompt | `skewer_complete_orange.png` | — |
| `skewer.complete.apple` | runtime-composite-no-static-prompt | `skewer_complete_apple.png` | — |
| `skewer.complete.kiwi` | runtime-composite-no-static-prompt | `skewer_complete_kiwi.png` | — |
| `skewer.complete.banana` | runtime-composite-no-static-prompt | `skewer_complete_banana.png` | — |
| `skewer.complete.blueberry` | runtime-composite-no-static-prompt | `skewer_complete_blueberry.png` | — |
| `order.panel` | atlas | `sheet_03_order-panel` | default=R1C1 |
| `order.card.current` | atlas | `sheet_04_order-cards` | normal=R1C1<br>empty=R1C2 |
| `order.card.pending` | atlas | `sheet_05_order-cards` | default=R1C1 |
| `order.progress_dot` | atlas | `sheet_06_progress-dots` | empty=R1C1<br>filled=R1C2 |
| `tray.panel` | atlas | `sheet_07_tray-slots` | default=R1C1 |
| `tray.slot` | atlas | `sheet_08_tray-slots` | empty=R1C1<br>filled=R1C2<br>danger=R1C3 |
| `board.frame` | atlas | `sheet_09_board` | default=R1C1 |
| `board.surface` | atlas | `sheet_09_board` | default=R2C1 |
| `board.texture` | atlas | `sheet_10_board` | default=R1C1 |
| `card.fruit_face` | atlas | `sheet_11_cards` | default=R1C1<br>exposed=R1C2 |
| `card.back` | atlas | `sheet_11_cards` | default=R2C1 |
| `card.shadow` | atlas | `sheet_12_cards` | default=R1C1 |
| `board.reserve_pad` | atlas | `sheet_13_board` | default=R1C1 |
| `background.home` | standalone | `bg_home_night.jpg` | — |
| `background.play` | standalone | `bg_play_warm.jpg` | — |
| `stall.bulb` | atlas | `sheet_14_scene-small` | warm=R1C1<br>coral=R1C2 |
| `stall.awning` | atlas | `sheet_15_scene-wide` | default=R1C1 |
| `stall.signboard` | atlas | `sheet_16_scene-props` | default=R1C1 |
| `stall.bamboo_tube` | atlas | `sheet_17_scene-props` | default=R1C1 |
| `stall.paper_bag` | atlas | `sheet_17_scene-props` | default=R1C2 |
| `stall.syrup_pot` | atlas | `sheet_18_scene-props` | default=R1C1 |
| `night.skyline` | atlas | `sheet_19_scene-wide` | default=R1C1 |
| `night.lantern` | atlas | `sheet_20_scene-small` | red=R1C1<br>gold=R1C2 |
| `ui.panel.modal` | atlas | `sheet_21_panel-modals` | default=R1C1 |
| `ui.panel.home_card` | atlas | `sheet_22_panel-home-cards` | practice=R1C1<br>challenge=R1C2<br>locked=R1C3 |
| `ui.panel.howto` | atlas | `sheet_23_panel-howto` | default=R1C1 |
| `ui.panel.tool` | atlas | `sheet_24_panel-tool` | normal=R1C1<br>disabled=R1C2 |
| `ui.button.primary` | atlas | `sheet_25_button-primary` | normal=R1C1<br>pressed=R1C2<br>disabled=R1C3 |
| `ui.button.green` | atlas | `sheet_25_button-primary` | normal=R2C1<br>pressed=R2C2<br>disabled=R2C3 |
| `ui.button.secondary` | atlas | `sheet_26_button-secondary` | normal=R1C1<br>pressed=R1C2<br>disabled=R1C3 |
| `ui.button.home` | atlas | `sheet_27_button-home` | normal=R1C1<br>pressed=R1C2 |
| `ui.progress.track` | atlas | `sheet_28_progress-bars` | default=R1C1 |
| `ui.progress.fill` | atlas | `sheet_28_progress-bars` | default=R1C2 |
| `ui.toast` | atlas | `sheet_29_toast-badges` | default=R1C1 |
| `ui.badge.gold` | atlas | `sheet_30_toast-badges` | default=R1C1 |
| `ui.icon.lock` | atlas | `sheet_31_small-icons` | default=R1C1 |
| `ui.icon.home` | atlas | `sheet_31_small-icons` | default=R1C2 |
| `ui.icon.ad` | atlas | `sheet_32_small-icons` | default=R1C1 |
| `ui.guide.hand` | atlas | `sheet_33_misc-ui` | tap-loop/frame-01=R1C1<br>tap-loop/frame-02=R1C2<br>tap-loop/frame-03=R1C3<br>tap-loop/frame-04=R1C4<br>tap-loop/frame-05=R2C1<br>tap-loop/frame-06=R2C2<br>tap-loop/frame-07=R2C3<br>tap-loop/frame-08=R2C4 |
| `ui.icon.sound` | atlas | `sheet_31_small-icons` | on=R1C3<br>off=R1C4 |
| `ui.icon.music` | atlas | `sheet_31_small-icons` | on=R2C1<br>off=R2C2 |
| `tool.hint` | atlas | `sheet_34_tool-icons` | normal=R1C1<br>pressed=R1C2<br>disabled=R1C3 |
| `tool.undo` | atlas | `sheet_34_tool-icons` | normal=R1C4<br>pressed=R2C1<br>disabled=R2C2 |
| `tool.shake` | atlas | `sheet_34_tool-icons` | normal=R2C3<br>pressed=R2C4<br>disabled=R3C1 |
| `tool.restart` | atlas | `sheet_34_tool-icons` | normal=R3C2<br>pressed=R3C3<br>disabled=R3C4 |
| `fx.hint_ring` | atlas | `sheet_35_fx-hint-ring` | loop/frame-01=R1C1<br>loop/frame-02=R1C2<br>loop/frame-03=R1C3<br>loop/frame-04=R1C4<br>loop/frame-05=R1C5<br>loop/frame-06=R1C6 |
| `fx.skewer_burst` | atlas | `sheet_36_fx-skewer-burst` | one-shot/frame-01=R1C1<br>one-shot/frame-02=R1C2<br>one-shot/frame-03=R1C3<br>one-shot/frame-04=R1C4<br>one-shot/frame-05=R1C5<br>one-shot/frame-06=R1C6<br>one-shot/frame-07=R1C7<br>one-shot/frame-08=R1C8<br>one-shot/frame-09=R2C1<br>one-shot/frame-10=R2C2<br>one-shot/frame-11=R2C3<br>one-shot/frame-12=R2C4 |
| `fx.confetti` | atlas | `sheet_37_particles` | rect=R1C1<br>circle=R1C2<br>star=R1C3<br>sugar=R1C4<br>ribbon=R2C1<br>spark=R2C2 |
| `fx.tap_ripple` | atlas | `sheet_38_fx-tap-ripple` | one-shot/frame-01=R1C1<br>one-shot/frame-02=R1C2<br>one-shot/frame-03=R1C3<br>one-shot/frame-04=R1C4<br>one-shot/frame-05=R1C5<br>one-shot/frame-06=R1C6 |
| `fx.syrup_sweep` | atlas | `sheet_39_fx-syrup-sweep` | one-shot/frame-01=R1C1<br>one-shot/frame-02=R1C2<br>one-shot/frame-03=R1C3<br>one-shot/frame-04=R1C4<br>one-shot/frame-05=R2C1<br>one-shot/frame-06=R2C2<br>one-shot/frame-07=R2C3<br>one-shot/frame-08=R2C4<br>one-shot/frame-09=R3C1<br>one-shot/frame-10=R3C2 |
| `fx.unlock` | atlas | `sheet_40_fx-unlock` | one-shot/frame-01=R1C1<br>one-shot/frame-02=R1C2<br>one-shot/frame-03=R1C3<br>one-shot/frame-04=R1C4<br>one-shot/frame-05=R1C5<br>one-shot/frame-06=R1C6<br>one-shot/frame-07=R1C7<br>one-shot/frame-08=R1C8 |
| `result.stage` | atlas | `sheet_41_result-components` | default=R1C1 |
| `result.paper_tray` | atlas | `sheet_42_result-components` | default=R1C1 |
| `result.compare_frame` | standalone | `result_compare_frame.png` | — |
| `result.before_snapshot` | runtime-capture-no-image-generation | `before_{mode}_{timestamp}.png` | — |
| `result.after_snapshot` | runtime-composite-no-static-prompt | `after_{mode}_{timestamp}.png` | — |
| `result.seal` | atlas | `sheet_43_result-components` | default=R1C1 |
| `result.skewer_stand` | atlas | `sheet_44_result-components` | default=R1C1 |
| `brand.title` | standalone | `game_title.png` | — |
| `app.icon` | standalone | `app_icon.png` | — |
| `audio.bgm.night_market` | audio-only | `bgm_night_market.mp3` | — |
| `audio.sfx.button` | audio-only | `sfx_button.mp3` | — |
| `audio.sfx.pick` | audio-only | `sfx_pick.mp3` | — |
| `audio.sfx.blocked` | audio-only | `sfx_blocked.mp3` | — |
| `audio.sfx.tray` | audio-only | `sfx_tray.mp3` | — |
| `audio.sfx.thread` | audio-only | `sfx_thread.mp3` | — |
| `audio.sfx.complete` | audio-only | `sfx_complete.mp3` | — |
| `audio.sfx.win` | audio-only | `sfx_win.mp3` | — |
| `audio.sfx.lose` | audio-only | `sfx_lose.mp3` | — |
| `audio.sfx.hint` | audio-only | `sfx_hint.mp3` | — |
| `audio.sfx.undo` | audio-only | `sfx_undo.mp3` | — |
| `audio.sfx.shake` | audio-only | `sfx_shake.mp3` | — |
| `audio.sfx.revive` | audio-only | `sfx_revive.mp3` | — |
| `audio.sfx.syrup` | audio-only | `sfx_syrup_sweep.mp3` | — |
| `audio.sfx.unlock` | audio-only | `sfx_unlock.mp3` | — |

---

## 附录：2026-12-17 待即梦替换任务

> 本批是 2026-12-17 的新增/调整，不改动上方原始 92 项计划。当前运行时图片均为临时占位；你用即梦生成后，按每个任务的“文件映射”同名覆盖即可，**不需要改代码或资源路径**。
> 生成后仍需去背、裁切、缩放；保留程序绘制回退。菠萝是四分之一块，不是完整圆环。

### 水果：绿葡萄 / 整只苹果 / 四分之一菠萝

taskId：`fruit-refresh-20261217`

出图规格：3列×1行，正方形格，建议1536×512

**可直接复制到即梦的中文提示词：**

```text
生成一张3列×1行的游戏素材矩阵图集，共3个等大正方形单元格，实际使用3格，不留空格。每格建议512×512px，整图建议1536×512px，无间距、无外边距、无网格线。统一略俯视三分之二视角、统一光源方向和材质比例；每格只画一个完整主体，居中，主体约占单格72%，四周预留旋转空间。背景纯白，不画桌面、盘子、竹签、糖壳、文字、水印或装饰。先保证缩到20–40逻辑像素时仍能靠轮廓辨认，再添加少量材质细节。
R1C1 fruit.grape：单颗完整绿葡萄，只能一颗，椭圆果粒，鲜亮青绿色果皮，少量柔和高光，顶部一个很小的穿签凹点；不是整串葡萄，没有果梗、叶子或其他果粒，绝对不要红色、紫色或深蓝色葡萄。
R1C2 fruit.apple：一整只完整红苹果，圆润大果形，红色果皮，顶部有短棕色果梗和一片小绿叶；必须是完整苹果，不是苹果瓣、切块或半颗，没有切开的果肉剖面、果核、籽、盘子或第二只苹果。
R1C3 fruit.pineapple：一整块四分之一菠萝，呈90度扇形楔块，两条直切边清楚，外侧有一圈薄绿褐色果皮，内部是金黄色果肉和简洁放射纹理；只能是四分之一块，不是完整圆片、不是带中心孔的圆环、不是整颗菠萝，没有菠萝叶、盘子或多块组合。
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术；水果新鲜饱满，角色友善自然，统一光源、统一描边和材质比例。
严格按R1C1、R1C2、R1C3顺序输出，不要重新排序、合并或补充其他水果。
```

**负向提示词：**

```text
不要竞品角色、竞品UI、商标、水印、二维码、现实品牌、现实地名、现实人物；不要烘焙玩法文字、数字、百分比、公式、概率、收益或提现元素；不要复杂背景、过多细碎装饰、低对比轮廓、模糊、噪点、脏污、血腥、恐怖、宗教符号；不要多余肢体、错误透视、主体跨格、邻格投影粘连、网格线、编号、边框、切割线。
```

**文件映射与替换路径：**

| 格位 | assetId | 覆盖文件 | 最终尺寸 |
|---|---|---|---:|
| R1C1 | `fruit.grape` | `assets/generated/fruits/fruit_grape.png` | 256×256 |
| R1C2 | `fruit.apple` | `assets/generated/fruits/fruit_apple.png` | 256×256 |
| R1C3 | `fruit.pineapple` | `assets/generated/fruits/fruit_pineapple.png` | 256×256 |

**后处理：** 按格切出 → 去掉纯白背景 → 保留完整主体和菠萝直切边 → 等比缩放并居中到256×256透明画布；普通水果可见主体最长边约200px，不要为了放大苹果而超出画布。

### 顾客：小孩、成人、老人与大型犬

taskId：`customer-refresh-20261217`

出图规格：4列×2行，正方形格，建议2048×1024

**可直接复制到即梦的中文提示词：**

```text
生成一张4列×2行的游戏角色头像图集，共8个等大正方形单元格，实际使用8格。每格建议512×512px，整图建议2048×1024px，无间距、无外边距、无网格线、无编号。每格只画一位角色的头部和肩部，正面或略侧面向镜头，脸部位于单元格中央，头部约占单格高度62%，双肩在单元格底部自然裁切；耳朵、头发和狗耳朵都要完整落在圆形头像安全区内，不画圆形边框、底色块、场景、道具、文字或水印。所有角色使用一致的暖色休闲游戏插画风格、光源、头身比例和描边强度，表情友善，轮廓清楚，适合缩成36–40px圆形头像。
本图资产顺序严格如下：
R1C1 customer.boy：6–8岁小男孩，深棕色短发，圆脸，笑容开朗，穿暖米色上衣
R1C2 customer.girl：6–8岁小女孩，深棕色头发扎成双丸子，配小面积粉色蝴蝶结，笑容甜美，穿浅色上衣
R1C3 customer.man：20多岁青年男子，利落黑色短发，神态亲切，穿灰蓝色上衣
R1C4 customer.woman：20多岁青年女子，深棕色中长发，微笑，穿浅粉色上衣
R2C1 customer.grandpa：白发老爷爷，戴细框眼镜，眼角有笑纹，穿深棕色毛衣
R2C2 customer.grandma：银灰色卷发老奶奶，笑容慈祥，穿红色针织围巾或红色上衣
R2C3 customer.golden：一只金毛寻回犬的头部和肩部，金黄色长毛，垂耳，张嘴友好微笑，舌头自然露出
R2C4 customer.malamute：一只阿拉斯加雪橇犬的头部和肩部，灰白毛色，直立三角耳，脸部花纹清楚，神态友善，不要画成哈士奇
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术；水果新鲜饱满，角色友善自然，统一光源、统一描边和材质比例。
严格按先行后列顺序输出，不要自行换序、合并、增加角色或画出全身。
```

**负向提示词：**

```text
不要竞品角色、竞品UI、商标、水印、二维码、现实品牌、现实地名、现实人物；不要烘焙玩法文字、数字、百分比、公式、概率、收益或提现元素；不要复杂背景、过多细碎装饰、低对比轮廓、模糊、噪点、脏污、血腥、恐怖、宗教符号；不要多余肢体、错误透视、主体跨格、邻格投影粘连、网格线、编号、边框、切割线。
```

**文件映射与替换路径：**

| 格位 | assetId | 覆盖文件 | 最终尺寸 |
|---|---|---|---:|
| R1C1 | `customer.boy` | `assets/generated/customers/customer_boy.png` | 160×160 |
| R1C2 | `customer.girl` | `assets/generated/customers/customer_girl.png` | 160×160 |
| R1C3 | `customer.man` | `assets/generated/customers/customer_man.png` | 160×160 |
| R1C4 | `customer.woman` | `assets/generated/customers/customer_woman.png` | 160×160 |
| R2C1 | `customer.grandpa` | `assets/generated/customers/customer_grandpa.png` | 160×160 |
| R2C2 | `customer.grandma` | `assets/generated/customers/customer_grandma.png` | 160×160 |
| R2C3 | `customer.golden` | `assets/generated/customers/customer_golden.png` | 160×160 |
| R2C4 | `customer.malamute` | `assets/generated/customers/customer_malamute.png` | 160×160 |

**后处理：** 按R1C1–R2C4逐格切出 → 去背 → 等比缩放并居中到160×160透明画布；不要裁掉耳朵、头发和狗耳朵。

### 老板：伸手指人催促

taskId：`boss-refresh-20261217`

出图规格：1列×1行，建议1920×1920或同比例正方形

**可直接复制到即梦的中文提示词：**

```text
生成一张1列×1行的游戏老板角色立绘，一位亲切的中年夜市糖葫芦摊老板，黑色短发，方圆脸，表情热情、略带催促但不凶狠，嘴巴张开像在说“做完你的，做你的”。穿米白色衬衫和深红色围裙，袖子挽起；身体略侧向画面左方，一只手向镜头方向伸出并明确指向玩家，手势清楚，五指结构正确，另一只手自然放下。只画上半身，腰部以下可裁切，人物完整居中，伸出的手不能超出画面。背景纯白，不画摊位、订单、糖葫芦、对话气泡、文字、数字、水印或边框。
整体风格：明亮圆润、亲切解压、暖色夜市氛围、轮廓清楚、大色块、柔和立体投影、精致但不细碎的原创休闲游戏美术；水果新鲜饱满，角色友善自然，统一光源、统一描边和材质比例。
人物在小尺寸下仍要能一眼看清红围裙和前伸指人的手臂，不要过度写实，不要夸张愤怒，不要多余手指或第二个人。
```

**负向提示词：**

```text
不要竞品角色、竞品UI、商标、水印、二维码、现实品牌、现实地名、现实人物；不要烘焙玩法文字、数字、百分比、公式、概率、收益或提现元素；不要复杂背景、过多细碎装饰、低对比轮廓、模糊、噪点、脏污、血腥、恐怖、宗教符号；不要多余肢体、错误透视、主体跨格、邻格投影粘连、网格线、编号、边框、切割线。
```

**文件映射与替换路径：**

| 格位 | assetId | 覆盖文件 | 最终尺寸 |
|---|---|---|---:|
| R1C1 | `scene.boss_point` | `assets/generated/scene/boss_point.png` | 360×360 |

**后处理：** 保留头部、红围裙和前伸的手 → 去背 → 等比缩放并居中到360×360透明画布；右下摆放在果锅旁，不需要额外绘制气泡。

