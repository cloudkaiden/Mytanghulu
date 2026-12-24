'use strict';

const { generateLayout, shufflePositions } = require('./layout');
const { getMode } = require('./validate');
const picking = require('./picking');
const { repairOrderQueues, diagnoseSoftLock } = require('./recovery');
const pot = require('./pot');
const recipes = require('./recipes');

function createGame(theme, modeKey, seedOverride) {
  const mode = getMode(theme, modeKey);
  const layout = generateLayout(theme, modeKey, seedOverride);
  const items = layout.items.map(item => ({ ...item, status: 'pile' }));
  const containers = {};

  layout.containers.forEach(container => {
    containers[container.id] = { ...container };
  });

  const active = {};
  const pending = {};
  if (mode.rule === 'container') {
    Object.keys(layout.containerQueues).forEach(channel => {
      const queue = layout.containerQueues[channel].slice();
      active[channel] = queue.splice(0, mode.activeContainersPerChannel);
      pending[channel] = queue;
    });
  }

  // [2026/12/16] 第一批：初始暗牌修复
  // 原因：原实现在对象字面量后直接 return，后面的 revealExposedItems(game) 永远不执行。
  // 复现：糖葫芦练习种子 7919 的 9 号牌、花店练习同种子的 9/12 号牌，初始已露出却显示背面。
  // 原行为：新项目在 startMode 中各自补翻，旧屋遗漏，导致三个工程初始表现不一致。
  // 改动：先保存 game，再完成首次自动翻开后返回；不改物品 ID、z、位置、solution 和订单队列。
  const game = {
    themeId: theme.id,
    itemTypes: theme.itemTypes,
    modeKey,
    rule: mode.rule,
    picking: mode.picking || 'cover-lock',
    mode,
    items,
    piles: layout.piles,
    solution: layout.solution,
    layout: layout.layout,
    layoutOptions: layout.layoutOptions,
    containers,
    active,
    pending,
    slots: [],
    maxSlots: mode.slotCount,
    completedGroups: 0,
    completedContainers: 0,
    cleared: 0,
    moves: 0,
    invalidClicks: 0,
    hintsUsed: 0,
    undosUsed: 0,
    completesUsed: 0,
    revivesUsed: 0,
    shufflesUsed: 0,
    maxShuffles: layout.layoutOptions.maxShuffles || 0,
    history: [],
    hintId: null,
    phase: 'playing',
    hintPoint: null,
    deadlockRecoveries: 0,
    lastAction: null,
  };

  revealExposedItems(game);
  if (game.picking === 'pot-physics') {
    pot.initPot(game, layout.seed);
  }
  return game;
}

function getItem(game, itemId) {
  return game.items[itemId] || null;
}

function overlaps(a, b) {
  const aRight = a.x + a.w;
  const bRight = b.x + b.w;
  const aBottom = a.y + a.h;
  const bBottom = b.y + b.h;
  const overlapW = Math.min(aRight, bRight) - Math.max(a.x, b.x);
  const overlapH = Math.min(aBottom, bBottom) - Math.max(a.y, b.y);

  if (overlapW <= 0 || overlapH <= 0) {
    return false;
  }

  // 只需压住中心附近，避免两张牌擦边也被判为遮挡。
  const area = Math.min(a.w * a.h, b.w * b.h);
  return overlapW * overlapH >= area * 0.08;
}

function isExposed(game, itemId) {
  const item = getItem(game, itemId);
  if (!item || item.status !== 'pile') {
    return false;
  }
  // [2026/12/16] isExposed 只表达“几何上已无覆盖”，自动翻牌也依赖它。
  // 暗牌能否直接拾取由 clickItem 的 revealed 分支单独判断，不能在这里提前返回，
  // 否则 revealExposedItems 会把已无覆盖的暗牌永远判定为未露出。
  for (let i = 0; i < game.items.length; i += 1) {
    const other = game.items[i];
    if (other.id === itemId || other.status !== 'pile' || other.z <= item.z) {
      continue;
    }
    // 备用区和主牌阵分开，不互相遮挡。
    if (other.zone !== item.zone) {
      continue;
    }
    if (overlaps(item, other)) {
      return false;
    }
  }
  return true;
}

