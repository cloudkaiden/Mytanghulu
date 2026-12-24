'use strict';

// [2026/12/16] 糖葫芦圆锅物理
// 原模型：矩形卡牌按 z 遮挡，带问号暗牌，位置是静态归一化矩形。
// 新模型：pot-physics 使用圆锅内的水果刚体，重力、锅壁和水果间碰撞决定堆叠。
// [2026/12/16] 俯视锅重力轴修正
// 原行为：重力加在屏幕 Y 轴，水果向屏幕下方滚动，呈现侧视锅效果。
// 改动：X 向右、Y 向屏幕下、Z 向屏幕内；重力只加 +Z。锅底为 z=0，
//       水果中心在 z<0 的锅内空间下落，z 越小越靠近镜头并决定俯视遮挡。
// 影响：物理积分、三维碰撞、颠锅、复活、撤销快照、渲染排序和命中排序。
// 边界：轻量2.5D球体近似，不模拟水果形变、流体或完整3D刚体转动；不引入外部物理引擎。

const { makeRandom } = require('./rng');
const theme = require('../theme');

const POT = Object.freeze({
  cx: 0.5,
  cy: 0.5,
  radius: 0.465,
  gravityAxis: 'z',
  floorZ: 0,
  gravity: 1.65,
  restitution: 0.08,
  wallRestitution: 0.12,
  floorRestitution: 0.06,
  friction: 0.985,
  positionCorrection: 0.82,
});

function bodyOf(item) {
  if (!item.potBody) {
    item.potBody = {
      x: item.x + item.w / 2,
      y: item.y + item.h / 2,
      z: -Math.min(item.w, item.h) / 2,
      vx: 0,
      vy: 0,
      vz: 0,
      angle: item.rotation || 0,
      angularVelocity: 0,
      radius: Math.min(item.w, item.h) / 2,
      active: item.status === 'pile',
    };
  }
  return item.potBody;
}

function viewScale(body) {
  // [2026/12/16] 显示、点击和刚体共用半径。
  // 俯视只通过阴影表现高度，不再在 Z 轴抬起时放大命中圆，避免看到的大小与碰撞体不一致。
  return 1;
}

function syncItem(item) {
  const body = item.potBody;
  if (!body) return;
  const visualRadius = (body.visualRadius || body.radius) * viewScale(body);
  item.x = body.x - visualRadius;
  item.y = body.y - visualRadius;
  item.w = visualRadius * 2;
  item.h = visualRadius * 2;
  item.rotation = body.angle;
  item.shape = 'circle';
}

// 俯视相机下，z 越小越靠近镜头；同高度用 id 保证绘制和命中顺序稳定。
function compareDrawOrder(a, b) {
  const za = a.potBody ? a.potBody.z : 0;
  const zb = b.potBody ? b.potBody.z : 0;
  return zb - za || a.id - b.id;
}

function compareHitOrder(a, b) {
  const za = a.potBody ? a.potBody.z : 0;
  const zb = b.potBody ? b.potBody.z : 0;
  return za - zb || b.id - a.id;
}

function isInFrontOf(a, b) {
  const za = a.potBody ? a.potBody.z : 0;
  const zb = b.potBody ? b.potBody.z : 0;
  return zb < za || (zb === za && b.id > a.id);
}

function radiusForCount(count, random) {
  // [2026/12/16] 原半径约0.032–0.036，72件在锅内又小又扁。
  // 新半径整体放大约1.55倍，并设下限；超出单层容量的部分由Z轴碰撞堆叠。
  // [2026/12/19] 196件深锅再放大一点，让最上层水果能盖住大部分锅面、下面压出4层。
  const targetAreaRatio = count > 140 ? 3.6 : (count > 90 ? 1.72 : (count > 60 ? 1.36 : 1.12));
  const base = POT.radius * Math.sqrt(targetAreaRatio / Math.max(1, count));
  // 93件时仍保持约0.055的可点半径；更多水果由Z轴堆叠承载，不缩成小点。
  return Math.max(0.054, Math.min(0.075, base)) * (0.96 + random() * 0.08);
}

