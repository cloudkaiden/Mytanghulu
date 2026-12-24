'use strict';

const { makeRandom, shuffle } = require('./rng');
const { getMode } = require('./validate');
const recipes = require('./recipes');

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function makeLayoutOptions(mode) {
  const custom = mode.layoutOptions || {};
  if (mode.layout === 'pot') {
    return {
      cardWidth: custom.cardWidth || 0.075,
      cardHeight: custom.cardHeight || 0.075,
      faceDownRatio: 0,
      reserveCount: 0,
      maxShuffles: custom.maxShuffles === undefined ? 3 : custom.maxShuffles,
      sizeVariation: 0,
      rotation: 0,
      clusterCount: 1,
    };
  }

  if (mode.layout === 'chaos') {
    return {
      cardWidth: custom.cardWidth || 0.19,
      cardHeight: custom.cardHeight || 0.115,
      faceDownRatio: custom.faceDownRatio === undefined ? 0.2 : custom.faceDownRatio,
      reserveCount: custom.reserveCount || 0,
      maxShuffles: custom.maxShuffles === undefined ? 3 : custom.maxShuffles,
      sizeVariation: custom.sizeVariation === undefined ? 0.32 : custom.sizeVariation,
      rotation: custom.rotation === undefined ? 0.26 : custom.rotation,
      clusterCount: custom.clusterCount || 4,
      clusterSpreadX: custom.clusterSpreadX || 0.17,
      clusterSpreadY: custom.clusterSpreadY || 0.16,
    };
  }

  return {
    cardWidth: custom.cardWidth || 0.2,
    cardHeight: custom.cardHeight || 0.125,
    faceDownRatio: custom.faceDownRatio === undefined ? 0.18 : custom.faceDownRatio,
    reserveCount: custom.reserveCount || 0,
    maxShuffles: 0,
    sizeVariation: 0,
    rotation: 0.04,
  };
}

// [2026/12/24] 按订单在队列里的位置决定糖葫芦串法：热身用交错，后面换成块状。
function sequencePatternForOrder(mode, orderIndex) {
  let pattern = mode.sequencePattern || 'cycle';
  if (Array.isArray(mode.sequenceStages)) {
    mode.sequenceStages.forEach(stage => {
      const from = stage && Number(stage.fromOrder) >= 0 ? Number(stage.fromOrder) : 0;
      if (orderIndex >= from) {
        pattern = stage.pattern || pattern;
      }
    });
  }
  return pattern;
}

function positionForItem(random, mode, options, id, total, pileCount) {
  const w = options.cardWidth;
  const h = options.cardHeight;
  const reserveStart = total - options.reserveCount;

  if (id >= reserveStart) {
    const reserveIndex = id - reserveStart;
    const side = reserveIndex % 2;
    const row = Math.floor(reserveIndex / 2);
    return {
      x: side === 0 ? 0.025 : 0.795,
      y: 0.24 + row * (h + 0.025),
      w: 0.18,
      h: h * 0.88,
      rotation: 0,
      zone: 'reserve',
    };
  }

  if (mode.layout === 'pot') {
    return {
      x: 0.5 - w / 2,
      y: 0.5 - h / 2,
      w,
      h,
      rotation: 0,
      zone: 'main',
    };
  }

  if (mode.layout === 'chaos') {
    const scale = 1 + (random() * 2 - 1) * options.sizeVariation;
    const itemW = clamp(w * scale, 0.13, 0.28);
    const itemH = clamp(h * scale, 0.075, 0.16);

    // 物品不是均匀撒满整块区域，而是落在几个密集堆积中心。
    // 每个中心内部使用两次随机，让多数牌集中在中心，边缘保留少量散牌。
    const clusterIndex = id % options.clusterCount;
    const col = clusterIndex % 2;
    const row = Math.floor(clusterIndex / 2);
    const cx = 0.27 + col * 0.46;
    const cy = 0.32 + row * 0.34;
    const xNoise = (random() + random() - 1) * options.clusterSpreadX;
    const yNoise = (random() + random() - 1) * options.clusterSpreadY;

    return {
      x: clamp(cx + xNoise - itemW / 2, 0.035, 0.965 - itemW),
      y: clamp(cy + yNoise - itemH / 2, 0.13, 0.94 - itemH),
      w: itemW,
      h: itemH,
      rotation: (random() * 2 - 1) * options.rotation,
      zone: 'main',
      cluster: clusterIndex,
    };
  }

  // 纺锤形牌阵：两次随机相加，让坐标更常落在中央，边缘逐渐变少。
  // 多张牌在同一个中心区域交叠，形成羊系的多层遮挡。
  const xNoise = (random() + random() - 1) * 0.43;
  const yNoise = (random() + random() - 1) * 0.43;
  return {
    x: clamp(0.5 + xNoise - w / 2, 0.035, 0.965 - w),
    y: clamp(0.51 + yNoise - h / 2, 0.12, 0.955 - h),
    w,
    h,
    rotation: (random() * 2 - 1) * options.rotation,
    zone: 'main',
  };
}