// 暗牌只影响玩家能看到什么，不影响可解性。
// 当一张暗牌已经露出时自动翻开，避免额外增加“翻牌”操作。
function revealExposedItems(game) {
  game.items.forEach(item => {
    if (item.status === 'pile' && !item.revealed && isExposed(game, item.id)) {
      item.revealed = true;
    }
  });
}

function exposedItems(game) {
  return game.items.filter(item => isExposed(game, item.id));
}

// [2026/12/19] 从下往上串：只有“下一颗就该串它”的订单，
// 才算现在需要这颗水果；还轮不到的水果先留在托盘里等。
function findActiveContainerForType(game, type) {
  if (game.rule !== 'container') {
    return null;
  }
  for (const channel of Object.keys(game.active)) {
    for (const id of game.active[channel]) {
      const container = game.containers[id];
      const next = recipes.nextRequiredSlot(container, game.itemTypes);
      if (next && next.type === type) {
        return container;
      }
    }
  }
  return null;
}

// 玩家点了一颗水果但没串上去时，用来判断是不是“顺序不对”：
// 如果还有订单需要这种水果、但它现在要串的是别的水果，就返回下一步该串什么。
function describeOrderBlock(game, type) {
  if (game.rule !== 'container') {
    return null;
  }
  let blocked = null;
  Object.keys(game.active).forEach(channel => {
    game.active[channel].forEach(id => {
      const container = game.containers[id];
      if (recipes.remainingForType(container, type) <= 0) {
        return;
      }
      const next = recipes.nextRequiredSlot(container, game.itemTypes);
      if (!next || next.type === type) {
        return;
      }
      const remaining = container.capacity - container.filled;
      // 多个订单都被卡住时，选离完成最近的那一个来提示玩家。
      if (!blocked || remaining < blocked.remaining) {
        blocked = { containerId: id, nextType: next.type, remaining };
      }
    });
  });
  return blocked;
}

function saveHistory(game) {
  const active = {};
  const pending = {};
  Object.keys(game.active).forEach(channel => {
    active[channel] = game.active[channel].slice();
    pending[channel] = game.pending[channel].slice();
  });

  game.history.push({
    slots: game.slots.slice(),
    statuses: game.items.map(item => item.status),
    revealed: game.items.map(item => item.revealed !== false),
    // [2026/12/16] 撤销必须同时恢复刚体位置和速度，否则水果会从撤销前的位置继续运动。
    potBodies: game.picking === 'pot-physics' ? pot.snapshot(game) : null,
    filled: Object.keys(game.containers).map(id => game.containers[id].filled),
    delivered: Object.keys(game.containers).map(id => ({ ...(game.containers[id].delivered || {}) })),
    placements: Object.keys(game.containers).map(id => (game.containers[id].placements || []).map(entry => ({ ...entry }))),
    active,
    pending,
    cleared: game.cleared,
    completedGroups: game.completedGroups,
    completedContainers: game.completedContainers,
    moves: game.moves,
    phase: game.phase,
  });

  if (game.history.length > 30) {
    game.history.shift();
  }
}