// [2026/12/19] 抓大鹅式“上简下难”的抛锅分层。
// 先抛队尾最复杂订单的水果（沉到锅底），再抛中间层，最后抛最前面简单订单的水果（留最上面）。
// 这样开局看到、点到的都是简单单，越挖越深才遇到复杂混合单。
// 2026-12-19 改为 6 层非线性递进：顶层最好消、往下逐层变难，越到底层越厚、订单越交错，
// 最底层是必须靠七格托盘和颠锅周转的 6 格 4-5 种水果极限串。
const LAYER_WAVES = 6;
const LAYER_SETTLE_STEPS = 110;
const LAYER_SETTLE_ITERATIONS = 3;
const LAYER_FINAL_STEPS = 80;
// [2026/12/24] 每层分到的水果比例，与 challenge.orderQueue 的 6 段件数 27/27/48/73/72/75（共322件）对齐：
// 累计边界 27 / 54 / 102 / 175 / 247，正好落在各段订单之间，不会把某一单拆到两层；
// 前两层热身占比缩小，中后层明显变厚，形成“上手快、后段持续吃紧”的难度曲线。
const LAYER_SHARES = [0.083851, 0.083851, 0.149068, 0.226708, 0.223602, 0.232920];

function assignOrderTiers(pileItems, orderCount, layerShares) {
  // 按订单顺序累计水果数，把整锅切成从上到下 6 层：
  // tier 0 = 最上面（队首简单订单），tier 5 = 锅底（队尾复杂订单）。
  const orderTier = new Array(Math.max(1, orderCount)).fill(0);
  if (orderCount < 2) {
    return orderTier;
  }
  const sizes = new Array(orderCount).fill(0);
  let total = 0;
  pileItems.forEach(item => {
    const orderIndex = Number.isInteger(item.orderIndex)
      ? Math.min(orderCount - 1, Math.max(0, item.orderIndex))
      : 0;
    sizes[orderIndex] += 1;
    total += 1;
  });
  const bounds = [];
  let acc = 0;
  const shares = Array.isArray(layerShares) && layerShares.length === LAYER_WAVES
    ? layerShares
    : LAYER_SHARES;
  shares.forEach(share => {
    acc += share * total;
    bounds.push(acc);
  });
  let running = 0;
  for (let orderIndex = 0; orderIndex < orderCount; orderIndex += 1) {
    const middle = running + sizes[orderIndex] / 2;
    let tier = 0;
    while (tier < LAYER_WAVES - 1 && middle > bounds[tier]) {
      tier += 1;
    }
    orderTier[orderIndex] = tier;
    running += sizes[orderIndex];
  }
  return orderTier;
}

// [2026/12/24] 控件混层：把上层的一部分水果和下一层等量水果交换，让当前层混入后面订单的“干扰果”，
// 同时当前订单的一部分水果沉到下一层，逼玩家翻找和用托盘周转。
// 只交换相邻层、比例可控，整体仍是“上简下难”，不会把简单单整单埋到底。
function swapLayerItems(prepared, random, spec) {
  const ratio = Math.max(0, Math.min(1, Number(spec.ratio) || 0));
  const fromTier = Number(spec.fromTier);
  const toTier = Number(spec.toTier);
  if (!ratio || !Number.isInteger(fromTier) || !Number.isInteger(toTier) || fromTier === toTier) {
    return;
  }
  const upper = prepared.filter(entry => entry.tier === fromTier);
  const lower = prepared.filter(entry => entry.tier === toTier);
  const pairCount = Math.floor(Math.min(upper.length, lower.length) * ratio);
  if (pairCount <= 0) {
    return;
  }
  const pick = list => {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      const temp = copy[i];
      copy[i] = copy[j];
      copy[j] = temp;
    }
    return copy;
  };
  const upperPick = pick(upper);
  const lowerPick = pick(lower);
  for (let i = 0; i < pairCount; i += 1) {
    upperPick[i].tier = toTier;
    lowerPick[i].tier = fromTier;
  }
}

function applyLayerMix(prepared, mix, random) {
  if (!Array.isArray(mix)) return;
  mix.forEach(spec => {
    if (spec) swapLayerItems(prepared, random, spec);
  });
}