// 生成复杂堆叠。遮挡不再是“每堆一条直线”，而是任意矩形之间：
// 只要更高 z 的未拿走物品与当前物品相交，当前物品就被压住。
// z 按 solution 倒序分配，所以按 solution 点击时，下一件始终是剩余物品中最高的。
function generateLayout(theme, modeKey, seedOverride) {
  const mode = getMode(theme, modeKey);
  const seed = Number.isInteger(seedOverride) ? seedOverride : mode.seed;
  const random = makeRandom(seed);
  const options = makeLayoutOptions(mode);
  const groupTypes = [];
  const orderRecipes = [];

  if (mode.orderQueue) {
    // 新配方模式：订单顺序就是出摊顺序；每张单需要的水果各自成组。
    mode.orderQueue.forEach(rawRecipe => {
      const recipe = recipes.normalizeRecipe(rawRecipe);
      orderRecipes.push(recipe);
      recipe.forEach(entry => {
        for (let i = 0; i < entry.count; i += 1) {
          groupTypes.push(entry.type);
        }
      });
    });
  } else {
    Object.keys(mode.groupsByType).forEach(type => {
      const count = mode.groupsByType[type];
      for (let i = 0; i < count; i += 1) {
        groupTypes.push(type);
        orderRecipes.push([{ type, count: mode.containerCapacity }]);
      }
    });
    shuffle(groupTypes, random);
  }

  // 同一订单内的水果打乱，但订单所需总量保持不变。
  const forwardTypes = groupTypes.slice();
  if (mode.orderQueue) {
    let cursor = 0;
    orderRecipes.forEach(recipe => {
      const summary = recipes.summarizeRecipe(recipe, theme.itemTypes);
      const part = forwardTypes.slice(cursor, cursor + summary.capacity);
      shuffle(part, random);
      forwardTypes.splice(cursor, part.length, ...part);
      cursor += part.length;
    });
  }

  const total = forwardTypes.length;
  const piles = Array.from({ length: mode.piles }, () => []);
  const items = new Array(total);

  // [2026/12/19] 记下每颗水果属于队列里的第几单：
  // 后面的订单更复杂，initPot 按这个把复杂单的水果压到锅底、简单单的水果留最上面。
  const orderOfItem = [];
  orderRecipes.forEach((recipe, orderIndex) => {
    const summary = recipes.summarizeRecipe(recipe, theme.itemTypes);
    for (let count = 0; count < summary.capacity; count += 1) {
      orderOfItem.push(orderIndex);
    }
  });

  for (let id = 0; id < total; id += 1) {
    const geometry = positionForItem(random, mode, options, id, total, mode.piles);
    const pileIndex = id % mode.piles;
    const faceDown = id > 2
      && geometry.zone !== 'reserve'
      && random() < options.faceDownRatio;

    items[id] = {
      id,
      type: forwardTypes[id],
      pile: pileIndex,
      layer: total - id,
      z: total - id,
      orderIndex: orderOfItem[id] || 0,
      status: 'pile',
      faceDown,
      revealed: !faceDown,
      ...geometry,
    };
    piles[pileIndex].push(id);
  }

  const containers = [];
  const containerQueues = {};
  const channels = mode.rule === 'container' ? Object.keys(theme.channels) : [];
  channels.forEach(channel => {
    containerQueues[channel] = [];
  });

  if (mode.rule === 'container') {
    orderRecipes.forEach((recipe, index) => {
      const firstType = recipe[0].type;
      const channel = theme.itemTypes[firstType].channel;
      const summary = recipes.summarizeRecipe(recipe, theme.itemTypes);
      const delivered = {};
      recipe.forEach(entry => { delivered[entry.type] = 0; });
      const container = {
        id: `c${index}`,
        // 保留 type 作为“第一种水果”的兼容字段；真正判定看 recipe。
        type: firstType,
        recipe: recipe.map(entry => ({ ...entry })),
        channel,
        capacity: summary.capacity,
        units: summary.units,
        // [2026/12/24] 目标预览、实际串签和下一颗判定共用这个排列方式。
        sequencePattern: sequencePatternForOrder(mode, index),
        filled: 0,
        delivered,
        placements: [],
      };
      containers.push(container);
      containerQueues[channel].push(container.id);
    });
  }

  return {
    modeKey,
    rule: mode.rule,
    layout: mode.layout,
    layoutOptions: options,
    seed,
    total,
    items,
    piles,
    containers,
    containerQueues,
    groupOrder: groupTypes.slice(),
    solution: forwardTypes.map((_, id) => id),
  };
}

