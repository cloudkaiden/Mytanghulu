'use strict';

// [2026/12/16] 单果穿串表现状态机
// 原行为：点击后只更新槽位、filled 和圆点，水果没有从锅/托盘到竹签的过程。
// 新行为：记录真实规则结果，播放 lift -> flight -> thread -> seated 四段短动画。
// 边界：动画不决定订单、槽位、胜负和撤销；订单在点击时已由共享内核结算。
// 坐标：所有点均为 Canvas 逻辑像素；由渲染层在点击前采集锅点、托盘格和签位。

const PHASE = Object.freeze({
  LIFT: 'lift',
  FLIGHT: 'flight',
  THREAD: 'thread',
  SEATED: 'seated',
});

const TIMING = Object.freeze({
  lift: 0.075,
  flight: 0.19,
  thread: 0.105,
  seated: 0.09,
});

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function easeOutCubic(value) {
  const t = clamp01(value);
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(value) {
  const t = clamp01(value);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function pointOnSkewer(target, unitIndex, totalUnits, itemUnits) {
  // [2026/12/19] 不管这一单占 3/4/5/6 格，水果都紧挨着填满竹签顶部 3/4 的长度，
  // 底部 1/4 留给手拿。每格分到的宽度 = fruitSpan / totalUnits；
  // 苹果/梨占 2 格，落点在两格正中间，大小也是普通果的 2 倍。
  const units = itemUnits || 1;
  const span = Math.max(1, Number(target.fruitSpan) || 18);
  const unitWidth = span / Math.max(1, totalUnits);
  const along = (unitIndex + units / 2) * unitWidth;
  if (target.horizontal) {
    // 横放 = 竖串顺时针转 90°：签尖在右（tipX），往下串就是沿屏幕往左走。
    return {
      x: target.tipX - along,
      y: target.axisY,
    };
  }
  return {
    x: target.x,
    y: target.top + (target.fruitTop || 0) + along,
  };
}

function createSkewerAnimator(options) {
  const opt = options || {};
  const now = opt.now || Date.now;
  let sequences = [];
  let nextId = 1;

  function clear() {
    sequences = [];
  }

  // [2026/12/24] 切后台回来时把动画起点整体往后挪，补回被暂停的时间。
  function shift(ms) {
    const delta = Math.max(0, Number(ms) || 0);
    if (!delta) return;
    sequences.forEach(sequence => {
      sequence.startedAt += delta;
    });
  }

  function cancelItem(itemId) {
    sequences = sequences.filter(sequence => sequence.itemId !== itemId);
  }

  function start(events, startedAt) {
    const at = startedAt === undefined ? now() : startedAt;
    const incomingIds = new Set((events || []).map(event => event && event.itemId));
    // 快速连点时，同一颗托盘果可能在上一段飞行动画结束前就被订单消耗。
    // 用最新一段轨迹替换旧轨迹，避免一个果实同时绘制两次。
    sequences = sequences.filter(sequence => !incomingIds.has(sequence.itemId));
    (events || []).forEach(event => {
      if (!event || event.itemId === undefined || !event.from || !event.to) return;
      sequences.push({
        id: nextId++,
        itemId: event.itemId,
        type: event.type,
        from: { ...event.from },
        to: { ...event.to },
        slotIndex: event.slotIndex === undefined ? 0 : event.slotIndex,
        startedAt: at + (event.delay || 0),
        duration: TIMING.lift + TIMING.flight + TIMING.thread + TIMING.seated,
        phase: PHASE.LIFT,
        progress: 0,
      });
    });
  }

  function sample(sequence, at) {
    const rawElapsed = (at - sequence.startedAt) / 1000;
    const elapsed = Math.max(0, rawElapsed);
    if (rawElapsed < 0) {
      return {
        ...sequence,
        phase: PHASE.LIFT,
        phaseProgress: 0,
        elapsed: rawElapsed,
        done: false,
        x: sequence.from.x,
        y: sequence.from.y,
        scale: 1,
        alpha: 1,
        rotation: sequence.rotation || 0,
      };
    }
    const liftEnd = TIMING.lift;
    const flightEnd = liftEnd + TIMING.flight;
    const threadEnd = flightEnd + TIMING.thread;
    const duration = threadEnd + TIMING.seated;
    let phase = PHASE.LIFT;
    let phaseProgress = 0;

    if (elapsed < liftEnd) {
      phase = PHASE.LIFT;
      phaseProgress = elapsed / TIMING.lift;
    } else if (elapsed < flightEnd) {
      phase = PHASE.FLIGHT;
      phaseProgress = (elapsed - liftEnd) / TIMING.flight;
    } else if (elapsed < threadEnd) {
      phase = PHASE.THREAD;
      phaseProgress = (elapsed - flightEnd) / TIMING.thread;
    } else {
      phase = PHASE.SEATED;
      phaseProgress = clamp01((elapsed - threadEnd) / TIMING.seated);
    }

    let x = sequence.from.x;
    let y = sequence.from.y;
    let scale = 1;
    let alpha = 1;
    let rotation = sequence.rotation || 0;

    if (phase === PHASE.LIFT) {
      const t = easeOutCubic(phaseProgress);
      y -= 9 * t;
      scale = 1 + 0.12 * t;
    } else if (phase === PHASE.FLIGHT) {
      const t = easeInOutQuad(phaseProgress);
      const arc = Math.sin(Math.PI * t) * 26;
      x = sequence.from.x + (sequence.to.x - sequence.from.x) * t;
      y = sequence.from.y + (sequence.to.y - sequence.from.y) * t - arc - 9;
      scale = 1.12 - 0.22 * t;
      rotation += (sequence.type === 'tray-to-skewer' ? -0.35 : 0.2) * t;
    } else if (phase === PHASE.THREAD) {
      const t = easeOutCubic(phaseProgress);
      x = sequence.to.x;
      // 从上方签尖附近向下穿到当前果位；果位按1–6号自上而下排列。
      y = sequence.to.y - 20 * (1 - t);
      scale = 0.9 + 0.1 * t;
      alpha = 1;
    } else {
      x = sequence.to.x;
      y = sequence.to.y;
      const pulse = Math.sin(Math.PI * phaseProgress);
      scale = 1 + 0.09 * pulse;
      alpha = 1 - Math.max(0, (phaseProgress - 0.72) / 0.28) * 0.35;
    }

    return {
      ...sequence,
      phase,
      phaseProgress,
      elapsed,
      done: elapsed >= duration,
      x,
      y,
      scale,
      alpha,
      rotation,
    };
  }

  // 只返回当前仍需要单独绘制的飞行/穿入个体。
  // seated 末段很快淡出，随后订单签上的正式水果完全接管显示。
  function frame(at) {
    const time = at === undefined ? now() : at;
    const active = [];
    sequences.forEach(sequence => {
      const state = sample(sequence, time);
      if (!state.done && !(state.phase === PHASE.SEATED && state.phaseProgress > 0.72)) {
        active.push(state);
      }
    });
    sequences = sequences.filter(sequence => {
      const state = sample(sequence, time);
      return state.elapsed < 0 || !state.done;
    });
    return active;
  }

  function isItemAnimating(itemId, at) {
    const time = at === undefined ? now() : at;
    return sequences.some(sequence => {
      if (sequence.itemId !== itemId) return false;
      const state = sample(sequence, time);
      return !state.done && state.phase !== PHASE.SEATED;
    });
  }

  function getState(at) {
    const time = at === undefined ? now() : at;
    return sequences.map(sequence => {
      const state = sample(sequence, time);
      return {
        id: state.id,
        itemId: state.itemId,
        type: state.type,
        phase: state.phase,
        done: state.done,
        x: state.x,
        y: state.y,
        slotIndex: state.slotIndex,
      };
    });
  }

  return {
    start,
    frame,
    clear,
    shift,
    cancelItem,
    isItemAnimating,
    getState,
    pointOnSkewer,
  };
}

module.exports = {
  PHASE,
  TIMING,
  createSkewerAnimator,
  pointOnSkewer,
};