function initPot(game, seed) {
  const random = makeRandom(seed || 20261216);
  const pileItems = game.items.filter(item => item.status === 'pile');
  const count = pileItems.length;
  game.pot = {
    ...POT,
    seed: seed || 20261216,
    elapsed: 0,
    shakeImpulse: 0,
  };

  const orderCount = game.mode && Array.isArray(game.mode.orderQueue) ? game.mode.orderQueue.length : 0;
  const potOptions = (game.mode && game.mode.layoutOptions) || {};
  const orderTier = assignOrderTiers(pileItems, orderCount, potOptions.layerShares);

  // 第一步：先按总件数给每颗水果定好半径、朝向，并算出它属于哪一层。
  // tier 0 = 队首的简单订单（最后抛、留在最上面）；tier 越大订单越复杂、压得越深。
  const prepared = pileItems.map(item => {
    item.revealed = true;
    item.faceDown = false;
    item.shape = 'circle';
    const baseRadius = radiusForCount(count, random);
    // 整只苹果比其他水果大（potScale 1.55 左右），但仍受锅壁限制，不能因为放大而卡出盘外。
    // 上限从 0.22 放宽到 0.28，否则苹果放大后会被截断，看不出和山楂的大小差别。
    const typeConfig = theme.itemTypes[item.type];
    const radius = Math.min(
      POT.radius * 0.28,
      baseRadius * (typeConfig && typeConfig.potScale ? typeConfig.potScale : 1),
    );
    const orderIndex = Number.isInteger(item.orderIndex)
      ? Math.min(orderCount - 1, Math.max(0, item.orderIndex))
      : 0;
    return {
      item,
      radius,
      tier: orderTier[orderIndex] || 0,
      angle: (random() - 0.5) * 0.8,
      angularVelocity: (random() - 0.5) * 0.35,
    };
  });

  // [2026/12/24] 按模式配置做相邻层混层，增加当前层的干扰果和翻找成本。
  applyLayerMix(prepared, potOptions.layerMix, random);

  // 第二步：从最难的一层（tier 最大）往最简单的一层抛，每层落地稳定后再抛下一层。
  for (let tier = LAYER_WAVES - 1; tier >= 0; tier -= 1) {
    const wave = prepared.filter(entry => entry.tier === tier);
    if (!wave.length) continue;
    let topZ = null;
    activeBodies(game).forEach(({ body }) => {
      if (topZ === null || body.z < topZ) topZ = body.z;
    });
    wave.forEach((entry, index) => {
      const { item, radius } = entry;
      // [2026/12/16] X/Y 是俯视锅面，不再从屏幕上方往下掉落；
      // 水果在锅面内随机散开，从这一层最高点的上方一点点往锅底落，
      // 初始 X/Y 允许重叠，由三维球体碰撞自然铺开。
      const angle = random() * Math.PI * 2;
      const spread = Math.sqrt(random()) * POT.radius * 0.7;
      const x = POT.cx + Math.cos(angle) * spread;
      const y = POT.cy + Math.sin(angle) * spread;
      const baseZ = topZ === null ? -0.16 : topZ - 0.12;
      const body = {
        x,
        y,
        z: baseZ - (index % 10) * 0.022 - Math.floor(index / 10) * 0.008,
        vx: (random() - 0.5) * 0.08,
        vy: (random() - 0.5) * 0.08,
        vz: 0,
        angle: entry.angle,
        angularVelocity: entry.angularVelocity,
        radius,
        // 与刚体同半径：素材透明画布内的主体约占78%，绘制时再按画布补偿，
        // 最终可见果肉、点击圆和碰撞圆保持一致，不额外放大判定。
        visualRadius: radius,
        active: true,
      };
      item.potBody = body;
      syncItem(item);
    });
    for (let stepIndex = 0; stepIndex < LAYER_SETTLE_STEPS; stepIndex += 1) {
      step(game, 1 / 60, LAYER_SETTLE_ITERATIONS);
    }
  }

  // 进入界面前把残余速度也稳下来，避免开局水果自己还在动。
  for (let i = 0; i < LAYER_FINAL_STEPS; i += 1) {
    step(game, 1 / 60, 5);
  }
  return game.pot;
}

function activeBodies(game) {
  return game.items.filter(item => item.status === 'pile' && item.potBody).map(item => ({ item, body: item.potBody }));
}