function restoreHistory(game) {
  const previous = game.history.pop();
  if (!previous) {
    return false;
  }

  game.slots = previous.slots.slice();
  previous.statuses.forEach((status, id) => {
    game.items[id].status = status;
    game.items[id].revealed = previous.revealed[id];
  });
  Object.keys(game.containers).forEach((id, index) => {
    const container = game.containers[id];
    container.filled = previous.filled[index];
    if (previous.delivered && previous.delivered[index]) {
      container.delivered = { ...previous.delivered[index] };
    }
    if (previous.placements && previous.placements[index]) {
      container.placements = previous.placements[index].map(entry => ({ ...entry }));
    }
  });
  Object.keys(game.active).forEach(channel => {
    game.active[channel] = previous.active[channel].slice();
    game.pending[channel] = previous.pending[channel].slice();
  });

  if (previous.potBodies) {
    pot.restore(game, previous.potBodies);
  }
  game.cleared = previous.cleared;
  game.completedGroups = previous.completedGroups;
  game.completedContainers = previous.completedContainers;
  game.moves = previous.moves;
  game.phase = previous.phase;
  game.hintId = null;
  game.hintPoint = null;
  game.lastAction = { type: 'undo' };
  return true;
}

function completeGroup(game) {
  game.completedGroups += 1;
  game.completedContainers += 1;
}

// 经典三同：床面里任意三个同类自动消除。
function drainMatch3(game) {
  let moved = 0;
  let found = true;

  while (found) {
    found = false;
    const idsByType = {};
    game.slots.forEach(id => {
      const type = game.items[id].type;
      if (!idsByType[type]) {
        idsByType[type] = [];
      }
      idsByType[type].push(id);
    });

    const type = Object.keys(idsByType).find(key => idsByType[key].length >= 3);
    if (!type) {
      break;
    }

    const removed = idsByType[type].slice(0, 3);
    const removeSet = new Set(removed);
    removed.forEach(id => {
      game.items[id].status = 'done';
      game.cleared += 1;
      moved += 1;
    });
    game.slots = game.slots.filter(id => !removeSet.has(id));
    completeGroup(game);
    found = true;
  }

  return moved;
}

// 老订单从 filled 迁移出分水果进度和签面位置，不能把已交数量当成0。
function ensureContainerProgress(game, container) {
  if (!container.delivered) {
    container.delivered = {};
    if (!container.recipe || container.recipe.length <= 1) {
      container.delivered[container.type] = container.filled || 0;
    }
  }
  if (!container.placements) {
    container.placements = [];
    if ((!container.recipe || container.recipe.length <= 1) && container.filled > 0) {
      const units = recipes.unitsForType(game.itemTypes, container.type);
      for (let p = 0; p < container.filled; p += 1) {
        container.placements.push({
          itemId: null,
          type: container.type,
          units,
          unitIndex: p * units,
        });
      }
    }
  }
}

// 订单容器：按床面从旧到新的顺序，把同类物品送入当前容器。
// [2026/12/19] 串糖葫芦必须从最下面往上串：
//   1. 每个订单只能先串“最下面还没串的那一格”要求的水果，顺序不对的水果留在托盘；
//   2. 好几个客人都要同一种水果时，优先串给剩下水果最少（最快做完）的那一单，
//      一样多就往左边一单放。
function drainContainers(game) {
  let moved = 0;
  // [2026/12/16] 仅记录本次实际消耗顺序供表现层播放穿串动画。
  // 它不参与规则判定，也不进入撤销历史；itemId/containerId/slotIndex 与真实状态变化一致。
  game.lastDrain = [];

  Object.keys(game.active).forEach(channel => {
    const queue = game.active[channel];
    queue.forEach(id => ensureContainerProgress(game, game.containers[id]));

    let guard = 0;
    while (guard < 500) {
      guard += 1;
      let best = null;
      queue.forEach((id, queueIndex) => {
        const container = game.containers[id];
        if (container.filled >= container.capacity) return;
        const nextSlot = recipes.nextRequiredSlot(container, game.itemTypes);
        if (!nextSlot) return;
        const slotIndex = game.slots.findIndex(itemId => game.items[itemId].type === nextSlot.type);
        if (slotIndex < 0) return;
        const remaining = container.capacity - container.filled;
        if (!best
          || remaining < best.remaining
          || (remaining === best.remaining && queueIndex < best.queueIndex)) {
          best = { container, nextSlot, slotIndex, remaining, queueIndex };
        }
      });
      if (!best) break;

      const { container, nextSlot, slotIndex } = best;
      const itemId = game.slots.splice(slotIndex, 1)[0];
      ensureContainerProgress(game, container);
      game.items[itemId].status = 'done';
      container.filled += 1;
      container.delivered[nextSlot.type] = (container.delivered[nextSlot.type] || 0) + 1;
      container.placements.push({
        itemId,
        type: nextSlot.type,
        units: nextSlot.units,
        unitIndex: nextSlot.unitIndex,
        sequenceIndex: nextSlot.sequenceIndex,
      });
      game.cleared += 1;
      moved += 1;
      game.lastDrain.push({
        itemId,
        type: nextSlot.type,
        containerId: container.id,
        slotIndex: nextSlot.unitIndex,
        units: nextSlot.units,
        slotIndexBeforeDrain: slotIndex,
      });

      if (container.filled >= container.capacity) {
        const at = queue.indexOf(container.id);
        if (at >= 0) {
          queue.splice(at, 1);
          if (game.pending[channel].length > 0) {
            queue.push(game.pending[channel].shift());
          }
        }
        completeGroup(game);
      }
    }
  });

  return moved;
}

