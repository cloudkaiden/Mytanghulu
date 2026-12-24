'use strict';

// 糖葫芦题材包：所有水果都进入同一个“竹签/糖葫芦架”通道。
module.exports = {
  schemaVersion: 2,
  id: 'tanghulu',
  title: '消消糖葫芦',
  itemTypes: {
    hawthorn: { name: '山楂', color: '#C94F4F', textColor: '#FFFFFF', channel: 'skewer' },
    strawberry: { name: '草莓', color: '#E46C83', textColor: '#FFFFFF', channel: 'skewer' },
    // 2026-12-17：红葡萄和山楂在锅里太难分，统一改成绿葡萄；图片和程序回退都用绿色。
    grape: { name: '绿葡萄', color: '#79AE43', textColor: '#FFFFFF', channel: 'skewer' },
    orange: { name: '橘子', color: '#E59A45', textColor: '#3D2B18', channel: 'skewer' },
    // 苹果是整只大果：去掉梗叶后要靠体积和山楂区分开，
    // 锅里直径约 1.55 倍普通果（约两三颗水果的体积），订单仍按1件算；签上占2个普通果位。
    // 2026-12-21：去掉“每单大果最多 1 个”的上限，一根签 6 格内想放几个大果就放几个（最多 3 个）。
    apple: {
      name: '苹果',
      color: '#D65E45',
      textColor: '#FFFFFF',
      channel: 'skewer',
      potScale: 1.55,
      skewerUnits: 2,
    },
    kiwi: { name: '猕猴桃', color: '#829B52', textColor: '#FFFFFF', channel: 'skewer' },
    banana: { name: '香蕉', color: '#D8B84E', textColor: '#3D3420', channel: 'skewer' },
    blueberry: { name: '蓝莓', color: '#536FA6', textColor: '#FFFFFF', channel: 'skewer' },
    pineapple: { name: '菠萝块', color: '#E5B93F', textColor: '#4B351B', channel: 'skewer' },
    // [2026/12/19] 深水区新增水果，只在靠后的复杂订单里出现。
    // 正式图均已入库：圣女果/芒果/桑葚/杨桃（batch 5520）+ 火龙果/黄桃/紫葡萄/梨子/哈密瓜（batch 3682）
    // + 西瓜/红枣/黄桃重做（batch 8025）。
    // 2026-12-21 用户定稿：保留圣女果/桑葚/芒果，火龙果改去皮果肉，去掉柠檬/桃子，
    // 换成黄桃、紫葡萄、去皮梨子（大果占2格）、绿白哈密瓜（1/4块去皮）。
    // 2026-12-19 用户复核：杨桃回归，五星切片做成和苹果/梨子一样的占2格大果。
    cherry_tomato: { name: '圣女果', color: '#E85A3A', textColor: '#FFFFFF', channel: 'skewer' },
    mango: { name: '芒果', color: '#F2B33D', textColor: '#4B351B', channel: 'skewer' },
    dragonfruit: { name: '火龙果', color: '#D9436F', textColor: '#FFFFFF', channel: 'skewer' },
    mulberry: { name: '桑葚', color: '#6A408F', textColor: '#FFFFFF', channel: 'skewer' },
    // 杨桃和苹果/梨子一样是占 2 格的大果：锅里直径约1.55倍，签上占2格。
    starfruit: {
      name: '杨桃',
      color: '#C8C94B',
      textColor: '#3F3A18',
      channel: 'skewer',
      potScale: 1.55,
      skewerUnits: 2,
    },
    yellow_peach: { name: '黄桃', color: '#F0A63C', textColor: '#4B351B', channel: 'skewer' },
    purple_grape: { name: '紫葡萄', color: '#8A4FA3', textColor: '#FFFFFF', channel: 'skewer' },
    // 梨子和苹果一样是整只去皮大果：锅里直径约1.55倍，签上占2格。
    pear: {
      name: '梨子',
      color: '#E3D58A',
      textColor: '#4B411B',
      channel: 'skewer',
      potScale: 1.55,
      skewerUnits: 2,
    },
    cantaloupe: { name: '哈密瓜', color: '#A9CD7A', textColor: '#33401C', channel: 'skewer' },
    // 西瓜：去皮三角形 1/4 片，和苹果/梨子/杨桃同为占2格大果。
    watermelon: {
      name: '西瓜',
      color: '#E8504A',
      textColor: '#FFFFFF',
      channel: 'skewer',
      potScale: 1.55,
      skewerUnits: 2,
    },
    // 红枣：普通1格小果，靠褶皱纹理与山楂区分。
    red_date: { name: '红枣', color: '#8E2A2A', textColor: '#FFFFFF', channel: 'skewer' },
  },
  channels: {
    skewer: { name: '糖葫芦订单', shortName: '竹签' },
  },
  modes: {
    practice: {
      rule: 'container',
      // 圆锅物理：水果会碰撞滚动，看得见的部分才能点。
      picking: 'pot-physics',
      name: '练习串摊',
      seed: 20261220,
      layout: 'pot',
      piles: 12,
      slotCount: 7,
      // 旧字段保留给三同兼容规则；下面的 orderQueue 才是本关真正使用的订单。
      containerCapacity: 3,
      maxSkewerUnits: 6,
      activeContainersPerChannel: 3,
      previewPerChannel: 2,
      // 订单按出摊顺序排列。键是水果，数字是要交的件数；总数会自动生成水果。
      // 3件单占1/3/5且不放苹果；4/5/6件分别占用从1开始的连续格。
      // 苹果每件占2格，所以含苹果的订单按总占格数仍必须<=6。
      orderQueue: [
        { hawthorn: 3 },
        { grape: 3 },
        { strawberry: 3 },
        { orange: 3 },
        { banana: 3 },
        { apple: 1, hawthorn: 3 },
        { kiwi: 2, blueberry: 2 },
        { pineapple: 2, grape: 2 },
        { hawthorn: 2, strawberry: 2 },
        { apple: 1, pineapple: 3 },
        { banana: 3, kiwi: 2 },
        { blueberry: 3, pineapple: 2 },
        { orange: 2, strawberry: 2, grape: 2 },
        { apple: 1, orange: 2, kiwi: 1 },
        { banana: 2, blueberry: 2, pineapple: 2 },
        { grape: 2, strawberry: 2, kiwi: 2 },
      ],
    },
    challenge: {
      rule: 'container',
      picking: 'pot-physics',
      // [2026/12/24] 正式关不再用“压暗/只拿露果心”的层级限制遮挡玩家视线：
      // 玩家眼睛能看见的水果都能拿，难度改由水果分布和订单排列制造。
      // 糖葫芦串法：热身两段仍轮流交错，从 L3 起改为块状排列（同种水果连续出现），
      // 需要连续找到两颗同种水果，托盘周转压力明显上升。
      sequenceStages: [
        { fromOrder: 0, pattern: 'cycle' },
        { fromOrder: 16, pattern: 'blocks' },
      ],
      name: '夜市挑战',
      seed: 20261221,
      layout: 'pot',
      piles: 16,
      layoutOptions: {
        maxShuffles: 4,
        potRadius: 0.465,
        // [2026/12/24] 正式关水果分布：先铺一层厚锅底（约七成水果），再铺顶层（约三成水果）。
        // 顶层盖住锅底，同时把顶层 30% 水果和锅底等量水果交换：
        // 一部分前段订单的水果沉到下面，顶层混入后面订单的干扰果，逼玩家用托盘周转和道具翻找。
        // 这里只调整真实水果的上下分布，所有屏幕上看得到的水果都能点，不做压暗或“只拿果心”限制。
        // 实测 20 个随机种子下，不用道具通关约 50%，用 3 次复活 + 4 次颠锅约 100% 通关。
        layerShares: [0, 0, 0, 0, 0.28, 0.72],
        layerMix: [
          { fromTier: 4, toTier: 5, ratio: 0.30 },
        ],
      },
      slotCount: 7,
      containerCapacity: 3,
      maxSkewerUnits: 6,
      activeContainersPerChannel: 3,
      previewPerChannel: 2,
      // [2026/12/24] 正式关“一锅到底、上简下难”的 70 单 / 322 件深锅，按 6 层曲线递进：
      //   L1 顶层·热身（第1-8单，27件）：5 种熟面孔单种 3-4 件，熟悉锅面找果和串糖葫芦；
      //   L2 第二层·顺手（第9-16单，27件）：旧水果收尾 + 猕猴桃/蓝莓/菠萝 + 苹果占2格入门；
      //   L3 第三层·新水果+块状串法（第17-28单，48件）：20 种水果全部登场，
      //      新水果放进双拼，串法开始变成“同种两颗连在一起”，逼玩家找成对水果；
      //   L4 第四层·进阶混合（第29-43单，73件）：大果+三种水果混串，块状排列让托盘开始吃紧；
      //   L5 第五层·深水（第44-56单，72件）：全部 6 格、3-4 种水果块状排列，普通搜找很难一次不拿错；
      //   L6 锅底·极限（第57-70单，75件）：14 单全部 6 格，4-5 种水果+双大果同桌，多数局必须靠道具周转。
      // 各层件数 27/27/48/73/72/75 与 pot.js 的 LAYER_SHARES 对齐。
      orderQueue: [
        // L1 顶层·热身：单种 3-4 件，先熟悉锅面找果和串糖葫芦
        { hawthorn: 3 },
        { grape: 3 },
        { strawberry: 3 },
        { orange: 3 },
        { banana: 3 },
        { hawthorn: 4 },
        { grape: 4 },
        { strawberry: 4 },
        // L2 第二层·顺手：旧水果收尾 + 3 种新水果单种 + 苹果占2格入门
        { orange: 4 },
        { banana: 4 },
        { hawthorn: 3 },
        { grape: 3 },
        { kiwi: 3 },
        { blueberry: 3 },
        { pineapple: 3 },
        { apple: 1, hawthorn: 3 },
        // L3 第三层·20 种水果齐聚 + 块状串法：新水果直接进双拼
        { hawthorn: 2, grape: 2 },
        { strawberry: 2, orange: 2 },
        { banana: 2, kiwi: 2 },
        { orange: 2, pineapple: 2 },
        { blueberry: 2, strawberry: 2 },
        { cherry_tomato: 2, hawthorn: 2 },
        { mango: 2, grape: 2 },
        { dragonfruit: 2, strawberry: 2 },
        { mulberry: 2, orange: 2 },
        { yellow_peach: 2, banana: 2 },
        { purple_grape: 2, kiwi: 2 },
        { cantaloupe: 2, pineapple: 2 },
        // L4 第四层·进阶混合：大果入场，5-6 格两三种混搭
        { red_date: 2, hawthorn: 2 },
        { kiwi: 2, starfruit: 1 },
        { pear: 1, orange: 2 },
        { watermelon: 1, grape: 2 },
        { yellow_peach: 2, mango: 2, orange: 1 },
        { cherry_tomato: 2, red_date: 2, hawthorn: 2 },
        { apple: 1, mango: 2, blueberry: 2 },
        { starfruit: 1, strawberry: 2, orange: 2 },
        { pear: 1, grape: 2, mulberry: 2 },
        { watermelon: 1, banana: 2, purple_grape: 2 },
        { dragonfruit: 2, purple_grape: 2, blueberry: 2 },
        { mulberry: 2, pineapple: 2, strawberry: 2 },
        { yellow_peach: 2, kiwi: 2, red_date: 2 },
        { cantaloupe: 2, dragonfruit: 2, kiwi: 1 },
        { mango: 2, cantaloupe: 2, cherry_tomato: 2 },
        // L5 第五层·深水：全部 6 格；块状排列下出现 3-4 颗同果连拿 + 双果块，托盘开始吃紧
        { mango: 3, cherry_tomato: 2, kiwi: 1 },
        { pineapple: 2, blueberry: 2, red_date: 2 },
        { cherry_tomato: 2, blueberry: 2, red_date: 2 },
        { strawberry: 2, yellow_peach: 2, kiwi: 1, orange: 1 },
        { cantaloupe: 2, pineapple: 2, purple_grape: 2 },
        { dragonfruit: 3, hawthorn: 2, mulberry: 1 },
        { grape: 2, cantaloupe: 2, yellow_peach: 1, red_date: 1 },
        { apple: 1, cherry_tomato: 2, blueberry: 2 },
        { strawberry: 2, pear: 1, mulberry: 2 },
        { orange: 2, red_date: 2, starfruit: 1 },
        { grape: 2, watermelon: 1, dragonfruit: 2 },
        { yellow_peach: 2, purple_grape: 2, apple: 1 },
        { cantaloupe: 2, hawthorn: 2, pear: 1 },
        // L6 锅底·极限：全部 6 格；大量“同果成对/三连”块状排列 + 双大果同桌，逼玩家用道具周转
        { apple: 1, dragonfruit: 2, cantaloupe: 2 },
        { pear: 1, kiwi: 2, cherry_tomato: 2 },
        { starfruit: 1, orange: 2, grape: 2 },
        { watermelon: 1, banana: 2, pineapple: 2 },
        { kiwi: 2, mango: 2, red_date: 2 },
        { dragonfruit: 2, cherry_tomato: 2, strawberry: 2 },
        { yellow_peach: 2, grape: 2, mulberry: 2 },
        { purple_grape: 2, cantaloupe: 2, red_date: 2 },
        { cherry_tomato: 2, blueberry: 2, red_date: 1, mango: 1 },
        { strawberry: 2, yellow_peach: 2, kiwi: 1, orange: 1 },
        { cantaloupe: 2, pineapple: 2, purple_grape: 1, banana: 1 },
        { apple: 1, pear: 1, cherry_tomato: 1, blueberry: 1 },
        { watermelon: 1, starfruit: 1, mulberry: 1, dragonfruit: 1 },
        { apple: 1, mango: 1, kiwi: 1, grape: 1, strawberry: 1 },
      ],
    },
  },
};