function solvePair(a, b) {
  // [2026/12/16] 碰撞法向量包含 Z，上方水果可以被下方水果托住。
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const minDistance = a.radius + b.radius;
  const distanceSq = dx * dx + dy * dy + dz * dz;
  if (distanceSq >= minDistance * minDistance) return;

  let distance = Math.sqrt(distanceSq);
  let nx = 1;
  let ny = 0;
  let nz = 0;
  if (distance > 0.000001) {
    nx = dx / distance;
    ny = dy / distance;
    nz = dz / distance;
  } else {
    const angle = (a.angle || 0) + (b.angle || 0) + 0.37;
    nx = Math.cos(angle);
    ny = Math.sin(angle);
    distance = 0;
  }

  const overlap = minDistance - distance;
  const massA = a.radius * a.radius;
  const massB = b.radius * b.radius;
  const totalMass = massA + massB;
  const correction = overlap * POT.positionCorrection;
  const shareA = correction * (massB / totalMass);
  const shareB = correction * (massA / totalMass);
  a.x -= nx * shareA;
  a.y -= ny * shareA;
  a.z -= nz * shareA;
  b.x += nx * shareB;
  b.y += ny * shareB;
  b.z += nz * shareB;

  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const rvz = b.vz - a.vz;
  const normalVelocity = rvx * nx + rvy * ny + rvz * nz;
  if (normalVelocity > 0) return;

  const impulse = -(1 + POT.restitution) * normalVelocity / (1 / massA + 1 / massB);
  const ix = impulse * nx;
  const iy = impulse * ny;
  const iz = impulse * nz;
  a.vx -= ix / massA;
  a.vy -= iy / massA;
  a.vz -= iz / massA;
  b.vx += ix / massB;
  b.vy += iy / massB;
  b.vz += iz / massB;

  // X/Y 很轻的切向阻尼，避免水果像冰球一样长期旋转滑动；Z 由锅底接触单独处理。
  a.vx *= POT.friction;
  a.vy *= POT.friction;
  b.vx *= POT.friction;
  b.vy *= POT.friction;
  a.angularVelocity += (rvx * -ny + rvy * nx) * 0.002;
  b.angularVelocity -= (rvx * -ny + rvy * nx) * 0.002;
}

function solveWall(body) {
  const dx = body.x - POT.cx;
  const dy = body.y - POT.cy;
  const maxDistance = POT.radius - body.radius;
  const distance = Math.sqrt(dx * dx + dy * dy);
  if (distance <= maxDistance || distance < 0.000001) return;

  const nx = dx / distance;
  const ny = dy / distance;
  body.x = POT.cx + nx * maxDistance;
  body.y = POT.cy + ny * maxDistance;
  const outwardVelocity = body.vx * nx + body.vy * ny;
  if (outwardVelocity > 0) {
    body.vx -= (1 + POT.wallRestitution) * outwardVelocity * nx;
    body.vy -= (1 + POT.wallRestitution) * outwardVelocity * ny;
    body.angularVelocity += outwardVelocity * 0.08;
  }
  body.vx *= 0.985;
  body.vy *= 0.985;
}

function solveFloor(body) {
  // 锅底是 z=0 的平面，静止球心为 z=-radius；z < -radius 是在空中，
  // 只有向 +Z 穿越 z=-radius 才是撞地，不能把空中水果瞬移到锅底。
  const floorCenterZ = POT.floorZ - body.radius;
  if (body.z >= floorCenterZ) {
    if (body.z > floorCenterZ) body.z = floorCenterZ;
    if (body.vz > 0) {
      body.vz = body.vz < 0.09 ? 0 : -body.vz * POT.floorRestitution;
    }
    // 接触锅底时增加平面阻尼，避免水果长期绕锅滑行。
    body.vx *= 0.9;
    body.vy *= 0.9;
    body.angularVelocity *= 0.92;
  }
}

function step(game, deltaSeconds, iterations) {
  if (!game || !game.pot || game.picking !== 'pot-physics') return;
  const dt = Math.min(1 / 30, Math.max(0, deltaSeconds || 0));
  if (dt === 0) return;
  const pairs = activeBodies(game);
  const solverIterations = iterations || 4;

  pairs.forEach(({ body }) => {
    // 俯视锅：屏幕 Y 没有重力，+Z 才是向屏幕内、朝向锅底的重力。
    body.vz += POT.gravity * dt;
    const damping = Math.pow(0.982, dt * 60);
    body.vx *= damping;
    body.vy *= damping;
    body.vz *= damping;
    const speed = Math.sqrt(body.vx * body.vx + body.vy * body.vy + body.vz * body.vz);
    const maxSpeed = 1.8;
    if (speed > maxSpeed) {
      body.vx = body.vx / speed * maxSpeed;
      body.vy = body.vy / speed * maxSpeed;
      body.vz = body.vz / speed * maxSpeed;
    }
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    body.z += body.vz * dt;
    body.angle += body.angularVelocity * dt;
    body.angularVelocity *= Math.pow(0.96, dt * 60);
  });

  for (let iteration = 0; iteration < solverIterations; iteration += 1) {
    for (let i = 0; i < pairs.length; i += 1) {
      for (let j = i + 1; j < pairs.length; j += 1) {
        solvePair(pairs[i].body, pairs[j].body);
      }
    }
    pairs.forEach(({ body }) => {
      solveWall(body);
      solveFloor(body);
    });
  }

  pairs.forEach(({ item }) => syncItem(item));
  game.pot.elapsed += dt;
}