function drainSlots(game) {
  return game.rule === 'match3' ? drainMatch3(game) : drainContainers(game);
}

function checkWin(game) {
  if (game.cleared >= game.items.length) {
    game.phase = 'won';
    game.hintId = null;
    return true;
  }
  return false;
}

function checkLose(game) {
  if (game.slots.length >= game.maxSlots && game.phase === 'playing') {
    game.phase = 'lost';
    game.hintId = null;
    return true;
  }
  return false;
}

// [2026/12/16] 仅处理系统软锁。正常七格满仍由 checkLose 判负，不能自动消除。
// 应急展开保持 ID、类型、z、solution、槽位和订单不变，只把剩余牌平移到互不重叠的诊断网格。
function recoverSystemSoftLock(game) {
  if (game.phase !== 'playing') {
    return null;
  }
  const diagnosis = diagnoseSoftLock(game, picking, isExposed);
  if (!diagnosis.repairedOrders && !diagnosis.noVisibleMove) {
    return null;
  }

  if (diagnosis.noVisibleMove) {
    const remaining = game.items.filter(item => item.status === 'pile');
    const columns = Math.ceil(Math.sqrt(remaining.length));
    const cellW = 0.86 / Math.max(1, columns);
    const cellH = 0.82 / Math.max(1, Math.ceil(remaining.length / columns));
    remaining.forEach((item, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      item.w = Math.min(item.w, cellW * 0.82);
      item.h = Math.min(item.h, cellH * 0.82);
      item.x = 0.07 + col * cellW + (cellW - item.w) / 2;
      item.y = 0.09 + row * cellH + (cellH - item.h) / 2;
      item.rotation = 0;
      item.revealed = true;
      item.zone = item.zone === 'reserve' ? 'reserve' : 'main';
    });
    game.deadlockRecoveries += 1;
  }

  revealExposedItems(game);
  game.lastAction = {
    type: 'system-recover',
    reasons: diagnosis.reasons,
  };
  return diagnosis;
}