// [2026/12/21] 颠锅重排位置和角度，并随机微调最上层几颗水果的 z。
// 只动最上面几件、幅度很小且仍高于下面物品；再按新 z 重排 solution 前缀，保证依然有解。
function shufflePositions(game, seed) {
  const mode = game.mode;
  const random = makeRandom(seed || Date.now());
  const options = game.layoutOptions || makeLayoutOptions(mode);

  game.items.forEach(item => {
    if (item.status !== 'pile') {
      return;
    }
    const geometry = positionForItem(random, mode, options, item.id, game.items.length, mode.piles);
    if (geometry.zone === 'reserve') {
      return;
    }
    item.x = geometry.x;
    item.y = geometry.y;
    item.rotation = geometry.rotation;
    // 大小和备用区归属保持不变，避免颠锅把备用牌卷进主牌阵。
  });

  const pileIds = game.solution.filter(id => game.items[id] && game.items[id].status === 'pile');
  const topCount = Math.min(5, pileIds.length);
  if (topCount > 1) {
    const topIds = pileIds.slice(0, topCount);
    const minTopZ = Math.min.apply(null, topIds.map(id => game.items[id].z || 0));
    const nextZ = pileIds.length > topCount ? (game.items[pileIds[topCount]].z || 0) : minTopZ - 1;
    const span = Math.max(0.02, minTopZ - nextZ);
    topIds.forEach(id => {
      const item = game.items[id];
      item.z = (item.z || 0) + (random() - 0.5) * span * 0.3;
    });
    // 按新 z 从高到低重排这几件在 solution 里的顺序，下一件仍是剩余物品里 z 最高的。
    const reordered = topIds.slice().sort((a, b) => (game.items[b].z || 0) - (game.items[a].z || 0));
    const topSet = new Set(topIds);
    let cursor = 0;
    game.solution = game.solution.map(id => {
      if (!topSet.has(id)) return id;
      const next = reordered[cursor];
      cursor += 1;
      return next;
    });
  }
}

module.exports = {
  generateLayout,
  shufflePositions,
  makeLayoutOptions,
};