function update(game, deltaSeconds) {
  if (!game || game.phase !== 'playing') return;
  // 切后台或长帧后不一次推进几十毫秒以上，避免水果隧穿和突然弹飞。
  step(game, Math.min(1 / 30, deltaSeconds || 0), 4);
}

function shake(game, seed) {
  if (!game || !game.pot) return;
  const random = makeRandom(seed || Date.now());
  const bodies = activeBodies(game);
  if (!bodies.length) {
    game.pot.shakeImpulse = 1;
    return;
  }
  // 先给整锅水果一个明显的抛锅冲量，让每颗水果都晃起来。
  bodies.forEach(({ body }) => {
    const angle = random() * Math.PI * 2;
    const force = 0.45 + random() * 0.55;
    body.vx += Math.cos(angle) * force;
    body.vy += Math.sin(angle) * force;
    body.vz -= 0.9 + random() * 0.8;
    body.angularVelocity += (random() - 0.5) * 4.2;
  });

  // [2026/12/24] 颠锅效果增强：原来只微调最上面 6 颗的 z，玩家看起来像没动。
  // 现在把最靠上的 140 颗水果的位置/层次整体洗牌，像真的颠了一下锅：
  // 锅面水果的次序会明显变化，也可能把下面几层的果翻到上面来。
  // 只交换已经存在的水果位置，水果类型和订单数量不变，所有能看见的水果都能点，逻辑上仍然可解。
  const topCount = Math.min(bodies.length, 140);
  const tops = bodies.slice().sort((a, b) => a.body.z - b.body.z).slice(0, topCount);
  if (tops.length > 1) {
    const spots = tops.map(({ body }) => ({ x: body.x, y: body.y, z: body.z }));
    for (let i = spots.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      const temp = spots[i];
      spots[i] = spots[j];
      spots[j] = temp;
    }
    // 再整体轮转一格，保证每颗参与颠锅的水果都真的换了位置，不会因随机巧合看起来没动。
    spots.push(spots.shift());
    tops.forEach(({ item, body }, index) => {
      const spot = spots[index];
      body.x = spot.x;
      body.y = spot.y;
      body.z = spot.z;
      body.angle += (random() - 0.5) * 0.8;
      syncItem(item);
    });
  }
  game.pot.shakeImpulse = 1;
}

function returnItems(game, ids, seed) {
  const random = makeRandom(seed || Date.now());
  // 深锅堆得很高，放回锅里的水果要落在当前最高的水果上方，不然会被压在锅底看不见。
  const returningIds = new Set(ids);
  let topZ = null;
  activeBodies(game).forEach(({ item, body }) => {
    if (returningIds.has(item.id)) return;
    if (topZ === null || body.z < topZ) topZ = body.z;
  });
  ids.forEach((id, index) => {
    const item = game.items[id];
    if (!item) return;
    const body = bodyOf(item);
    const angle = random() * Math.PI * 2;
    const distance = random() * 0.18;
    body.x = POT.cx + Math.cos(angle) * distance;
    body.y = POT.cy + Math.sin(angle) * distance;
    body.z = (topZ === null ? -0.2 : topZ - 0.12) - index * 0.02 - random() * 0.08;
    body.vx = (random() - 0.5) * 0.32;
    body.vy = (random() - 0.5) * 0.32;
    body.vz = 0;
    body.angle = random() * Math.PI;
    body.angularVelocity = (random() - 0.5) * 2;
    item.status = 'pile';
    item.revealed = true;
    syncItem(item);
  });
}

function snapshot(game) {
  if (!game || game.picking !== 'pot-physics') return null;
  return game.items.map(item => {
    const body = item.potBody;
    return body ? {
      x: body.x,
      y: body.y,
      z: body.z,
      vx: body.vx,
      vy: body.vy,
      vz: body.vz,
      angle: body.angle,
      angularVelocity: body.angularVelocity,
      radius: body.radius,
      visualRadius: body.visualRadius,
    } : null;
  });
}

function restore(game, states) {
  if (!states) return;
  states.forEach((state, id) => {
    const item = game.items[id];
    if (!state || !item) return;
    item.potBody = { ...state, active: item.status === 'pile' };
    syncItem(item);
  });
}

module.exports = {
  POT,
  initPot,
  step,
  update,
  shake,
  returnItems,
  snapshot,
  restore,
  syncItem,
  viewScale,
  compareDrawOrder,
  compareHitOrder,
  isInFrontOf,
  activeBodies,
};