// [2026/12/19] 玩家把水果拖到指定订单串子上时，只允许直接串给这一单：
// 必须正好是这单“从下往上下一颗该串”的水果，顺序/种类不对就返回 null，退回普通出锅处理。
function placeItemInContainer(game, itemId, containerId) {
  if (game.rule !== 'container' || !containerId) return null;
  const item = game.items[itemId];
  if (!item || item.status !== 'slot') return null;
  const channel = Object.keys(game.active).find(id => game.active[id].includes(containerId));
  if (!channel) return null;
  const queue = game.active[channel];
  const container = game.containers[containerId];
  if (!container || container.filled >= container.capacity) return null;
  ensureContainerProgress(game, container);
  const nextSlot = recipes.nextRequiredSlot(container, game.itemTypes);
  if (!nextSlot || nextSlot.type !== item.type) return null;
  const slotIndex = game.slots.indexOf(itemId);
  if (slotIndex < 0) return null;

  game.slots.splice(slotIndex, 1);
  item.status = 'done';
  container.filled += 1;
  container.delivered[nextSlot.type] = (container.delivered[nextSlot.type] || 0) + 1;
  container.placements.push({
    itemId,
    type: item.type,
    units: nextSlot.units,
    unitIndex: nextSlot.unitIndex,
    sequenceIndex: nextSlot.sequenceIndex,
  });
  game.cleared += 1;

  if (container.filled >= container.capacity) {
    const at = queue.indexOf(container.id);
    if (at >= 0) {
      queue.splice(at, 1);
      if (game.pending[channel].length > 0) queue.push(game.pending[channel].shift());
    }
    completeGroup(game);
  }
  return {
    itemId,
    type: item.type,
    containerId: container.id,
    slotIndex: nextSlot.unitIndex,
    units: nextSlot.units,
    slotIndexBeforeDrain: slotIndex,
  };
}

function clickItem(game, itemId, clickPoint, options) {
  if (game.phase !== 'playing') {
    return { ok: false, reason: 'not_playing' };
  }

  const item = getItem(game, itemId);
  if (!item || item.status !== 'pile') {
    return { ok: false, reason: 'unavailable' };
  }

  // [2026/12/24] 俯视锅带真实点击坐标时，也必须通过同一个 hitTest 校验：
  // 传入的点必须真的能点到这颗水果（比如被别的水果盖住就不能硬拿），
  // 但玩家屏幕上能看见的水果都可以正常点，不再额外限制果心是否露出。
  if (game.picking === 'pot-physics' && clickPoint) {
    const hit = picking.hitTest(game, clickPoint.x, clickPoint.y, { visibleOnly: true });
    if (!hit || hit.id !== item.id) {
      game.invalidClicks += 1;
      game.lastAction = { type: 'blocked', itemId };
      return { ok: false, reason: 'blocked', topItemId: hit ? hit.id : null };
    }
  } else if (game.picking === 'visible-region' && clickPoint) {
    // [2026/12/16] visible-region 只校验本次真实点击点是否可见；
    // 测试和撤销等无坐标调用仍要求 isExposed，保留按 solution 通关的确定性。
    if (item.revealed === false || !picking.itemContainsPoint(item, clickPoint.x, clickPoint.y)) {
      game.invalidClicks += 1;
      return { ok: false, reason: 'blocked' };
    }
    const hit = picking.hitTest(game, clickPoint.x, clickPoint.y, { visibleOnly: true });
    if (!hit || hit.id !== item.id) {
      game.invalidClicks += 1;
      game.lastAction = { type: 'blocked', itemId };
      return { ok: false, reason: 'blocked', topItemId: hit ? hit.id : null };
    }
  } else if (game.picking !== 'pot-physics' && !isExposed(game, itemId)) {
    // [2026/12/16] 无坐标调用只供规则回归/内部求解；真实触摸必须走上面的坐标分支。
    // 锅物理的 z 不再代表屏幕前后层级，不能继续用旧矩形 isExposed 阻止内部测试路径。
    game.invalidClicks += 1;
    game.lastAction = { type: 'blocked', itemId };
    return { ok: false, reason: 'blocked' };
  }

  const opt = options || {};
  saveHistory(game);
  item.status = 'slot';
  game.slots.push(itemId);
  game.moves += 1;
  game.hintId = null;

  const beforeCleared = game.cleared;
  const beforeGroups = game.completedGroups;
  // [2026/12/19] 拖到指定串子：先尝试穿进玩家指定的那一单；
  // 不匹配/轮不到就按普通出锅处理（自动分配或进托盘）。
  const direct = opt.containerId ? placeItemInContainer(game, itemId, opt.containerId) : null;
  drainSlots(game);
  if (direct) {
    game.lastDrain = [direct].concat(game.lastDrain || []);
  }

  const sorted = game.cleared > beforeCleared;
  const completed = game.completedGroups > beforeGroups;
  const targeted = Boolean(direct);
  game.lastAction = { type: sorted ? 'sort' : 'pick', itemId, completed, targeted };

  revealExposedItems(game);

  if (checkWin(game)) {
    return { ok: true, sorted, completed, targeted, won: true, lost: false, systemRecovery: null };
  }

  // [2026/12/16] 先判断七格正常失败，再处理系统软锁。
  // 原顺序在“无场上牌、槽位满”时会误触发应急展开，违反“正常失败不自动救场”。
  const lost = checkLose(game);
  const systemRecovery = lost ? null : recoverSystemSoftLock(game);
  return { ok: true, sorted, completed, targeted, won: false, lost, systemRecovery };
}

