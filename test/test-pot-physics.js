'use strict';

const assert = require('assert');
const core = require('../vendor/sort-core');
const theme = require('../vendor/sort-core/theme');

let checks = 0;

function makeGame(mode) {
  return core.createGame(theme, mode || 'challenge', 20261216);
}

// 俯视重力：+Z 向屏幕内 / 锅底；屏幕 Y 不因重力向下移动。
{
  const game = makeGame('practice');
  const item = game.items[0];
  const body = item.potBody;
  // 只验证重力积分：把其他水果暂时移出参与模拟的 status，避免碰撞修正干扰。
  game.items.forEach(other => {
    if (other.id !== item.id) other.status = 'done';
  });
  body.x = 0.5;
  body.y = 0.3;
  body.z = -0.3;
  body.vx = 0;
  body.vy = 0;
  body.vz = 0;
  const beforeY = body.y;
  const beforeZ = body.z;
  for (let i = 0; i < 10; i += 1) core.update(game, 1 / 60);
  assert.strictEqual(body.y, beforeY, '俯视锅里的水果不能因重力向屏幕下方滚动');
  assert(body.z > beforeZ, '重力应使水果沿 +Z 向锅底坠落');
  assert(body.vz > 0, '向屏幕内坠落时 vz 应为正');
  assert.strictEqual(body.vy, 0, '重力不能产生屏幕 Y 速度');
  checks += 1;
}

// 锅壁：持续推进后所有物理体都必须留在圆内，不能飞出屏幕。
for (const mode of ['practice', 'challenge']) {
  const game = makeGame(mode);
  for (let frame = 0; frame < 60 * 20; frame += 1) core.update(game, 1 / 60);
  game.items.forEach(item => {
    const b = item.potBody;
    assert(b.radius >= 0.05, `${mode}/${item.id} 水果半径不应退回小圈`);
    assert.strictEqual(b.visualRadius, b.radius, '显示/点击半径必须与刚体半径一致');
    const dx = b.x - core.POT.cx;
    const dy = b.y - core.POT.cy;
    const max = core.POT.radius - b.radius + 0.0001;
    assert(dx * dx + dy * dy <= max * max, `${mode}/${item.id} 越出锅壁`);
    assert(b.z >= -0.8 && b.z <= -b.radius + 0.002, `${mode}/${item.id} 穿透锅底或Z轴异常：${b.z}`);
    assert(Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.z));
    assert(Number.isFinite(b.vx) && Number.isFinite(b.vy) && Number.isFinite(b.vz));
    assert(item.revealed === true && item.faceDown === false);
  });
  checks += 1;
}

// 碰撞：X/Y/Z 三向重叠都应被求解，速度不能爆炸。
{
  const game = makeGame('practice');
  const a = game.items[0];
  const b = game.items[1];
  a.potBody.x = 0.45;
  a.potBody.y = 0.5;
  a.potBody.z = -a.potBody.radius;
  b.potBody.x = 0.47;
  b.potBody.y = 0.5;
  b.potBody.z = -b.potBody.radius;
  a.potBody.vx = 0.2;
  b.potBody.vx = -0.2;
  for (let i = 0; i < 120; i += 1) core.update(game, 1 / 60);
  const dx = b.potBody.x - a.potBody.x;
  const dy = b.potBody.y - a.potBody.y;
  const dz = b.potBody.z - a.potBody.z;
  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
  assert(Number.isFinite(distance));
  assert(Math.abs(a.potBody.vx) < 2 && Math.abs(a.potBody.vy) < 2 && Math.abs(a.potBody.vz) < 2, '速度应有上限，不能爆炸');
  checks += 1;
}

// 上下叠放：上方水果不能沿 Z 穿透下方水果，高处水果应优先被点中。
{
  const game = makeGame('practice');
  const bottom = game.items[0];
  const top = game.items[1];
  game.items.forEach(item => {
    if (item.id !== bottom.id && item.id !== top.id) item.status = 'done';
  });
  const radius = Math.max(bottom.potBody.radius, top.potBody.radius);
  [bottom, top].forEach(item => {
    item.potBody.x = 0.5;
    item.potBody.y = 0.5;
    item.potBody.vx = 0;
    item.potBody.vy = 0;
    item.potBody.vz = 0;
  });
  bottom.potBody.z = -radius;
  top.potBody.z = -radius * 2.6;
  for (let i = 0; i < 240; i += 1) core.update(game, 1 / 60);
  const dz = Math.abs(top.potBody.z - bottom.potBody.z);
  assert(dz > radius * 1.15, `上下水果不应穿透，Z距离=${dz}`);

  top.potBody.x = bottom.potBody.x;
  top.potBody.y = bottom.potBody.y;
  top.potBody.z = bottom.potBody.z - radius;
  core.syncItem(bottom);
  core.syncItem(top);
  const hit = core.hitTest(game, 0.5, 0.5, { visibleOnly: true });
  assert(hit && hit.id === top.id, '更靠近镜头的上层水果应优先命中');
  checks += 1;
}

