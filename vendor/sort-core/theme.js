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
    apple: {
      name: '苹果',
      color: '#D65E45',
      textColor: '#FFFFFF',
      channel: 'skewer',
      potScale: 1.55,
      skewerUnits: 2,
      maxPerOrder: 1,
    },
    kiwi: { name: '猕猴桃', color: '#829B52', textColor: '#FFFFFF', channel: 'skewer' },
    banana: { name: '香蕉', color: '#D8B84E', textColor: '#3D3420', channel: 'skewer' },
    blueberry: { name: '蓝莓', color: '#536FA6', textColor: '#FFFFFF', channel: 'skewer' },
    pineapple: { name: '菠萝块', color: '#E5B93F', textColor: '#4B351B', channel: 'skewer' },
    // CHG-20261219-LAYERS：深水区新增水果，只在靠后的复杂订单里出现。
    // 正式图均已入库：圣女果/芒果/桑葚/杨桃（batch 5520）+ 火龙果/黄桃/紫葡萄/梨子/哈密瓜（batch 3682）
    // + 西瓜/红枣/黄桃重做（batch 8025）。
    // 2026-12-21 用户定稿：保留圣女果/桑葚/芒果，火龙果改去皮果肉，去掉柠檬/桃子，
    // 换成黄桃、紫葡萄、去皮梨子（大果占2格）、绿白哈密瓜（1/4块去皮）。
    // 2026-12-19 用户复核：杨桃回归，五星切片做成和苹果/梨子一样的占2格大果。
    cherry_tomato: { name: '圣女果', color: '#E85A3A', textColor: '#FFFFFF', channel: 'skewer' },
    mango: { name: '芒果', color: '#F2B33D', textColor: '#4B351B', channel: 'skewer' },
    dragonfruit: { name: '火龙果', color: '#D9436F', textColor: '#FFFFFF', channel: 'skewer' },
    mulberry: { name: '桑葚', color: '#6A408F', textColor: '#FFFFFF', channel: 'skewer' },
    // 杨桃和苹果/梨子一样是占 2 格的大果：锅里直径约1.55倍，签上占2格，每单最多1个。
    starfruit: {
      name: '杨桃',
      color: '#C8C94B',
      textColor: '#3F3A18',
      channel: 'skewer',
      potScale: 1.55,
      skewerUnits: 2,
      maxPerOrder: 1,
    },
    yellow_peach: { name: '黄桃', color: '#F0A63C', textColor: '#4B351B', channel: 'skewer' },
    purple_grape: { name: '紫葡萄', color: '#8A4FA3', textColor: '#FFFFFF', channel: 'skewer' },
    // 梨子和苹果一样是整只去皮大果：锅里直径约1.55倍，签上占2格，每单最多1个。
    pear: {
      name: '梨子',
      color: '#E3D58A',
      textColor: '#4B411B',
      channel: 'skewer',
      potScale: 1.55,
      skewerUnits: 2,
      maxPerOrder: 1,
    },
    cantaloupe: { name: '哈密瓜', color: '#A9CD7A', textColor: '#33401C', channel: 'skewer' },
    // 西瓜：去皮三角形 1/4 片，和苹果/梨子/杨桃同为占2格大果（每单最多1个）。
    watermelon: {
      name: '西瓜',
      color: '#E8504A',
      textColor: '#FFFFFF',
      channel: 'skewer',
      potScale: 1.55,
      skewerUnits: 2,
      maxPerOrder: 1,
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
      name: '夜市挑战',
      seed: 20261221,
      layout: 'pot',
      piles: 16,
      layoutOptions: { maxShuffles: 4, potRadius: 0.465 },
      slotCount: 7,
      containerCapacity: 3,
      maxSkewerUnits: 6,
      activeContainersPerChannel: 3,
      previewPerChannel: 2,
      // CHG-20261219-LAYERS：正式关“一锅到底、上简下难”的 70 单 / 322 件深锅，按 6 层非线性递进。
      // 队列顺序 = 订单从易到难出现的顺序，initPot 会把队首水果抛在锅最上层、队尾复杂单压到锅底：
      //   L1 顶层·热身（第1-12单，41件）：只有山楂/葡萄/草莓/橘子/香蕉 5 种熟面孔的单种 3-4 件单，
      //      像抓大鹅前几关一样一眼能串、一路顺手清空；
      //   L2 第二层·顺手（第13-21单，33件）：猕猴桃/蓝莓/菠萝单种认脸 + 5 单简单双拼 + 苹果首次占2格；
      //   L3 第三层·新水果认脸（第22-32单，41件）：不再给新水果单种单，11 种新水果全部放进“新果×2+熟果×2”
      //      的双拼或大果搭配里认脸（好吃又比前两层多一种水果）；
      //   L4 第四层·进阶混合（第33-43单，60件）：11 单全部两三种混搭、5-6 格为主，大果占2格，开始记串签顺序；
      //   L5 第五层·深水（第44-56单，72件）：13 单全部 6 格、3-4 种水果轮流交错，7 单 6 颗纯交错 + 6 单大果占位；
      //   L6 锅底·极限（第57-70单，75件）：14 单全部 6 格，每串 4-5 种不同水果，五连不同果/双大果同桌/
      //      同果分居两端等排列，下一颗几乎每次换果，逼玩家用七格托盘周转和颠锅。
      // 各层件数 41/33/41/60/72/75 与 pot.js 的 LAYER_SHARES [0.1273,0.1025,0.1273,0.1863,0.2236,0.2330] 对齐。
      orderQueue: [
        // L1 顶层·热身：单种 3-4 件，最简单最顺手
        { hawthorn: 3 },
        { grape: 3 },
        { strawberry: 3 },
        { orange: 3 },
        { banana: 3 },
        { hawthorn: 4 },
        { grape: 4 },
        { strawberry: 4 },
        { orange: 4 },
        { banana: 4 },
        { hawthorn: 3 },
        { grape: 3 },
        // L2 第二层·顺手：剩余 3 种旧水果单种 + 简单双拼 + 苹果占2格入门
        { kiwi: 3 },
        { blueberry: 3 },
        { pineapple: 3 },
        { hawthorn: 2, grape: 2 },
        { strawberry: 2, orange: 2 },
        { banana: 2, kiwi: 2 },
        { apple: 1, hawthorn: 3 },
        { orange: 2, pineapple: 2 },
        { blueberry: 2, strawberry: 2 },
        // L3 第三层·新水果认脸：新水果直接进双拼/大果混串，不再出单种单
        { cherry_tomato: 2, hawthorn: 2 },
        { mango: 2, grape: 2 },
        { dragonfruit: 2, strawberry: 2 },
        { mulberry: 2, orange: 2 },
        { yellow_peach: 2, banana: 2 },
        { purple_grape: 2, kiwi: 2 },
        { cantaloupe: 2, pineapple: 2 },
        { red_date: 2, hawthorn: 2 },
        { kiwi: 2, starfruit: 1 },
        { pear: 1, orange: 2 },
        { watermelon: 1, grape: 2 },
        // L4 第四层·进阶混合：5-6 格两三种混搭，大果占2格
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
        // L5 第五层·深水：全部 6 格；7 单 6 颗 3-4 种纯交错 + 6 单大果占位 3 种
        { mango: 2, cherry_tomato: 2, kiwi: 2 },
        { pineapple: 2, blueberry: 2, red_date: 1, kiwi: 1 },
        { cherry_tomato: 2, blueberry: 2, red_date: 1, mango: 1 },
        { strawberry: 2, yellow_peach: 2, kiwi: 1, orange: 1 },
        { cantaloupe: 2, pineapple: 2, purple_grape: 1, banana: 1 },
        { dragonfruit: 2, hawthorn: 2, mulberry: 1, orange: 1 },
        { grape: 2, cantaloupe: 2, yellow_peach: 1, red_date: 1 },
        { apple: 1, cherry_tomato: 2, blueberry: 2 },
        { strawberry: 2, pear: 1, mulberry: 2 },
        { orange: 2, red_date: 2, starfruit: 1 },
        { grape: 2, watermelon: 1, dragonfruit: 2 },
        { yellow_peach: 2, purple_grape: 2, apple: 1 },
        { cantaloupe: 2, hawthorn: 2, pear: 1 },
        // L6 锅底·极限：全部 6 格、每串 4-5 种不同水果 + 双大果/同果分居两端等排列
        { apple: 1, dragonfruit: 1, cantaloupe: 1, red_date: 1, mango: 1 },
        { pear: 1, kiwi: 1, cherry_tomato: 1, strawberry: 1, blueberry: 1 },
        { starfruit: 1, orange: 1, grape: 1, hawthorn: 1, mulberry: 1 },
        { watermelon: 1, banana: 1, pineapple: 1, purple_grape: 1, yellow_peach: 1 },
        { kiwi: 2, mango: 1, red_date: 1, cantaloupe: 1, blueberry: 1 },
        { dragonfruit: 2, cherry_tomato: 1, strawberry: 1, pineapple: 1, hawthorn: 1 },
        { yellow_peach: 2, grape: 1, mulberry: 1, orange: 1, banana: 1 },
        { purple_grape: 2, cantaloupe: 1, red_date: 1, kiwi: 1, mango: 1 },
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
