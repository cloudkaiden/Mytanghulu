# 夜市糖葫芦 · 整套游戏素材体系与素材列表

> 快照日期：2026-12-16。本清单只做素材规划与缺口登记，**没有生成图片/音频**。
> **2026-12-16 SKEWER01 修订：水果必须是单个可穿签果实；整根糖葫芦改为竹签＋单果运行时合成。** 下文 5.1、5.2 中旧的“三颗果簇/固定整根成品”描述已被 [art-prompts.json](art-prompts.json) 的 `single-fruit-skewer-v3` 与本文件 5.1.1 覆盖。当前仍未交付正式图片/音频；穿串动画与程序回退图已实现。
>
> 所有 `assetId` 为稳定标识；文件名均相对 `MyTanghulu/`。`recommendedSize` 是建议源文件尺寸，不是现有文件尺寸。

## 一、结论与数量

- 清单共 **92 条**：图片/演出/界面 77 条，音频 15 条。
- **首版必需 P0：66 条**，按状态变体展开预计 **90 个随包文件**。
- 首版可选增强 P1：21 条；后续版本 P2：5 条。
- 全部随包条目按变体展开预计 **117 个文件**；另有 2 条“通关前后对比图”属于运行时生成输出，不计入随包文件。
- 当前实际资源：**0 张图片、0 个音频文件**。项目现在能运行，是因为所有视觉都由 Canvas 几何图形、色块和系统文字临时绘制，不代表已有正式素材。
- 首版最小闭环优先做：8 种水果 → 果牌正面/暗牌背面 → 订单/托盘/牌桌 → 四个工具与主要按钮 → 8 类成品签和结算纸托 → 成串/通关反馈 → 核心音效与 1 首 BGM。

## 二、工程与渲染核对

策划案、数值契约、主题包和已生成工程均已阅读；实际核对了 `src/render.js`、`src/controller.js`、`src/config.js`、`game.js`、主题快照和布局测试。

| 核对项 | 结论 |
|---|---|
| 工程状态 | `MyTanghulu` 已生成，含入口、控制器、渲染、服务、测试与 `vendor/sort-core`。 |
| 水果 | `drawFruit` 用路径绘制 8 种水果；订单和托盘主要显示名称，果堆牌面有小图标。 |
| 订单 | 2 个当前竹签订单 + 2 个后续预览；每单容量 3，当前用彩色卡、名称和圆点表示。 |
| 托盘 | 固定 7 格；当前以水果色底和名称表示，没有独立水果图标或纸托贴图。 |
| 暗牌 | 棕色牌背、内描边和“?”；露出后自动翻开。 |
| 工具 | 提示、撤销、重开始终存在；颠锅仅挑战出现，当前挑战 3 次。 |
| 通关演出 | 有 1 秒成串标签与 Toast；通关弹窗显示通用糖葫芦、用时、拿取次数和完成根数。 |
| 对比图 | 没有通关前截图、通关后成果合成或前后对比卡。 |
| 音频 | 没有音频文件、音频管理器或播放事件。 |
| 资源目录 | 未发现 `assets/` 或任何常见图片/音频/字体文件；本清单中的目录均为规划路径。 |
| 自动化核对 | `node test/test-layout.js`、`node test/test-boot.js` 通过；覆盖 4 种屏幕、28 次绘制检查、16 次坐标/去重点击。**未做抖音模拟器或真机截图验收**。 |

