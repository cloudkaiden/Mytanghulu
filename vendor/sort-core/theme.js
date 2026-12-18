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
    // 苹果是整只大果：锅里大一圈，订单仍按1件算；签上占3个普通果位。
    apple: {
      name: '苹果',
      color: '#D65E45',
      textColor: '#FFFFFF',
      channel: 'skewer',
      potScale: 1.24,
      skewerUnits: 2,
      maxPerOrder: 1,
    },
    kiwi: { name: '猕猴桃', color: '#829B52', textColor: '#FFFFFF', channel: 'skewer' },
    banana: { name: '香蕉', color: '#D8B84E', textColor: '#3D3420', channel: 'skewer' },
    blueberry: { name: '蓝莓', color: '#536FA6', textColor: '#FFFFFF', channel: 'skewer' },
    pineapple: { name: '菠萝块', color: '#E5B93F', textColor: '#4B351B', channel: 'skewer' },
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
      // 挑战更快进入混合单；中后段以5/6件和苹果占两格的订单为主。
      orderQueue: [
        { hawthorn: 3 },
        { grape: 3 },
        { strawberry: 3 },
        { pineapple: 3 },
        { orange: 2, kiwi: 2 },
        { apple: 1, hawthorn: 3 },
        { banana: 2, blueberry: 2 },
        { strawberry: 2, grape: 2, pineapple: 1 },
        { apple: 1, orange: 3, banana: 1 },
        { kiwi: 2, blueberry: 2, pineapple: 2 },
        { hawthorn: 3, strawberry: 2 },
        { apple: 1, pineapple: 2, kiwi: 1 },
        { banana: 2, blueberry: 2, orange: 2 },
        { pineapple: 2, grape: 2, strawberry: 1 },
        { apple: 1, banana: 3, blueberry: 1 },
        { hawthorn: 2, orange: 2, kiwi: 1 },
        { strawberry: 2, grape: 2, pineapple: 2 },
        { apple: 1, hawthorn: 2, banana: 2 },
        { blueberry: 2, kiwi: 2, orange: 2 },
        { pineapple: 2, strawberry: 2, grape: 2 },
      ],
    },
  },
};
