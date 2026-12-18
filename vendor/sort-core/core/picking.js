'use strict';

// [CHG-20261216-02 | 2026-12-16 | 第二批：可见区域精确拾取]
// 原因：糖葫芦采用“看见局部即可找物”，旧的 8% 矩形交集锁定会让大面积可见的牌仍不能点。
// 边界：本模块只负责几何命中，不改变点击后的槽位、订单、胜负和撤销规则。
// 坐标：hitTest 使用牌板归一化坐标；hitTestScreenPoint 使用项目层传入的实际牌板矩形。
const pot = require('./pot');

function rotatePoint(x, y, rotation) {
  const angle = rotation || 0;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: x * cos + y * sin,
    y: -x * sin + y * cos,
  };
}

function roundedRectContains(localX, localY, width, height, radius) {
  const x = localX + width / 2;
  const y = localY + height / 2;
  const r = Math.max(0, Math.min(radius || 0, width / 2, height / 2));
  if (x < 0 || x > width || y < 0 || y > height) {
    return false;
  }
  if (r === 0 || (x >= r && x <= width - r) || (y >= r && y <= height - r)) {
    return true;
  }

  const cx = x < r ? r : width - r;
  const cy = y < r ? r : height - r;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

function localPointForItem(item, x, y) {
  const centerX = item.x + item.w / 2;
  const centerY = item.y + item.h / 2;
  return rotatePoint(x - centerX, y - centerY, item.rotation);
}

function itemContainsPoint(item, x, y, options) {
  if (!item || item.status !== 'pile') {
    return false;
  }
  const opt = options || {};
  const width = item.w;
  const height = item.h;
  if (x < item.x || x > item.x + width || y < item.y || y > item.y + height) {
    return false;
  }
  const local = localPointForItem(item, x, y);
  if (item.shape === 'circle') {
    const radius = Math.min(width, height) / 2;
    return local.x * local.x + local.y * local.y <= radius * radius;
  }
  const radius = opt.radiusRatio === undefined ? 0.09 : opt.radiusRatio;
  return roundedRectContains(local.x, local.y, width, height, Math.min(width, height) * radius);
}

function zoneItems(game, item) {
  return game.items.filter(other => (
    other.status === 'pile'
    && other.zone === item.zone
  ));
}

// 返回该点从最上层往下的候选。visibleOnly 时排除被更高 z 卡牌覆盖的点。
function hitTest(game, x, y, options) {
  const opt = options || {};
  const candidates = game.items.filter(item => itemContainsPoint(item, x, y, opt));
  if (game.picking === 'pot-physics') {
    // CHG-20261216-POT04：俯视锅按 Z 高度判断谁靠近镜头，不再按屏幕 Y 排序。
    candidates.sort(pot.compareHitOrder);
  } else {
    candidates.sort((a, b) => b.z - a.z || b.id - a.id);
  }

  for (const item of candidates) {
    if (!opt.visibleOnly) {
      return item;
    }
    // 只比较该点实际覆盖当前位置的更高牌。若更高牌在此处是圆角透明区域，
    // 低牌的这个点仍然可见，不能因为整张矩形相交就误锁。
    const blockers = game.picking === 'pot-physics'
      ? game.items.filter(other => other.status === 'pile')
      : zoneItems(game, item);
    const covered = blockers.some(other => {
      if (other.id === item.id || !itemContainsPoint(other, x, y, opt)) return false;
      if (game.picking === 'pot-physics') {
        return pot.isInFrontOf(item, other);
      }
      return other.z > item.z;
    });
    if (!covered) {
      return item;
    }
  }
  return null;
}

function hitTestScreenPoint(game, board, screenX, screenY, options) {
  if (!board || board.w <= 0 || board.h <= 0) {
    return null;
  }
  const x = (screenX - board.x) / board.w;
  const y = (screenY - board.y) / board.h;
  if (x < 0 || x > 1 || y < 0 || y > 1) {
    return null;
  }
  return hitTest(game, x, y, options);
}

// 为提示和自动化找一个真实可见点；不会返回卡牌被遮住的中心。
function findVisiblePoint(game, item, options) {
  if (!item || item.status !== 'pile') {
    return null;
  }
  const opt = options || {};
  const rows = opt.rows || 13;
  const cols = opt.cols || 17;
  const margin = opt.margin === undefined ? 0.08 : opt.margin;

  if (item.shape === 'circle') {
    // CHG-20261216-SIZE02：大果堆叠后可能只剩边缘月牙可见。
    // 先查圆心和两圈径向候选，再走网格，避免矩形采样漏掉窄边。
    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2;
    const radius = Math.min(item.w, item.h) / 2;
    const fractions = [0, 0.42, 0.72, 0.9];
    for (const fraction of fractions) {
      const count = fraction === 0 ? 1 : 16;
      for (let i = 0; i < count; i += 1) {
        const angle = i / count * Math.PI * 2;
        const x = cx + Math.cos(angle) * radius * fraction;
        const y = cy + Math.sin(angle) * radius * fraction;
        const hit = hitTest(game, x, y, opt);
        if (hit && hit.id === item.id) return { x, y };
      }
    }
  }

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const u = margin + (1 - margin * 2) * (col + 0.5) / cols;
      const v = margin + (1 - margin * 2) * (row + 0.5) / rows;
      const unrotatedX = -item.w / 2 + item.w * u;
      const unrotatedY = -item.h / 2 + item.h * v;
      const angle = item.rotation || 0;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const x = item.x + item.w / 2 + unrotatedX * cos - unrotatedY * sin;
      const y = item.y + item.h / 2 + unrotatedX * sin + unrotatedY * cos;
      const hit = hitTest(game, x, y, opt);
      if (hit && hit.id === item.id) {
        return { x, y };
      }
    }
  }
  return null;
}

module.exports = {
  itemContainsPoint,
  hitTest,
  hitTestScreenPoint,
  findVisiblePoint,
};