现有源码入口：[render.js](file:///d:/MyGame/MYIAAgame/MyTanghulu/src/render.js)、[controller.js](file:///d:/MyGame/MYIAAgame/MyTanghulu/src/controller.js)、[tanghulu.js](file:///d:/MyGame/MYIAAgame/_shared/themes/tanghulu.js)。

## 三、统一视觉方向

**明亮、圆润、亲切、轮廓清晰、色彩区分强、柔和投影。** 场景是夜晚的虚构夜市，但果堆和托盘区域要保持暖色高明度，让水果轮廓成为第一视觉层级；背景、摊位摆件和装饰不能比订单与水果更抢眼。

1. 八种水果必须同时靠**外轮廓、果叶/果梗、纹理细节和颜色**区分。尤其山楂、苹果、草莓不能只靠相近红色和名称。
2. 小屏上水果可能只有约 20–40 逻辑像素，单枚图标应减少细碎高光和过多籽点；优先保证剪影，再增加糖壳、果皮等质感。
3. 面板使用圆角、纸/木材质和柔和投影；按钮按下要有 2–3 像素下沉或亮度变化，禁用态不能缩小热区。
4. 所有素材必须原创或具备明确授权。只借鉴头部堆叠休闲游戏的可读性、层级和完成反馈原则，不复制具体角色、图标、UI、商标或竞品素材。
5. 面板尽量不烘焙文字。玩家可见文案继续只讲怎么玩、需要什么、提供什么；不出现概率、公式、百分比、复利、收益承诺、现实人名/地名/组织名。
6. 不使用纸币、金币雨、提现、“必中”“稳赚”等元素；庆祝只用糖光、星芒、纸屑和水果色粒子。

### 当前色彩锚点

| 用途 | 色值 |
|---|---|
| 山楂 `hawthorn` | `#C94F4F` |
| 草莓 `strawberry` | `#E46C83` |
| 葡萄 `grape` | `#8267AE` |
| 橘子 `orange` | `#E59A45` |
| 苹果 `apple` | `#D65E45` |
| 猕猴桃 `kiwi` | `#829B52` |
| 香蕉 `banana` | `#D8B84E` |
| 蓝莓 `blueberry` | `#536FA6` |
| 夜色 / 奶油纸 / 牌板 / 木框 / 强调红 / 金 / 绿 | `#2B2030` / `#FFF7E8` / `#E7C38C` / `#75452F` / `#B7463C` / `#F3C45B` / `#5C875F` |

这些颜色来自现有主题和渲染代码，只作为连续性参考；正式素材可以微调，但不能削弱八种水果之间的区分。

## 四、尺寸、命名与交付规则

- 适配基准为竖屏 320×568 到 430×932；现有测试覆盖 320×568、375×667、393×852、430×932。游戏 DPR 上限为 2，下表尺寸是建议**源文件尺寸**，导出时可等比缩小。
- 主要按钮热区高度不低于 40 逻辑像素；图标可以缩小，但不能靠缩小文字或热区来腾位置。图片透明边缘不改变现有点击矩形。
- 九宫格边距单位为源图像素，格式为 `L/R/T/B`。当前代码还没有九宫格图片加载/绘制，后续接入时需要按导出比例同步缩放边距。
- 普通图标和 UI 优先 PNG-32 透明底；全屏背景用 JPG 或后续验证过的 WebP；音频统一建议 MP3，BGM 128 kbps 立体声，短音效 96 kbps 单声道、44.1 kHz。
- 序列帧条目默认交付**一张横向精灵表**，`frames` 是帧数；若改为逐帧 PNG，需保持相同 `assetId` 并在实现时补充帧文件命名。
- `{state}` / `{variant}` 是文件名占位符，与 `variants` 数组对应；例如 `btn_primary_normal.png`、`btn_primary_pressed.png`。
- 音频需确认原创/授权和循环点；接入时遵守小游戏的音频自动播放、前后台切换和静音生命周期。
- 字体：当前使用系统 `sans-serif`，未发现随包字体；若后续改用自定义圆润标题/UI 字体，需确认商业发布和分包分发授权，并另增字体条目。

### 规划目录（本次未创建）

```text
MyTanghulu/assets/
  fruits/  skewers/  orders/  tray/  table/  backgrounds/
  stall/   ui/       tools/   feedback/  result/  brand/
  audio/bgm/  audio/sfx/
```

## 五、素材明细

下表“绑定”同时列出 `itemType` 或 UI/事件节点；状态中的“当前”指灰盒替代方式，不表示文件已经存在。

### 5.1 八种水果（8 条）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `fruit.hawthorn` | `assets/fruits/fruit_hawthorn.png` | 山楂物品图标，覆盖果堆、当前/后续订单和托盘<br>itemType=`hawthorn`<br>`board.item.face.icon`<br>`order.current.icon`<br>`order.pending.icon`<br>`tray.slot.icon` | P0 首版必需 | 256×256 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 用三颗圆果和浅色果点建立轮廓，避免与苹果、草莓只靠红色区分。 主题识别色 #C94F4F，该色仅作参考，不替代独立轮廓。 |
| `fruit.strawberry` | `assets/fruits/fruit_strawberry.png` | 草莓物品图标，覆盖果堆、当前/后续订单和托盘<br>itemType=`strawberry`<br>`board.item.face.icon`<br>`order.current.icon`<br>`order.pending.icon`<br>`tray.slot.icon` | P0 首版必需 | 256×256 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 保留上宽下尖的果形与绿色萼片，籽点少量即可，小屏不要堆太多细节。 主题识别色 #E46C83，该色仅作参考，不替代独立轮廓。 |
| `fruit.grape` | `assets/fruits/fruit_grape.png` | 葡萄物品图标，覆盖果堆、当前/后续订单和托盘<br>itemType=`grape`<br>`board.item.face.icon`<br>`order.current.icon`<br>`order.pending.icon`<br>`tray.slot.icon` | P0 首版必需 | 256×256 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 用紧凑果粒串和短果梗，外轮廓应比蓝莓更大、更有垂坠感。 主题识别色 #8267AE，该色仅作参考，不替代独立轮廓。 |
| `fruit.orange` | `assets/fruits/fruit_orange.png` | 橘子物品图标，覆盖果堆、当前/后续订单和托盘<br>itemType=`orange`<br>`board.item.face.icon`<br>`order.current.icon`<br>`order.pending.icon`<br>`tray.slot.icon` | P0 首版必需 | 256×256 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 用圆润扁球、少量果皮凹点和一片绿叶；可带一瓣切面作为识别辅助。 主题识别色 #E59A45，该色仅作参考，不替代独立轮廓。 |
| `fruit.apple` | `assets/fruits/fruit_apple.png` | 苹果物品图标，覆盖果堆、当前/后续订单和托盘<br>itemType=`apple`<br>`board.item.face.icon`<br>`order.current.icon`<br>`order.pending.icon`<br>`tray.slot.icon` | P0 首版必需 | 256×256 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 用双弧苹果轮廓、果梗和叶子，红色需比山楂更偏暖橙且单果更大。 主题识别色 #D65E45，该色仅作参考，不替代独立轮廓。 |
| `fruit.kiwi` | `assets/fruits/fruit_kiwi.png` | 猕猴桃物品图标，覆盖果堆、当前/后续订单和托盘<br>itemType=`kiwi`<br>`board.item.face.icon`<br>`order.current.icon`<br>`order.pending.icon`<br>`tray.slot.icon` | P0 首版必需 | 256×256 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 建议用横向切面：棕皮、绿果肉、浅色果心和环形黑籽，保证与葡萄区分。 主题识别色 #829B52，该色仅作参考，不替代独立轮廓。 |
| `fruit.banana` | `assets/fruits/fruit_banana.png` | 香蕉物品图标，覆盖果堆、当前/后续订单和托盘<br>itemType=`banana`<br>`board.item.face.icon`<br>`order.current.icon`<br>`order.pending.icon`<br>`tray.slot.icon` | P0 首版必需 | 256×256 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 用一根弯月形香蕉，不做复杂果串；黄色轮廓在深色遮挡下也要清楚。 主题识别色 #D8B84E，该色仅作参考，不替代独立轮廓。 |
| `fruit.blueberry` | `assets/fruits/fruit_blueberry.png` | 蓝莓物品图标，覆盖果堆、当前/后续订单和托盘<br>itemType=`blueberry`<br>`board.item.face.icon`<br>`order.current.icon`<br>`order.pending.icon`<br>`tray.slot.icon` | P0 首版必需 | 256×256 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 用小颗深蓝果粒和顶部星形花萼，尺寸可略小但外轮廓要圆整。 主题识别色 #536FA6，该色仅作参考，不替代独立轮廓。 |

### 5.1.1 单果加工与穿签规范（SKEWER01，覆盖旧水果备注）

| itemType | 唯一画面主体 | 必须去除 / 禁止 | 穿签识别特征 |
|---|---|---|---|
| `hawthorn` | 一颗山楂 | 去果梗、花萼；禁止三颗果簇、切面 | 红色圆球、浅色果点、小穿签凹点 |
| `strawberry` | 一颗草莓 | 去绿色萼片和长梗；禁止多颗、半颗 | 上宽下尖、少量大籽 |
| `grape` | 一颗完整葡萄 | 保留可食用果皮；禁止整串、果梗、叶子和多果粒 | 紫红椭球、水润果皮、小凹点 |
| `orange` | 一瓣橘子果肉 | 去不可食用的外皮、橘络、绿叶；禁止完整橘子和第二瓣 | 月牙形、简洁分瓣纹 |
| `apple` | 一块苹果厚瓣 | 去核、籽，保留洗净红皮；禁止完整苹果和多块组合 | 暖白果肉、少量红皮边缘 |
| `kiwi` | 一块去皮猕猴桃厚块/厚圆片 | 去棕皮；禁止带皮整果和多块堆叠 | 绿果肉、浅果心、少量黑籽 |
| `banana` | 一段香蕉果肉 | 去皮；禁止香蕉皮、整根带皮香蕉和两根组合 | 奶黄短粗圆柱、轻棱面 |
| `blueberry` | 一颗蓝莓 | 去蒂和星形花萼残留；禁止果簇、叶子和剖面 | 深蓝圆球、果粉、小凹点 |

**图层关系：** 锅内、飞行和托盘使用上表的单果；`skewer.stick` 是唯一空竹签层；当前订单按 `filled=0..3` 逐颗叠加对应单果。糖光与 `fx.skewer_burst` 只在穿入/完成时叠加，不属于锅内单果基础图。

**程序状态机：** `lift(75ms) → flight(190ms) → thread(105ms) → seated(90ms)`。真实规则在点击时立即由共享内核结算，动画只读取 `core.lastDrain` 展示实际消耗；不改变槽位、订单、胜负或撤销。完整订单导致队列补位时，仍飞向点击前记录的原签位；撤销、复活、重开和离开牌局会清理动画。

### 5.2 竹签与糖葫芦成品（9 条，其中 8 条改为运行时合成）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `skewer.stick` | `assets/skewers/skewer_stick.png` | 空竹签/订单进度签，也作为八种成品糖葫芦的合成基底<br>`order.current.stick`<br>`order.progress.stick`<br>`order.complete.icon` | P0 首版必需 | 128×512 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 竹签用暖竹色，不要做成金属签；若采用横向订单构图，可由程序旋转 90°。 |
| `skewer.complete.hawthorn` | `assets/skewers/skewer_complete_hawthorn.png` | 山楂口味的三颗成品糖葫芦，用于成串反馈、通关结算和成果图<br>itemType=`hawthorn`<br>`order.complete.icon`<br>`result.stage.skewer`<br>`result.after.skewer` | P0 首版必需 | 384×640 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 三颗同类水果，裹透明糖壳；八种可用同一糖壳/竹签层加对应水果层合成。当前代码只画山楂，其他口味尚无独立成品图。 |
| `skewer.complete.strawberry` | `assets/skewers/skewer_complete_strawberry.png` | 草莓口味的三颗成品糖葫芦，用于成串反馈、通关结算和成果图<br>itemType=`strawberry`<br>`order.complete.icon`<br>`result.stage.skewer`<br>`result.after.skewer` | P0 首版必需 | 384×640 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 三颗同类水果，裹透明糖壳；八种可用同一糖壳/竹签层加对应水果层合成。当前代码只画山楂，其他口味尚无独立成品图。 |
| `skewer.complete.grape` | `assets/skewers/skewer_complete_grape.png` | 葡萄口味的三颗成品糖葫芦，用于成串反馈、通关结算和成果图<br>itemType=`grape`<br>`order.complete.icon`<br>`result.stage.skewer`<br>`result.after.skewer` | P0 首版必需 | 384×640 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 三颗同类水果，裹透明糖壳；八种可用同一糖壳/竹签层加对应水果层合成。当前代码只画山楂，其他口味尚无独立成品图。 |
| `skewer.complete.orange` | `assets/skewers/skewer_complete_orange.png` | 橘子口味的三颗成品糖葫芦，用于成串反馈、通关结算和成果图<br>itemType=`orange`<br>`order.complete.icon`<br>`result.stage.skewer`<br>`result.after.skewer` | P0 首版必需 | 384×640 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 三颗同类水果，裹透明糖壳；八种可用同一糖壳/竹签层加对应水果层合成。当前代码只画山楂，其他口味尚无独立成品图。 |
| `skewer.complete.apple` | `assets/skewers/skewer_complete_apple.png` | 苹果口味的三颗成品糖葫芦，用于成串反馈、通关结算和成果图<br>itemType=`apple`<br>`order.complete.icon`<br>`result.stage.skewer`<br>`result.after.skewer` | P0 首版必需 | 384×640 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 三颗同类水果，裹透明糖壳；八种可用同一糖壳/竹签层加对应水果层合成。当前代码只画山楂，其他口味尚无独立成品图。 |
| `skewer.complete.kiwi` | `assets/skewers/skewer_complete_kiwi.png` | 猕猴桃口味的三颗成品糖葫芦，用于成串反馈、通关结算和成果图<br>itemType=`kiwi`<br>`order.complete.icon`<br>`result.stage.skewer`<br>`result.after.skewer` | P0 首版必需 | 384×640 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 三颗同类水果，裹透明糖壳；八种可用同一糖壳/竹签层加对应水果层合成。当前代码只画山楂，其他口味尚无独立成品图。 |
| `skewer.complete.banana` | `assets/skewers/skewer_complete_banana.png` | 香蕉口味的三颗成品糖葫芦，用于成串反馈、通关结算和成果图<br>itemType=`banana`<br>`order.complete.icon`<br>`result.stage.skewer`<br>`result.after.skewer` | P0 首版必需 | 384×640 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 三颗同类水果，裹透明糖壳；八种可用同一糖壳/竹签层加对应水果层合成。当前代码只画山楂，其他口味尚无独立成品图。 |
| `skewer.complete.blueberry` | `assets/skewers/skewer_complete_blueberry.png` | 蓝莓口味的三颗成品糖葫芦，用于成串反馈、通关结算和成果图<br>itemType=`blueberry`<br>`order.complete.icon`<br>`result.stage.skewer`<br>`result.after.skewer` | P0 首版必需 | 384×640 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 三颗同类水果，裹透明糖壳；八种可用同一糖壳/竹签层加对应水果层合成。当前代码只画山楂，其他口味尚无独立成品图。 |

### 5.3 竹签/订单栏（4 条）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `order.panel` | `assets/orders/order_panel.png` | 当前竹签与后续竹签区域的纸质底板<br>`order.panel` | P0 首版必需 | 900×280 | 透明；不平铺；九宫格：是 L48/R48/T40/B40 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 暖色牛皮纸/米白纸面，边缘有柔和阴影；中间预留两个当前订单和两个后续订单位置。 |
| `order.card.current` | `assets/orders/order_card_current_{state}.png` | 当前两根竹签的订单卡底<br>`order.current.card` | P0 首版必需 | 360×240 | 透明；不平铺；九宫格：是 L32/R32/T32/B32 | 1 帧；normal / empty | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 建议用中性纸底，由水果图标和类型色条区分订单，避免为八种水果各做一版背景；empty 用于“待补充”。 |
| `order.card.pending` | `assets/orders/order_card_pending.png` | 后续两根竹签的窄小排队卡底<br>`order.pending.card` | P0 首版必需 | 180×240 | 透明；不平铺；九宫格：是 L24/R24/T24/B24 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 只放水果图标/名称和排队标记，不增加复杂纹理；空队列可由程序绘制“空”。 |
| `order.progress_dot` | `assets/orders/order_dot_{state}.png` | 每根竹签 3 个收集进度点的空/满状态<br>`order.progress.dot` | P0 首版必需 | 64×64 | 透明；不平铺；九宫格：否 | 1 帧；empty / filled | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | filled 建议用近白mask并允许程序按水果类型着色；空态保留足够对比，不能与背景糊在一起。 |

### 5.4 托盘（2 条）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `tray.panel` | `assets/tray/tray_panel.png` | 底部七格托盘的整体底板<br>`tray.panel` | P0 首版必需 | 1000×220 | 透明；不平铺；九宫格：是 L40/R40/T36/B36 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 可解释为牛皮纸托盘或木托盘；保持七个格位的视觉节奏，标题区不压格位。 |
| `tray.slot` | `assets/tray/tray_slot_{state}.png` | 托盘单个槽位的空格、占用和将满警示状态<br>`tray.slot.background` | P0 首版必需 | 144×144 | 透明；不平铺；九宫格：是 L20/R20/T20/B20 | 1 帧；empty / filled / danger | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | danger 只做温和红橙描边，不使用闪烁高频警示；占用状态以水果图标为主，槽底不应抢视觉。 |

### 5.5 牌桌、果牌与暗牌背面（7 条）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `board.frame` | `assets/table/board_frame.png` | 中央果堆的木制摊位边框<br>`board.frame` | P0 首版必需 | 1000×800 | 透明；不平铺；九宫格：是 L56/R56/T48/B48 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 圆角与现有布局一致，边框不要过厚；遮挡判断仍使用程序矩形，图片透明边缘不能改变热区。 |
| `board.surface` | `assets/table/board_surface.png` | 果堆所在的牌桌/摊位台面<br>`board.surface` | P0 首版必需 | 1000×800 | 透明；不平铺；九宫格：是 L40/R40/T40/B40 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 浅木或竹席纹理，整体明度高于水果但低于白色订单卡；避免强对比条纹干扰遮挡辨认。 |
| `board.texture` | `assets/table/board_texture_seamless.png` | 牌桌中心可平铺的细腻木纹/竹席纹<br>`board.surface.texture` | P1 首版可选增强 | 512×512 | 不透明；四方连续；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 仅在需要更细材质时制作；平铺后不能出现明显重复节点，建议低对比、低饱和度。 |
| `card.fruit_face` | `assets/table/fruit_card_face_{state}.png` | 已翻开水果牌的纸卡底和最上层描边<br>`board.item.face.background` | P0 首版必需 | 360×240 | 透明；不平铺；九宫格：是 L28/R28/T28/B28 | 1 帧；default / exposed | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 米白纸底、左侧类型色条可继续由程序着色；exposed 只比 default 多一圈浅亮边，不能遮挡水果。 |
| `card.back` | `assets/table/fruit_card_back.png` | 未翻开水果的暗牌背面，采用竹签筒/牛皮纸袋压纹主题<br>`board.item.back` | P0 首版必需 | 360×240 | 透明；不平铺；九宫格：是 L28/R28/T28/B28 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 背面不显示水果种类；中央“?”优先由运行时文字绘制，底图只保留筒/袋纹样，避免图像文字影响适配。 |
| `card.shadow` | `assets/table/card_soft_shadow.png` | 卡牌与水果的柔和投影，强化层叠关系<br>`board.item.shadow`<br>`tray.item.shadow` | P1 首版可选增强 | 256×256 | 透明；不平铺；九宫格：是 L40/R40/T40/B40 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 若继续使用运行时阴影，本项可不交付；不要使用硬黑边或大范围模糊。 |
| `board.reserve_pad` | `assets/table/reserve_pad.png` | 挑战模式左右备用牌区的衬垫<br>`board.reserve` | P1 首版可选增强 | 240×320 | 透明；不平铺；九宫格：是 L24/R24/T24/B24 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 后续若要明确“备用区不与主牌堆遮挡”再接入；不改变现有布局和规则。 |

### 5.6 全屏背景（2 条）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `background.home` | `assets/backgrounds/bg_home_night.jpg` | 首页夜市天空与远景摊位背景<br>`home.background` | P0 首版必需 | 1170×2532 | 不透明；不平铺；九宫格：否 | 1 帧；default | JPG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 深蓝紫夜空、虚化暖色灯火和虚构摊位轮廓；上方保留安全区，中下区域不能与两张模式卡争夺注意力。不得出现真实地名、品牌或可读招牌。 |
| `background.play` | `assets/backgrounds/bg_play_warm.jpg` | 对局页牌桌之外的暖色夜市环境背景<br>`game.background` | P0 首版必需 | 1170×2532 | 不透明；不平铺；九宫格：否 | 1 帧；default | JPG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 低对比、轻微虚化，避免水果色点与背景混淆；顶部计时和底部按钮区域需保持足够明度对比。 |

### 5.7 摊位与夜市元素（8 条）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `stall.bulb` | `assets/stall/stall_bulb_{variant}.png` | 首页暖色灯串灯泡，替代程序圆点<br>`home.lights` | P0 首版必需 | 128×128 | 透明；不平铺；九宫格：否 | 1 帧；warm / coral | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 两种暖色即可，不做高频闪烁；如需呼吸效果，用程序控制透明度。 |
| `stall.awning` | `assets/stall/stall_awning.png` | 首页或结算页的摊位遮阳篷装饰<br>`home.awning`<br>`result.stage.awning` | P1 首版可选增强 | 1080×360 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 原创条纹或布边，不使用任何现实连锁小吃店的招牌配色组合与标识；若背景已包含遮阳篷则不要重复叠加。 |
| `stall.signboard` | `assets/stall/stall_signboard.png` | 承载游戏标题或模式名的空白木招牌<br>`home.title.plate` | P1 首版可选增强 | 720×240 | 透明；不平铺；九宫格：是 L48/R48/T36/B36 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：仅程序文字/纯色块 | 招牌本身不含现实地名、人名或品牌；标题文字仍由运行时绘制，便于调整。 |
| `stall.bamboo_tube` | `assets/stall/prop_bamboo_tube.png` | 竹签筒摆件，也可作为暗牌背面的纹样来源<br>`home.prop.bamboo_tube`<br>`board.item.back.motif` | P1 首版可选增强 | 256×384 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 造型圆润、开口清楚；不要让密集竹签变成难以缩小辨认的细线。 |
| `stall.paper_bag` | `assets/stall/prop_paper_bag.png` | 牛皮纸包装袋摆件/暗牌背面主题<br>`home.prop.paper_bag`<br>`board.item.back.motif` | P1 首版可选增强 | 256×384 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 袋面保持空白或只有原创几何压纹，不写收益、品牌和现实店铺信息。 |
| `stall.syrup_pot` | `assets/stall/prop_syrup_pot.png` | 糖锅与糖浆演出道具，仅用于完成反馈，不对应熬糖玩法<br>`result.syrup.pot` | P1 首版可选增强 | 512×512 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 首版没有熬糖操作，不得把该道具做成可点击的新玩法入口。 |
| `night.skyline` | `assets/stall/night_market_skyline.png` | 可横向延展的虚构夜市远景摊位剪影<br>`home.background.skyline` | P2 后续版本 | 1170×500 | 透明；横向连续；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 只出现虚构摊位轮廓、灯笼和棚子，不出现可读文字、现实地标或品牌。 |
| `night.lantern` | `assets/stall/night_lantern_{variant}.png` | 夜市灯笼挂件，增加场景层次<br>`home.lantern`<br>`result.background.lantern` | P2 后续版本 | 160×240 | 透明；不平铺；九宫格：否 | 1 帧；red / gold | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 灯面不写现实地名或宗教/运势文字；不使用真实组织标志。 |

### 5.8 按钮、面板与通用图标（18 条）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `ui.panel.modal` | `assets/ui/panel_modal.png` | 失败复活、通关结算和模拟广告弹窗底板<br>`modal.lost.panel`<br>`modal.win.panel`<br>`modal.ad.panel` | P0 首版必需 | 720×640 | 透明；不平铺；九宫格：是 L56/R56/T56/B56 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 米白/奶油色纸面，圆角 20–22 逻辑像素；顶部可留标题装饰区，底部按钮区需平整。 |
| `ui.panel.home_card` | `assets/ui/home_mode_card_{state}.png` | 首页练习、挑战和锁定状态的模式卡片<br>`home.modeCard.background` | P0 首版必需 | 720×480 | 透明；不平铺；九宫格：是 L48/R48/T40/B40 | 1 帧；practice / challenge / locked | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 练习和挑战用不同强调色，锁定态降低饱和但仍清楚；左侧色条和右侧图标位置由程序保留。 |
| `ui.panel.howto` | `assets/ui/home_howto_panel.png` | 首页底部玩法说明底板<br>`home.howto.panel` | P0 首版必需 | 900×220 | 透明；不平铺；九宫格：是 L36/R36/T28/B28 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 深色半透明质感可继续由程序实现；若出图，只需低对比底板，不把说明文字烘焙进图片。 |
| `ui.panel.tool` | `assets/ui/tool_button_{state}.png` | 提示、撤销、颠锅、重开四个工具的共同按钮底<br>`tools.background` | P0 首版必需 | 300×180 | 透明；不平铺；九宫格：是 L28/R28/T28/B28 | 1 帧；normal / disabled | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 图标、名称和次数文字分层绘制；disabled 只降低对比，不改变按钮尺寸和位置。 |
| `ui.button.primary` | `assets/ui/btn_primary_{state}.png` | 开始练习、进入挑战、再玩一次等主要红色按钮<br>`home.startPractice`<br>`home.startChallenge`<br>`modal.win.primary` | P0 首版必需 | 360×144 | 透明；不平铺；九宫格：是 L48/R48/T40/B40 | 1 帧；normal / pressed / disabled | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | normal 带柔和底部厚度，pressed 下沉 2–3 像素；文字由运行时绘制，主要按钮高度不得低于 40。 |
| `ui.button.green` | `assets/ui/btn_green_{state}.png` | 看广告复活的绿色确认按钮<br>`modal.lost.revive` | P0 首版必需 | 360×144 | 透明；不平铺；九宫格：是 L48/R48/T40/B40 | 1 帧；normal / pressed / disabled | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 绿色只用于积极确认，不与水果猕猴桃色混淆；广告标识保持通用，不使用任何真实广告平台商标。 |
| `ui.button.secondary` | `assets/ui/btn_secondary_{state}.png` | 重新开始、返回首页等次级按钮<br>`modal.lost.restart`<br>`modal.lost.home`<br>`modal.win.restart`<br>`modal.win.home` | P0 首版必需 | 320×132 | 透明；不平铺；九宫格：是 L44/R44/T36/B36 | 1 帧；normal / pressed / disabled | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 浅木/米色调，文字使用深棕色；按下态明确但不抢主按钮。 |
| `ui.button.home` | `assets/ui/btn_home_{state}.png` | 对局页左上角首页按钮<br>`hud.home` | P0 首版必需 | 200×120 | 透明；不平铺；九宫格：是 L28/R28/T24/B24 | 1 帧；normal / pressed | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 可继续显示“首页”文字；若改用房子/摊位图标，需同时保留可理解的文字或无障碍名称。 |
| `ui.progress.track` | `assets/ui/progress_track.png` | 顶部整理进度条底槽，也用于模拟广告进度底槽<br>`hud.progress.track`<br>`modal.ad.progress.track` | P0 首版必需 | 64×24 | 透明；不平铺；九宫格：是 L12/R12/T12/B12 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 圆角胶囊，颜色低对比；九宫格左右边距避免拉伸变形。 |
| `ui.progress.fill` | `assets/ui/progress_fill.png` | 整理进度和广告观看进度的填充<br>`hud.progress.fill`<br>`modal.ad.progress.fill` | P0 首版必需 | 64×24 | 透明；不平铺；九宫格：是 L12/R12/T12/B12 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 使用绿色或金色，与 track 明度区分；进度变化由程序裁剪宽度。 |
| `ui.toast` | `assets/ui/toast.png` | “先拿上面的”“颠锅完成”等轻提示底板<br>`toast` | P0 首版必需 | 720×108 | 透明；不平铺；九宫格：是 L36/R36/T28/B28 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 深棕半透明底，文字白色；图片不含具体提示文案。 |
| `ui.badge.gold` | `assets/ui/badge_gold.png` | “成串啦 +1”和提示“点这”等短标签底<br>`order.complete.badge`<br>`board.item.hint.badge` | P0 首版必需 | 360×96 | 透明；不平铺；九宫格：是 L32/R32/T24/B24 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 保留中央文字区，不烘焙“+1”等可能变化的数值；玩家可见数值由运行时按实际完成数生成。 |
| `ui.icon.lock` | `assets/ui/icon_lock.png` | 首页挑战未解锁状态的锁图标<br>`home.modeCard.lock` | P0 首版必需 | 128×128 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 圆润挂锁，不用写实金属或复杂纹理；锁定卡片仍可点击查看原因。 |
| `ui.icon.home` | `assets/ui/icon_home.png` | 可选的首页/返回摊位图标<br>`hud.home.icon` | P1 首版可选增强 | 128×128 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 与 ui.button.home 搭配；若图标在小屏不够清楚，保留“首页”文字。 |
| `ui.icon.ad` | `assets/ui/icon_ad_play.png` | 工具“看广告”和复活按钮的通用播放标识<br>`tools.adIcon`<br>`modal.lost.revive.adIcon` | P1 首版可选增强 | 96×96 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：仅程序文字/纯色块 | 使用原创三角形/胶片符号，不含任何广告平台 Logo；首版仍是模拟广告。 |
| `ui.guide.hand` | `assets/ui/guide_tap_hand.png` | 可选的首次点击引导手势<br>`home.guide.hand`<br>`board.guide.hand` | P1 首版可选增强 | 192×192 | 透明；不平铺；九宫格：否 | 8 帧；tap-loop | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 原创圆润手套/手势，不使用具体 IP 手部形象；只在首次引导出现，避免遮挡水果。 |
| `ui.icon.sound` | `assets/ui/icon_sound_{state}.png` | 后续设置入口的音效开关图标<br>`home.settings.sound` | P2 后续版本 | 128×128 | 透明；不平铺；九宫格：否 | 1 帧；on / off | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 当前工程没有设置按钮；本项只在后续增加音频开关时使用，不要求首版新增入口。 |
| `ui.icon.music` | `assets/ui/icon_music_{state}.png` | 后续设置入口的背景音乐开关图标<br>`home.settings.music` | P2 后续版本 | 128×128 | 透明；不平铺；九宫格：否 | 1 帧；on / off | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 与音效图标保持同一线宽和圆角；当前没有设置界面。 |

### 5.9 提示/撤销/颠锅/重开图标（4 条）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `tool.hint` | `assets/tools/tool_hint_{state}.png` | 提示工具图标：灯泡或指向星芒，表达“指出一个可拿水果”<br>`tools.hint.icon` | P0 首版必需 | 128×128 | 透明；不平铺；九宫格：否 | 1 帧；normal / pressed / disabled | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 图形与下方“提示”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比。 |
| `tool.undo` | `assets/tools/tool_undo_{state}.png` | 撤销工具图标：回旋箭头，表达恢复上一次拿取<br>`tools.undo.icon` | P0 首版必需 | 128×128 | 透明；不平铺；九宫格：否 | 1 帧；normal / pressed / disabled | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 图形与下方“撤销”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比。 |
| `tool.shake` | `assets/tools/tool_shake_{state}.png` | 颠锅工具图标：原创小锅向上颠起一颗水果，表达重排剩余果堆<br>`tools.shake.icon` | P0 首版必需 | 128×128 | 透明；不平铺；九宫格：否 | 1 帧；normal / pressed / disabled | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 图形与下方“颠锅”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比。 |
| `tool.restart` | `assets/tools/tool_restart_{state}.png` | 重开工具图标：环形箭头加小摊位旗，表达重新开始本局<br>`tools.restart.icon` | P0 首版必需 | 128×128 | 透明；不平铺；九宫格：否 | 1 帧；normal / pressed / disabled | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 图形与下方“重开”文字共同表意；按压态可仅做亮度/位移变化，禁用态降低对比。 |

### 5.10 演出与庆祝反馈（6 条）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `fx.hint_ring` | `assets/feedback/fx_hint_ring.png` | 提示目标的呼吸光圈/四角强调框<br>`board.item.hint.ring` | P0 首版必需 | 192×192 | 透明；不平铺；九宫格：否 | 6 帧；loop | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 6 帧、约 12 fps、循环播放；目标仍是原水果图标，光圈不能挡住种类轮廓。 |
| `fx.skewer_burst` | `assets/feedback/fx_skewer_burst.png` | 一根竹签完成时的星芒、糖光和穿串成功反馈<br>`order.complete.burst` | P0 首版必需 | 256×256 | 透明；不平铺；九宫格：否 | 12 帧；one-shot | PNG | 缺失，未发现文件<br>当前：仅程序文字/纯色块 | 12 帧、约 24 fps、0.5 秒内播完；中心透明，不使用“必中”等文字。当前只有庆祝状态和短标签。 |
| `fx.confetti` | `assets/feedback/fx_confetti_atlas.png` | 通关庆祝的彩色纸屑、星点和糖粒粒子<br>`modal.win.confetti`<br>`result.confetti` | P0 首版必需 | 512×256 | 透明；不平铺；九宫格：否 | 1 帧；rect / circle / star / sugar / ribbon / spark | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 一张图集即可，由程序控制飘落、旋转和回收；颜色从水果色与金色中取，不使用纸币、金币或收益符号。 |
| `fx.tap_ripple` | `assets/feedback/fx_tap_ripple.png` | 可选的拿取/点击扩散反馈<br>`board.item.tap`<br>`tray.item.tap` | P1 首版可选增强 | 128×128 | 透明；不平铺；九宫格：否 | 6 帧；one-shot | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 6 帧、约 0.25 秒；若不做序列帧，可用程序缩放与透明度实现，不能因此取消按钮按下态。 |
| `fx.syrup_sweep` | `assets/feedback/fx_syrup_sweep.png` | 糖浆刷过糖葫芦、点亮糖壳的通关演出<br>`result.syrup.sweep` | P1 首版可选增强 | 512×640 | 透明；不平铺；九宫格：否 | 10 帧；one-shot | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 10 帧、约 0.5–0.8 秒；只做完成演出，不引入熬糖温度、配方或火候玩法。 |
| `fx.unlock` | `assets/feedback/fx_unlock.png` | 练习完成后挑战入口解锁的可选高光<br>`home.modeCard.unlock` | P1 首版可选增强 | 256×256 | 透明；不平铺；九宫格：否 | 8 帧；one-shot | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 8 帧以内，不添加新的奖励数值或货币；解锁逻辑仍由现有存档控制。 |

### 5.11 通关结算与前后对比（7 条）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `result.stage` | `assets/result/result_stage.png` | 通关弹窗上方成品展示区的纸面/木台背景<br>`result.stage.background` | P0 首版必需 | 810×228 | 透明；不平铺；九宫格：是 L36/R36/T28/B28 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 边缘简洁，能托住糖葫芦和纸托盘；不要在展示区预置“通关”等文字。 |
| `result.paper_tray` | `assets/result/result_paper_tray.png` | 成品糖葫芦下方的牛皮纸托<br>`result.paperTray` | P0 首版必需 | 720×300 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：Canvas 几何绘制 | 透视与糖葫芦一致，纸面无品牌、无现实店铺名；可带轻微褶皱和柔和投影。 |
| `result.compare_frame` | `assets/result/result_compare_frame.png` | “凌乱果堆 → 成品糖葫芦”通关前后对比卡边框<br>`result.compare.frame` | P1 首版可选增强 | 1080×1440 | 透明；不平铺；九宫格：是 L64/R64/T64/B64 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 预留 before/after 两个等大图片窗和运行时文字区；不烘焙具体用时、次数、百分比或收益文案。 |
| `result.before_snapshot` | `runtime/result/before_{mode}_{timestamp}.png` | 通关前后对比中的“通关前”果堆图，由开局或中段画面运行时生成<br>`result.compare.before` | P1 首版可选增强 | 1080×1350 | 不透明；不平铺；九宫格：否 | 1 帧；default | PNG | 运行时输出尚未实现<br>当前：无运行时生成逻辑 | 这不是随包美术文件，而是运行时输出规格；需后续代码在开局保存无 UI 遮挡的牌堆画面或按布局重绘。本次未实现。 |
| `result.after_snapshot` | `runtime/result/after_{mode}_{timestamp}.png` | 通关前后对比中的“通关后”成品/空摊图，由结算成果组合生成<br>`result.compare.after` | P1 首版可选增强 | 1080×1350 | 不透明；不平铺；九宫格：否 | 1 帧；default | PNG | 运行时输出尚未实现<br>当前：无运行时生成逻辑 | 不是静态素材文件；建议使用实际完成的水果类型组合，而不是永远只显示山楂。当前未实现对比图合成或保存。 |
| `result.seal` | `assets/result/result_seal.png` | 成果卡上的原创摊位印章/完成标记<br>`result.compare.seal`<br>`modal.win.seal` | P1 首版可选增强 | 256×256 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 只用原创图形或“完成”等中性短字，不使用现实组织印章、品牌或收益承诺。 |
| `result.skewer_stand` | `assets/result/result_skewer_stand.png` | 后续展示多根已完成糖葫芦的架子<br>`result.skewerStand` | P2 后续版本 | 900×420 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 仅在需要“本次摊位全部成果”全景时制作；首版结算仍以一根代表成品和实际完成数量文字为主。 |

### 5.12 品牌与应用图标（2 条）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `brand.title` | `assets/brand/game_title.png` | 首页“夜市糖葫芦”原创标题字或木牌标题组合<br>`home.title.logo` | P1 首版可选增强 | 720×240 | 透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：仅程序文字/纯色块 | 必须自行设计或取得字体/字形授权，不照搬竞品标题；也可继续使用系统粗体，首版不强制出图。 |
| `app.icon` | `assets/brand/app_icon.png` | 抖音小游戏入口/应用图标<br>`platform.appIcon` | P0 首版必需 | 1024×1024 | 不透明；不平铺；九宫格：否 | 1 帧；default | PNG | 缺失，未发现文件<br>当前：当前无对应表现 | 建议以一颗原创糖葫芦或山楂为主形，小尺寸下仍清晰；不要在图标中写大量文字或模仿现实品牌。当前工程没有 icon.png；开发者工具灰盒测试可后补，正式提审/发布前必须交付。平台需要根目录 icon.png 或后台上传时，从本条目导出，不要另做不一致的图标。 |

### 5.13 音乐与音效（15 条）

| assetId | 文件名 / 规划路径 | 用途与绑定 | 优先级 | 建议尺寸 | 透明 / 平铺 / 九宫格 | 帧或变体 | 格式 | 状态 | 备注 |
|---|---|---|---|---|---|---|---|---|---|
| `audio.bgm.night_market` | `assets/audio/bgm/bgm_night_market.mp3` | 首页与对局共用的轻松夜市背景音乐，可无缝循环<br>`home.background`<br>`game.background`<br>event=`audio.bgm.play` | P0 首版必需 | 60–90 秒<br>128 kbps / 44.1 kHz / 立体声 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 建议轻快木质打击、拨弦和极轻的夜市环境感，不含现实歌曲采样；循环点不能有明显断点，对局中不盖过短音效。 |
| `audio.sfx.button` | `assets/audio/sfx/sfx_button.mp3` | 普通按钮点击<br>`home.startPractice`<br>`home.startChallenge`<br>`hud.home`<br>`tools.background`<br>event=`audio.sfx.button` | P0 首版必需 | 0.15–0.35 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 短促木质轻敲，所有主要按钮共用 |
| `audio.sfx.pick` | `assets/audio/sfx/sfx_pick.mp3` | 成功拿起水果<br>`board.item.tap`<br>event=`audio.sfx.pick` | P0 首版必需 | 0.15–0.35 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 柔和摘取/轻碰声，不使用夸张碎裂声 |
| `audio.sfx.blocked` | `assets/audio/sfx/sfx_blocked.mp3` | 点击被压住的水果<br>`board.item.face.background`<br>event=`audio.sfx.blocked` | P0 首版必需 | 0.2–0.4 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 低沉但不刺耳的“上面还有”提示音 |
| `audio.sfx.tray` | `assets/audio/sfx/sfx_tray.mp3` | 水果放入托盘<br>`tray.item.tap`<br>event=`audio.sfx.tray` | P0 首版必需 | 0.2–0.45 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 轻落纸托/木盘声，与直接穿串声区分 |
| `audio.sfx.thread` | `assets/audio/sfx/sfx_thread.mp3` | 水果穿到竹签上<br>`order.current.card`<br>`order.progress.dot`<br>event=`audio.sfx.thread` | P0 首版必需 | 0.2–0.45 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 清脆穿签声；每件收好可播放，避免连续点击时过响 |
| `audio.sfx.complete` | `assets/audio/sfx/sfx_complete.mp3` | 一根竹签完成<br>`order.complete.burst`<br>event=`audio.sfx.complete` | P0 首版必需 | 0.7–1.3 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 上行小旋律加清亮糖光声，和普通穿签区分 |
| `audio.sfx.win` | `assets/audio/sfx/sfx_win.mp3` | 全部水果完成/通关<br>`modal.win.panel`<br>`result.confetti`<br>event=`audio.sfx.win` | P0 首版必需 | 1.5–2.8 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 完整短乐句与庆祝声，可与 complete 叠加但需限制峰值 |
| `audio.sfx.lose` | `assets/audio/sfx/sfx_lose.mp3` | 托盘满导致失败<br>`modal.lost.panel`<br>event=`audio.sfx.lose` | P0 首版必需 | 0.8–1.5 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 温和下行提示，不做嘲讽或强烈失败噪音 |
| `audio.sfx.hint` | `assets/audio/sfx/sfx_hint.mp3` | 使用提示并标出目标<br>`board.item.hint.ring`<br>event=`audio.sfx.hint` | P0 首版必需 | 0.4–0.8 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 明亮指向性音效，不暗示稀有奖励 |
| `audio.sfx.undo` | `assets/audio/sfx/sfx_undo.mp3` | 撤销上一次拿取<br>`tools.undo.icon`<br>event=`audio.sfx.undo` | P0 首版必需 | 0.3–0.6 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 轻柔回旋声，方向感与普通点击不同 |
| `audio.sfx.shake` | `assets/audio/sfx/sfx_shake.mp3` | 颠锅重排果堆<br>`tools.shake.icon`<br>event=`audio.sfx.shake` | P0 首版必需 | 0.6–1.2 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 一次锅体轻晃和水果滚动声，不循环过长 |
| `audio.sfx.revive` | `assets/audio/sfx/sfx_revive.mp3` | 广告看完后退回三件水果<br>`modal.lost.revive`<br>event=`audio.sfx.revive` | P0 首版必需 | 0.8–1.4 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 由紧张转为放松的短上行音效 |
| `audio.sfx.syrup` | `assets/audio/sfx/sfx_syrup_sweep.mp3` | 可选糖浆扫光演出音效<br>`result.syrup.sweep`<br>event=`audio.sfx.syrup` | P1 首版可选增强 | 0.8–1.5 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 只在糖浆完成演出出现，不对应熬糖玩法。 |
| `audio.sfx.unlock` | `assets/audio/sfx/sfx_unlock.mp3` | 练习完成、挑战入口解锁的可选音效<br>`home.modeCard.unlock`<br>event=`audio.sfx.unlock` | P1 首版可选增强 | 0.8–1.4 秒<br>96 kbps / 44.1 kHz / 单声道 | 不适用 | 不适用；default | MP3 | 缺失，未发现文件<br>当前：当前无对应表现 | 与通关音乐错开，避免同时播放造成浑浊。 |

## 六、首版必需项与建议制作顺序

P0 共 66 条。下面按依赖顺序分组，避免先做背景而导致核心物品仍不可辨认：

1. **物品辨识**：`fruit.*` 八条、`card.fruit_face`、`card.back`。先在 320 宽屏幕和多层遮挡下验证八种水果剪影。
2. **订单与托盘**：`order.panel`、`order.card.current`、`order.card.pending`、`order.progress_dot`、`tray.panel`、`tray.slot`、`skewer.stick`。
3. **牌桌与工具**：`board.frame`、`board.surface`、`ui.panel.tool`、`tool.hint`、`tool.undo`、`tool.shake`、`tool.restart`。
4. **按钮和弹窗**：`ui.panel.modal`、`ui.panel.home_card`、`ui.panel.howto`、三种按钮、首页按钮、进度条、Toast、金色标签、锁图标。
5. **完成与结算**：八条 `skewer.complete.*`、`result.stage`、`result.paper_tray`、`fx.skewer_burst`、`fx.confetti`、`fx.hint_ring`。
6. **场景与入口**：`background.home`、`background.play`、`stall.bulb`、`app.icon`。
7. **音频**：1 首 BGM 与 button/pick/blocked/tray/thread/complete/win/lose/hint/undo/shake/revive 十二种音效。

成本优化建议：八种成品糖葫芦可共用竹签、糖壳和高光层，只替换对应水果层；按钮和面板优先用九宫格，不必为每种屏幕单独出图。**不要只制作山楂成品后复用给所有水果**，否则会削弱订单反馈。

### 首版可选 / 后续可选

- P1 包含：无缝木纹、卡牌投影、备用区衬垫、摊位摆件、招牌与遮阳篷、点击引导、点击波纹、糖浆演出、解锁高光，以及通关前后对比卡和两张运行时对比图。
- P2 包含：远景夜市、灯笼、设置开关、多签展示架等。它们不进入首版核心验收。
- “通关前后对比图”属于策划案中“可生成”的可选成果，不是当前通关流程的必需条件；基础成品展示和完成反馈仍列为 P0。

## 七、当前缺口（素材与后续接入）

1. **全部正式美术和音频均未交付**：`filePresent` 全部为 `false`，没有可声称已存在的 PNG/JPG/MP3。
2. **尚无资源加载与音频管理**：当前 `render.js` 不读取图片，`game.js` 不播放声音；本清单没有新增加载器或修改渲染代码。
3. **九宫格与序列帧播放尚未实现**：清单中的九宫格边距、精灵表和帧率是后续接入契约。
4. **成品签只有通用山楂表现**：其他七种口味的 `skewer.complete.*` 尚未在结算/成串演出中按 `itemType` 选择。
5. **订单和托盘的水果图标尚未完全接入**：当前订单、后续预览和托盘主要依靠文字与颜色；正式素材到位后需要决定图标与名称的共存布局。
6. **通关前后对比未实现**：缺少开局/关键节点截图、通关后成果合成、对比卡和保存/分享入口；`result.before_snapshot` 与 `result.after_snapshot` 是运行时输出规格，不是等待绘制的两张静态图。
7. **糖浆锅、糖浆扫光和纸屑庆祝尚未实现**：当前只有 Toast、短标签和文字结算；这些条目不能被当作现有功能验收。
8. **未做模拟器/真机视觉验收**：Node 测试只能证明布局热区和启动流程通过，不能判断实际图片观感、透明边缘、音频听感或抖音开发者工具兼容性。

## 八、JSON 使用说明

`art-assets.json` 顶层为 `schemaVersion: 1`，`assets[]` 中每条都包含 `assetId`、`fileName`、`outputDir`、`itemType`、`uiNodes`、`priority`、`scope`、`recommendedSize`、`transparent`、`tileable`、`nineSlice`、`frames`、`variants`、`format`、`status`、`filePresent`、`plannedFileCount` 和 `notes`。

后续脚本可先校验 `assetId` 唯一、`itemType` 属于主题包八种类型、`uiNodes` 存在于 `uiNodeCatalog`，再按 `outputDir + fileName` 检查文件。`summary` 是生成时快照，数量变化后应重新计算，不要手工只改总数。

```js
const fs = require('fs');
const list = JSON.parse(fs.readFileSync('MyTanghulu/docs/art-assets.json', 'utf8'));
const required = list.assets.filter(item => item.scope === 'v1-required');
console.log(list.schemaVersion, list.assets.length, required.length);
```

---

本清单不新增玩法、不改变数值、不要求首版实现分享或经营系统；所有“后续/可选”节点均已明确标注，避免把规划误读为已有功能。