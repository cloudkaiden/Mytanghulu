'use strict';

// 订单配方与竹签六格规则。
// count 是玩家要交的水果件数；units 是水果在签上占的格数。
// 普通水果占1格，整只苹果占2格；一根签最多6格。
// 位置编号固定为：1最上，6最下。

const SKEWER_POSITION_COUNT = 6;

function unitsForType(itemTypes, type) {
  const config = itemTypes && itemTypes[type];
  const value = config && Number(config.skewerUnits);
  return Number.isInteger(value) && value > 0 ? value : 1;
}

function normalizeRecipe(recipe) {
  if (!recipe || typeof recipe !== 'object' || Array.isArray(recipe)) {
    return [];
  }
  return Object.keys(recipe).map(type => ({ type, count: recipe[type] }));
}

function summarizeRecipe(entries, itemTypes) {
  let capacity = 0;
  let units = 0;
  entries.forEach(entry => {
    capacity += entry.count;
    units += entry.count * unitsForType(itemTypes, entry.type);
  });
  return { capacity, units };
}

function recipeEntries(container) {
  if (container.recipe && container.recipe.length > 0) {
    return container.recipe;
  }
  // 兼容旧订单和单元测试里直接构造的容器。
  return [{ type: container.type, count: container.capacity }];
}

// 3格单固定在1、3、5；4/5/6格单分别占用从1开始的连续位置。
// 超过6的情况只用于兼容旧数据的绘制，新订单会在校验阶段被拒绝。
function positionNumbers(totalUnits) {
  const units = Number(totalUnits) || 3;
  if (units === 3) return [1, 3, 5];
  if (units >= 1 && units <= 6) {
    return Array.from({ length: units }, (_, index) => index + 1);
  }
  return Array.from({ length: units }, (_, index) => 1 + index * 5 / Math.max(1, units - 1));
}

// 按配方排列：目标串、实际制作串和动画都使用这一份顺序。
// pattern='cycle'（默认）：同种水果轮流交错，例如山楂、葡萄、山楂、葡萄；
// pattern='blocks'：同种水果成块连续，例如山楂、山楂、葡萄、葡萄，需要连续找到两颗同种水果。
function recipeSequence(entries, itemTypes, pattern) {
  if (pattern === 'blocks') {
    const blocks = [];
    entries.forEach(entry => {
      for (let i = 0; i < entry.count; i += 1) {
        blocks.push({
          type: entry.type,
          units: unitsForType(itemTypes, entry.type),
        });
      }
    });
    return blocks;
  }

  const left = entries.map(entry => ({ ...entry, left: entry.count }));
  const sequence = [];
  let cursor = 0;
  let remainingCount = left.reduce((sum, entry) => sum + entry.count, 0);

  while (remainingCount > 0 && left.length > 0) {
    let chosen = null;
    for (let offset = 0; offset < left.length; offset += 1) {
      const index = (cursor + offset) % left.length;
      if (left[index].left > 0) {
        chosen = left[index];
        cursor = index + 1;
        break;
      }
    }
    if (!chosen) break;
    sequence.push({
      type: chosen.type,
      units: unitsForType(itemTypes, chosen.type),
    });
    chosen.left -= 1;
    remainingCount -= 1;
  }

  return sequence;
}

function deliveredForType(container, type) {
  if (container.delivered && container.delivered[type] !== undefined) {
    return container.delivered[type];
  }
  if (!container.recipe || container.recipe.length <= 1) {
    // 老版本只有 filled/type，没有分水果进度。
    return container.filled || 0;
  }
  return 0;
}

function remainingForType(container, type) {
  const entry = recipeEntries(container).find(item => item.type === type);
  if (!entry) return 0;
  return Math.max(0, entry.count - deliveredForType(container, type));
}

function totalRemaining(container) {
  return Math.max(0, container.capacity - container.filled);
}

// 返回 canonical 顺序下的每一格。
// [2026/12/19] 已串到哪几格改由 placements 的 unitIndex 判定：
// 因为现在严格从最下面往上串，同一种水果最先串上的其实是靠下的那一格，
// 不能再按“该种水果已交了几颗”去猜是哪几格。
function buildSkewerSlots(container, itemTypes) {
  const entries = recipeEntries(container);
  const sequence = recipeSequence(entries, itemTypes, container.sequencePattern);
  const byUnitIndex = {};
  (container.placements || []).forEach(placement => {
    if (Number.isInteger(placement.unitIndex)) {
      byUnitIndex[placement.unitIndex] = placement;
    }
  });

  let unitIndex = 0;
  return sequence.map((entry, sequenceIndex) => {
    const placement = byUnitIndex[unitIndex];
    const slot = {
      type: entry.type,
      itemId: placement ? placement.itemId : null,
      sequenceIndex,
      unitIndex,
      units: entry.units,
      filled: Boolean(placement),
    };
    unitIndex += entry.units;
    return slot;
  });
}

// 从下往上串：下一颗该串的是最靠下（unitIndex 最大）的那个空槽。
function nextRequiredSlot(container, itemTypes) {
  const slots = buildSkewerSlots(container, itemTypes);
  let next = null;
  slots.forEach(slot => {
    if (slot.filled) return;
    if (!next || slot.unitIndex > next.unitIndex) {
      next = slot;
    }
  });
  return next;
}

module.exports = {
  SKEWER_POSITION_COUNT,
  recipeEntries,
  recipeSequence,
  positionNumbers,
  unitsForType,
  normalizeRecipe,
  summarizeRecipe,
  deliveredForType,
  remainingForType,
  totalRemaining,
  buildSkewerSlots,
  nextRequiredSlot,
};