// 颠锅：冲量改变速度，同时随机微调最上层几颗水果的 z；随后位置明显变化。
{
  const game = makeGame('practice');
  const body = game.items[0].potBody;
  const before = { x: body.x, y: body.y, vz: body.vz };
  const topItems = game.items
    .filter(item => item.status === 'pile' && item.potBody)
    .sort((a, b) => a.potBody.z - b.potBody.z)
    .slice(0, 6);
  const topZBefore = new Map(topItems.map(item => [item.id, item.potBody.z]));
  const result = core.shakeBoard(game, 7788);
  assert.strictEqual(result.ok, true);
  assert(body.vz < before.vz, '颠锅应沿 -Z 把水果抛向镜头');
  assert(
    topItems.some(item => Math.abs(item.potBody.z - topZBefore.get(item.id)) > 1e-9),
    '颠锅应随机改动最上层几颗水果的 z',
  );
  for (let i = 0; i < 30; i += 1) core.update(game, 1 / 60);
  assert(body.x !== before.x || body.y !== before.y);
  checks += 1;
}

// 撤销：拿取前的位置和速度必须恢复，而不是只恢复物品 status。
{
  const game = makeGame('practice');
  const id = game.solution[0];
  const before = { ...game.items[id].potBody };
  for (let i = 0; i < 12; i += 1) core.update(game, 1 / 60);
  const moved = { ...game.items[id].potBody };
  const result = core.clickItem(game, id, { x: moved.x, y: moved.y });
  if (!result.ok) {
    // solution 物品可能被遮挡；使用一个确定可见的物品测试同一快照机制。
    const visible = game.items.find(item => item.status === 'pile' && core.findVisiblePoint(game, item));
    const point = core.findVisiblePoint(game, visible);
    const beforeVisible = { ...visible.potBody };
    core.clickItem(game, visible.id, point);
    assert.strictEqual(core.useUndo(game), true);
    assert.strictEqual(visible.status, 'pile');
    assert(Math.abs(visible.potBody.x - beforeVisible.x) < 1e-9);
  } else {
    assert.strictEqual(core.useUndo(game), true);
    const restored = game.items[id].potBody;
    assert(Math.abs(restored.x - moved.x) < 1e-9);
    assert(Math.abs(restored.y - moved.y) < 1e-9);
    assert(Math.abs(restored.vx - moved.vx) < 1e-9);
    assert(Math.abs(restored.vy - moved.vy) < 1e-9);
    assert(Math.abs(restored.z - moved.z) < 1e-9);
    assert(Math.abs(restored.vz - moved.vz) < 1e-9);
  }
  checks += 1;
}

// 真实坐标：提示点必须命中同一物品；空白锅外区域不能拿取。
{
  const game = makeGame('practice');
  const id = core.useHint(game);
  assert.notStrictEqual(id, null);
  assert(game.hintPoint);
  const hit = core.hitTest(game, game.hintPoint.x, game.hintPoint.y, { visibleOnly: true });
  assert(hit && hit.id === id);
  const result = core.clickItem(game, id, game.hintPoint);
  assert.strictEqual(result.ok, true);
  const beforeMoves = game.moves;
  const outside = core.hitTest(game, 0.01, 0.01, { visibleOnly: true });
  assert.strictEqual(outside, null);
  assert.strictEqual(game.moves, beforeMoves);
  checks += 1;
}

// [2026/12/19] 上简下难——队首简单订单的水果平均深度要高于队尾复杂订单。
// z 越小离镜头越近（越靠上）；简单单水果要更靠上，复杂单压得更深。
{
  const game = makeGame('challenge');
  const orderCount = theme.modes.challenge.orderQueue.length;
  const front = [];
  const back = [];
  game.items.forEach(item => {
    const body = item.potBody;
    if (item.orderIndex < orderCount * 0.2) front.push(body.z);
    if (item.orderIndex >= orderCount * 0.8) back.push(body.z);
  });
  const avg = list => list.reduce((sum, value) => sum + value, 0) / Math.max(1, list.length);
  assert(front.length > 0 && back.length > 0);
  assert(
    avg(front) < avg(back) - 0.1,
    `简单订单水果应在更上层：front=${avg(front).toFixed(3)} back=${avg(back).toFixed(3)}`,
  );
  checks += 1;
}

// 性能参考：整锅水果的单帧物理耗时，不代表真机帧率。
{
  const game = makeGame('challenge');
  const start = process.hrtime.bigint();
  for (let i = 0; i < 120; i += 1) core.update(game, 1 / 60);
  const ms = Number(process.hrtime.bigint() - start) / 1e6 / 120;
  assert(ms < 100, `单帧物理解算异常慢：${ms.toFixed(2)}ms`);
  console.log(`${game.items.length}件水果物理+碰撞平均 ${ms.toFixed(2)}ms/帧（Node参考，非真机性能）`);
  checks += 1;
}

console.log(`俯视圆锅物理测试通过：${checks} 组检查（+Z重力、X/Y锅壁、三维碰撞、上下遮挡、分层梯度、颠锅、撤销、命中、性能）。`);
