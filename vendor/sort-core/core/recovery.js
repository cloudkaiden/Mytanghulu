'use strict';

// [CHG-20261216-02 | 2026-12-16 | 第二批：订单一致性与系统软锁恢复]
// 这里处理“数据损坏/队列断档/没有可点物品”等系统异常，不处理七格被合法占满的失败。
// 正常容器完成后 filled === capacity 且已离开 active/pending，绝不能重新加入队列。
function repairOrderQueues(game) {
  if (game.rule !== 'container') {
    return { repaired: false, reasons: [] };
  }

  const reasons = [];
  const activeCount = game.mode.activeContainersPerChannel;
  Object.keys(game.active).forEach(channel => {
    const active = game.active[channel];
    const pending = game.pending[channel];
    const queues = active.concat(pending);
    const seen = new Set();
    const duplicate = queues.some(id => {
      if (seen.has(id)) return true;
      seen.add(id);
      return false;
    });
    const invalidReference = queues.some(id => {
      const container = game.containers[id];
      return !container || container.channel !== channel || container.filled >= container.capacity;
    });

    const expected = Object.keys(game.containers)
      .map(id => game.containers[id])
      .filter(container => (
        container.channel === channel
        && container.filled < container.capacity
        && container.status !== 'done'
      ))
      .sort((a, b) => String(a.id).localeCompare(String(b.id), undefined, { numeric: true }))
      .map(container => container.id);
    const missing = expected.some(id => !seen.has(id));

    if (!duplicate && !invalidReference && !missing) {
      return;
    }

    if (duplicate) reasons.push(`${channel}:duplicate`);
    if (invalidReference) reasons.push(`${channel}:invalid-reference`);
    if (missing) reasons.push(`${channel}:missing`);

    // 保留仍合法的当前单及其先后顺序，再把缺失订单按原始 c0/c1... 顺序补到后续。
    const validActive = active.filter((id, index, list) => {
      const container = game.containers[id];
      return index === list.indexOf(id)
        && container
        && container.channel === channel
        && container.filled < container.capacity;
    });
    const retained = new Set(validActive);
    const validPending = pending.filter((id, index, list) => {
      const container = game.containers[id];
      if (index !== list.indexOf(id) || retained.has(id)) return false;
      if (!container || container.channel !== channel || container.filled >= container.capacity) return false;
      retained.add(id);
      return true;
    });
    expected.forEach(id => {
      if (!retained.has(id)) validPending.push(id);
    });

    game.active[channel] = validActive.slice(0, activeCount);
    const movedToActive = validPending.splice(0, Math.max(0, activeCount - game.active[channel].length));
    game.active[channel] = game.active[channel].concat(movedToActive);
    game.pending[channel] = validPending;
  });

  return { repaired: reasons.length > 0, reasons };
}

function hasAnyVisibleMove(game, pickingApi, isExposed) {
  if (game.phase !== 'playing') {
    return true;
  }
  const pileItems = game.items.filter(item => item.status === 'pile');
  // CHG-20261216-02：没有场上牌不等于“有可拿动作”，但也绝不能按无牌软锁应急展开。
  // 例如七格已满、剩余物品全在槽内时，应走正常 lost，而不是系统恢复。
  if (pileItems.length === 0) {
    return true;
  }
  if (game.picking !== 'visible-region') {
    return pileItems.some(item => isExposed(game, item.id));
  }
  return pileItems.some(item => (
    item.status === 'pile'
    && item.revealed !== false
    && pickingApi.findVisiblePoint(game, item, { rows: 7, cols: 9 })
  ));
}

function diagnoseSoftLock(game, pickingApi, isExposed) {
  const order = repairOrderQueues(game);
  const noVisibleMove = !hasAnyVisibleMove(game, pickingApi, isExposed);
  return {
    repairedOrders: order.repaired,
    reasons: order.reasons.concat(noVisibleMove ? ['no-visible-move'] : []),
    noVisibleMove,
  };
}

module.exports = {
  repairOrderQueues,
  diagnoseSoftLock,
};