function useHint(game) {
  if (game.phase !== 'playing') {
    return null;
  }

  // [2026/12/16] visible-region 的提示必须能找到真实可见坐标。
  // 只完全露出、但采样不到可见点的极端重叠牌不作为提示目标。
  const available = game.items.filter(item => (
    item.status === 'pile'
    && item.revealed !== false
    && (game.picking === 'cover-lock'
      ? isExposed(game, item.id)
      : picking.findVisiblePoint(game, item))
  ));
  if (available.length === 0) {
    return null;
  }

  const waitingCounts = {};
  game.slots.forEach(id => {
    const type = game.items[id].type;
    waitingCounts[type] = (waitingCounts[type] || 0) + 1;
  });

  // [2026/12/24] 当下一颗暂时没露出来时，提示也尽量指一颗“当前订单还用得上、离下一颗最近”的水果，
  // 而不是随便指一颗离题水果，避免提示在正式关里变成无效道具。
  function hintScore(item) {
    if (game.rule === 'match3') {
      return waitingCounts[item.type] || 0;
    }
    let score = (findActiveContainerForType(game, item.type) ? 100 : 0) + (waitingCounts[item.type] || 0);
    let nearestGap = 99;
    Object.keys(game.active).forEach(channel => {
      (game.active[channel] || []).forEach(id => {
        const container = game.containers[id];
        if (!container || container.filled >= container.capacity) return;
        const slots = recipes.buildSkewerSlots(container, game.itemTypes)
          .filter(slot => !slot.filled)
          .sort((a, b) => b.unitIndex - a.unitIndex);
        for (let i = 0; i < slots.length; i += 1) {
          if (slots[i].type === item.type) {
            nearestGap = Math.min(nearestGap, i);
            break;
          }
        }
      });
    });
    if (nearestGap < 99) {
      score += 50 - nearestGap * 5;
    }
    return score;
  }

  available.sort((a, b) => {
    const aReady = hintScore(a);
    const bReady = hintScore(b);
    if (aReady !== bReady) {
      return bReady - aReady;
    }
    return a.id - b.id;
  });

  game.hintId = available[0].id;
  game.hintPoint = game.picking === 'cover-lock'
    ? null
    : picking.findVisiblePoint(game, available[0]);
  game.hintsUsed += 1;
  game.lastAction = { type: 'hint', itemId: game.hintId };
  return game.hintId;
}

function shakeBoard(game, seed) {
  if (game.phase !== 'playing') {
    return { ok: false, reason: 'not_playing' };
  }
  if (game.shufflesUsed >= game.maxShuffles) {
    return { ok: false, reason: 'no_shuffle_left' };
  }

  if (game.picking === 'pot-physics') {
    pot.shake(game, seed);
  } else {
    shufflePositions(game, seed);
  }
  game.shufflesUsed += 1;
  game.hintId = null;
  game.lastAction = { type: 'shake' };
  revealExposedItems(game);
  return { ok: true, used: game.shufflesUsed, remaining: game.maxShuffles - game.shufflesUsed };
}

