'use strict';

// 糖葫芦题材包：所有水果都进入同一个“竹签/糖葫芦架”通道。
module.exports = {
  schemaVersion: 2,
  id: 'tanghulu',
  title: '夜市糖葫芦',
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
    // CHG-20261219-LAYERS：深水区新增 8 种水果，只在靠后的复杂订单里出现。
    // 现在缺正式美术图，渲染层先走形状+颜色的程序回退，之后同名替换即可。
    // 2026-12-21 用户定稿：保留圣女果/桑葚/芒果，火龙果改去皮果肉，去掉杨桃/柠檬/桃子，
    // 换成黄桃、紫葡萄、去皮梨子（大果占2格）、绿白哈密瓜（1/4块去皮）。
    cherry_tomato: { name: '圣女果', color: '#E85A3A', textColor: '#FFFFFF', channel: 'skewer' },
    mango: { name: '芒果', color: '#F2B33D', textColor: '#4B351B', channel: 'skewer' },
    dragonfruit: { name: '火龙果', color: '#D9436F', textColor: '#FFFFFF', channel: 'skewer' },
    mulberry: { name: '桑葚', color: '#6A408F', textColor: '#FFFFFF', channel: 'skewer' },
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
      // CHG-20261219-LAYERS：挑战改成“一锅到底、上简下难”的 45 单 / 188 件深锅。
      // 队列顺序 = 订单从易到难出现的顺序，initPot 会按它把易单水果抛在锅最上层、难单压到锅底：
      //   T1 热身（第1-7单）：单种3件/4件，全是最熟的水果，一眼就能串；
      //   T2 入门（第8-17单）：开始两种混搭，引入猕猴桃/蓝莓/菠萝和苹果占2格；
      //   T3 新面孔（第18-27单）：8种新水果各自先来一单认脸（梨子占2格，和一单普通水果搭配出现）；
      //   T4 深水（第28-45单）：5-6格多类型混单 + 苹果/梨子占2格 + 3-4种水果交错，串错只能靠托盘容错。
      orderQueue: [
        // T1 热身：简单、一目了然
        { hawthorn: 3 },
        { grape: 3 },
        { strawberry: 3 },
        { orange: 3 },
        { banana: 3 },
        { hawthorn: 4 },
        { grape: 4 },
        // T2 入门：两种混搭，认识全部旧水果
        { kiwi: 3 },
        { blueberry: 3 },
        { orange: 2, grape: 2 },
        { strawberry: 2, hawthorn: 2 },
        { banana: 2, kiwi: 2 },
        { pineapple: 3 },
        { orange: 2, banana: 2, kiwi: 1 },
        { strawberry: 2, pineapple: 2 },
        { apple: 1, hawthorn: 3 },
        { kiwi: 2, blueberry: 2 },
        // T3 新面孔：8 种新水果先各来一单认脸（梨子是2格大果，搭配2颗猕猴桃凑够3件）
        { yellow_peach: 3 },
        { mango: 3 },
        { cherry_tomato: 3 },
        { dragonfruit: 3 },
        { cantaloupe: 3 },
        { purple_grape: 3 },
        { mulberry: 3 },
        { pear: 1, kiwi: 2 },
        { orange: 2, yellow_peach: 3 },
        { banana: 2, mango: 2, blueberry: 1 },
        // T4 深水：复杂排列，逼玩家用托盘容错
        { apple: 1, strawberry: 2, yellow_peach: 2 },
        { dragonfruit: 2, grape: 2, mango: 2 },
        { purple_grape: 2, cherry_tomato: 2, orange: 2 },
        { apple: 1, kiwi: 2, blueberry: 2 },
        { cantaloupe: 2, mulberry: 2, yellow_peach: 2 },
        { pear: 1, banana: 2, mulberry: 1 },
        { apple: 1, pineapple: 2, mango: 1 },
        { banana: 1, purple_grape: 2, cantaloupe: 2 },
        { strawberry: 2, grape: 2, yellow_peach: 2 },
        { apple: 1, mulberry: 2, banana: 2 },
        { kiwi: 2, orange: 2, dragonfruit: 2 },
        { pineapple: 2, cherry_tomato: 2, cantaloupe: 2 },
        { pear: 1, hawthorn: 2, purple_grape: 1 },
        { mango: 2, mulberry: 2, blueberry: 1 },
        { strawberry: 2, cantaloupe: 2, yellow_peach: 1 },
        { apple: 1, grape: 2, dragonfruit: 2 },
        { pear: 1, cherry_tomato: 2, banana: 1 },
        { hawthorn: 2, kiwi: 2, purple_grape: 2 },
      ],
    },
  },
};