// [2026/12/24] 撤销改成只撤销托盘里最后放进去的一颗水果，把它放回锅里/牌堆，
// 不再回滚整步拿取和订单进度；托盘空着时撤销不生效。
function useUndo(game, preferredItemId) {
  if (game.phase !== 'playing') {
    return false;
  }
  if (!game.slots || game.slots.length === 0) {
    return false;
  }
  // [2026/12/24] 撤销道具拖到哪颗托盘水果上，就撤销哪一颗；不传 id 时默认撤销最后一件。
  let slotIndex = game.slots.length - 1;
  if (preferredItemId !== undefined && preferredItemId !== null) {
    slotIndex = game.slots.indexOf(preferredItemId);
    if (slotIndex < 0) {
      return false;
    }
  }
  const itemId = game.slots.splice(slotIndex, 1)[0];
  const item = game.items[itemId];
  if (!item) {
    return false;
  }
  item.status = 'pile';
  item.revealed = true;
  if (game.picking === 'pot-physics') {
    pot.returnItems(game, [itemId], 9001 + game.undosUsed * 37);
  } else {
    if (Array.isArray(game.piles)) {
      const pile = game.piles[item.pile] || game.piles[0];
      if (pile && !pile.includes(itemId)) {
        pile.push(itemId);
      }
    }
    let maxZ = 0;
    game.items.forEach(other => {
      if (other && other.status === 'pile' && Number.isFinite(other.z) && other.z > maxZ) {
        maxZ = other.z;
      }
    });
    item.z = maxZ + 1;
  }
  game.moves = Math.max(0, game.moves - 1);
  game.undosUsed += 1;
  game.hintId = null;
  game.hintPoint = null;
  game.lastAction = { type: 'undo', itemId };
  revealExposedItems(game);
  return true;
}

// [2026/12/24] 新增“完成订单”道具：强行完成一个当前进行中的订单。
// 优先选剩余水果最多的那一单（一样多就选左边）；先用托盘里的水果，再从锅里补足，
// 这样锅里的总水果数、订单进度和最后通关判定仍然对得上，不会凭空多出或少掉水果。
function completeOrder(game, preferredContainerId) {
  if (!game || game.rule !== 'container' || game.phase !== 'playing') {
    return { ok: false, reason: 'not_available' };
  }
  let targetId = null;
  let targetChannel = null;
  let bestRemaining = -1;
  // [2026/12/24] 玩家把完成订单道具拖到哪张订单卡上，就完成哪一单；
  // 不指定订单时（旧调用/测试）仍自动选剩余最多的那一单。
  if (preferredContainerId !== undefined && preferredContainerId !== null) {
    const preferredChannel = Object.keys(game.active).find(channel => (
      (game.active[channel] || []).includes(preferredContainerId)
    ));
    const preferred = preferredChannel ? game.containers[preferredContainerId] : null;
    if (!preferred || preferred.filled >= preferred.capacity) {
      return { ok: false, reason: 'invalid_order' };
    }
    targetId = preferredContainerId;
    targetChannel = preferredChannel;
  } else {
    Object.keys(game.active).forEach(channel => {
      (game.active[channel] || []).forEach(id => {
        const container = game.containers[id];
        if (!container || container.filled >= container.capacity) return;
        const remaining = container.capacity - container.filled;
        if (remaining > bestRemaining) {
          bestRemaining = remaining;
          targetId = id;
          targetChannel = channel;
        }
      });
    });
    if (!targetId) {
      return { ok: false, reason: 'no_active_order' };
    }
  }

  const queue = game.active[targetChannel];
  const container = game.containers[targetId];
  ensureContainerProgress(game, container);
  const consumed = [];
  let guard = 0;
  while (container.filled < container.capacity && guard < 20) {
    guard += 1;
    const slot = recipes.nextRequiredSlot(container, game.itemTypes);
    if (!slot) break;
    let itemId;
    const trayIndex = game.slots.findIndex(id => game.items[id] && game.items[id].type === slot.type);
    if (trayIndex >= 0) {
      itemId = game.slots.splice(trayIndex, 1)[0];
    } else {
      const pileItem = game.items.find(item => item.status === 'pile' && item.type === slot.type);
      if (!pileItem) break;
      itemId = pileItem.id;
    }
    const item = game.items[itemId];
    item.status = 'done';
    container.filled += 1;
    container.delivered[slot.type] = (container.delivered[slot.type] || 0) + 1;
    container.placements.push({
      itemId,
      type: slot.type,
      units: slot.units,
      unitIndex: slot.unitIndex,
      sequenceIndex: slot.sequenceIndex,
    });
    game.cleared += 1;
    consumed.push({
      itemId,
      type: slot.type,
      containerId: container.id,
      slotIndex: slot.unitIndex,
      units: slot.units,
    });
  }

  if (container.filled >= container.capacity) {
    const at = queue.indexOf(container.id);
    if (at >= 0) {
      queue.splice(at, 1);
      if (game.pending[targetChannel] && game.pending[targetChannel].length > 0) {
        queue.push(game.pending[targetChannel].shift());
      }
    }
    completeGroup(game);
  }

  game.moves += 1;
  game.completesUsed += 1;
  game.hintId = null;
  game.hintPoint = null;
  game.lastDrain = consumed;
  // 新补上来的订单如果托盘里正好有需要的水果，和正常串签一样自动补上。
  drainSlots(game);
  game.lastDrain = consumed.concat(game.lastDrain || []);
  revealExposedItems(game);
  const won = checkWin(game);
  game.lastAction = {
    type: 'complete-order',
    containerId: targetId,
    itemIds: consumed.map(entry => entry.itemId),
  };
  return {
    ok: true,
    containerId: targetId,
    itemIds: consumed.map(entry => entry.itemId),
    completed: true,
    won,
  };
}

// 复活只退回床面最早的几件，不替玩家消除物品。
function revive(game, returnCount) {
  if (game.phase !== 'lost') {
    return false;
  }

  const count = returnCount || 3;
  const returning = game.slots.splice(0, Math.min(count, game.slots.length));
  returning.forEach(id => {
    const item = game.items[id];
    const pile = game.piles[item.pile];

    for (let i = pile.length - 1; i >= 0; i -= 1) {
      if (pile[i] === id) {
        pile.splice(i, 1);
      }
    }
    pile.push(id);
    item.status = 'pile';
  });

  game.piles.forEach(pile => {
    pile.forEach((id, index) => {
      game.items[id].layer = index;
    });
  });

  if (game.picking === 'pot-physics') {
    pot.returnItems(game, returning, Date.now());
  } else {
    // 退回的物品必须位于当前牌阵最上层，否则按矩形遮挡仍可能拿不起来。
    let maxZ = Math.max.apply(null, game.items.map(item => item.z || 0));
    returning.forEach(id => {
      maxZ += 1;
      game.items[id].z = maxZ;
      game.items[id].revealed = true;
    });
  }

  game.phase = 'playing';
  game.revivesUsed += 1;
  game.hintId = null;
  game.history = [];
  game.lastAction = { type: 'revive', itemIds: returning };
  revealExposedItems(game);
  return true;
}

function getWaitingTypeCounts(game) {
  const counts = {};
  game.slots.forEach(id => {
    const type = game.items[id].type;
    counts[type] = (counts[type] || 0) + 1;
  });
  return counts;
}

module.exports = {
  createGame,
  isExposed,
  exposedItems,
  findActiveContainerForType,
  describeOrderBlock,
  drainSlots,
  clickItem,
  useHint,
  shakeBoard,
  useUndo,
  completeOrder,
  revive,
  recoverSystemSoftLock,
  getWaitingTypeCounts,
};
