'use strict';

const core = require('../vendor/sort-core');
const theme = require('../vendor/sort-core/theme');
const { CHANNEL, MODES, REVIVE_RETURN_COUNT, ITEM_TYPES } = require('./config');
const services = require('./services');
const { createSkewerAnimator, pointOnSkewer } = require('./skewer-animation');
const { createCustomerShow, customerForOrder, orderIndex } = require('./customers');

// [CHG-20261216-01 | 2026-12-16 | 第一批：统一触摸防穿透]
// 原实现只过滤 30ms 内、2px 内的同点事件。抖音模拟器实测“开始挑战”后约 65ms
// 又收到同坐标 touchstart，旧规则拦不住。现与花店统一：普通补发 120ms/6px，
// 界面切换后的前段时间对同点附近事件加强防护；不同位置的快速连点不受影响。
const DUPLICATE_TOUCH_MS = 120;
// [CHG-20261216-HANDOFF02] 模拟器实测结算按钮的同点补发最晚约 366ms 才到，
// 300ms 窗外会误拿新局水果；放宽到 450ms，只限制切换后的同点近坐标事件。
const TRANSITION_TOUCH_MS = 450;
const DUPLICATE_TOUCH_DISTANCE = 6;

function createController(options) {
  const opt = options || {};
  const now = opt.now || Date.now;
  const showAd = opt.showRewardedAd || services.showRewardedAd;
  const track = opt.track || services.track;
  const loadSave = opt.loadSave || services.loadSave;
  const saveProgress = opt.saveProgress || services.saveProgress;

  const app = {
    now,
    screen: 'home',
    save: opt.save || loadSave(),
    game: null,
    startedAt: 0,
    finishedSeconds: 0,
    adPlaying: false,
    adsWatched: 0,
    toast: null,
    celebration: null,
    // 只记录最近一次非物品按钮的短暂按压，不改变点击判定和热区。
    pressedButton: null,
    ui: { hits: [] },
    touchLog: [],
    lastAcceptedTouch: null,
    lastResult: null,
    // CHG-20261216-01：返回首页/重开不再立即执行，先显示独立确认弹窗。
    confirm: null,
    transitionAt: 0,
    lastFrameAt: now(),
    skewerAnimations: [],
    // CHG-20261218-POTRIPPLE：捞起水果时留下的糖浆波纹，渲染层按时间播扩散动画。
    potRipples: [],
  };
  const animator = createSkewerAnimator({ now });
  const customerShow = createCustomerShow();

  function elapsedSeconds() {
    if (!app.game) {
      return 0;
    }
    if (app.game.phase === 'won' && app.finishedSeconds) {
      return app.finishedSeconds;
    }
    return Math.max(0, (now() - app.startedAt) / 1000);
  }

  app.elapsedSeconds = elapsedSeconds;

  function showToast(message, duration) {
    app.toast = { message, until: now() + (duration || 1500) };
  }

  function startMode(modeKey) {
    if (!MODES[modeKey]) {
      return false;
    }
    if (modeKey === 'challenge' && !app.save.practiceCompleted) {
      showToast('先完成练习串摊，再开夜市挑战');
      return false;
    }

    app.game = core.createGame(theme, modeKey);
    app.screen = 'game';
    app.startedAt = now();
    app.finishedSeconds = 0;
    app.toast = null;
    app.celebration = null;
    app.lastResult = null;
    app.lastCompletedType = null;
    app.lastCompletedRecipe = null;
    app.customerSpeech = null;
    app.confirm = null;
    animator.clear();
    app.skewerAnimations = [];
    app.potRipples = [];
    customerShow.reset();
    // CHG-20261216-01：不能清空 lastAcceptedTouch，否则开局按钮的补发事件会绕过防穿透。
    app.transitionAt = now();
    app.lastFrameAt = now();
    track('mode_start', { mode: modeKey });
    return true;
  }

  function backHome() {
    if (app.game && app.game.phase === 'playing' && app.game.moves > 0) {
      track('mode_quit', {
        mode: app.game.modeKey,
        cleared: app.game.cleared,
        moves: app.game.moves,
        seconds: Math.floor(elapsedSeconds()),
      });
    }
    app.screen = 'home';
    app.game = null;
    app.toast = null;
    app.celebration = null;
    app.confirm = null;
    app.customerSpeech = null;
    animator.clear();
    app.skewerAnimations = [];
    app.potRipples = [];
    customerShow.reset();
    app.transitionAt = now();
    app.save = loadSave();
  }

  // CHG-20261216-01：有拿取记录的进行中对局不能因误触立即丢失；
  // 零步对局、失败和胜利结算仍沿用原流程，不额外增加一次确认。
  function requestBackHome() {
    if (app.game && app.game.phase === 'playing' && app.game.moves > 0) {
      app.confirm = { type: 'backHome' };
      app.transitionAt = now();
      return;
    }
    backHome();
  }

  function requestRestart() {
    if (app.game && app.game.phase === 'playing' && app.game.moves > 0) {
      app.confirm = { type: 'restart' };
      app.transitionAt = now();
      return;
    }
    if (app.game) {
      startMode(app.game.modeKey);
    }
  }

  function cancelConfirm() {
    app.confirm = null;
    app.transitionAt = now();
  }

  function acceptConfirm() {
    const type = app.confirm && app.confirm.type;
    app.confirm = null;
    if (type === 'backHome') {
      backHome();
    } else if (type === 'restart' && app.game) {
      startMode(app.game.modeKey);
    }
  }

  function completeMode() {
    app.finishedSeconds = Math.max(0.1, (now() - app.startedAt) / 1000);
    const game = app.game;
    app.save = saveProgress(game.modeKey, {
      seconds: app.finishedSeconds,
      moves: game.moves,
      skewers: game.completedContainers,
    });
    track('mode_complete', {
      mode: game.modeKey,
      seconds: Math.floor(app.finishedSeconds),
      moves: game.moves,
      skewers: game.completedContainers,
      hints: game.hintsUsed,
      undos: game.undosUsed,
      revives: game.revivesUsed,
    });
  }

  function failMode() {
    const game = app.game;
    track('mode_fail', {
      mode: game.modeKey,
      cleared: game.cleared,
      moves: game.moves,
      seconds: Math.floor(elapsedSeconds()),
    });
  }

  function capturePickPresentation(itemId, clickPoint) {
    const item = app.game && app.game.items[itemId];
    const hit = (app.ui.hits || []).find(entry => entry.action === 'item' && entry.payload === itemId);
    const board = app.boardRect;
    let from = hit && hit.center ? { ...hit.center } : null;
    if (board && clickPoint && Number.isFinite(clickPoint.x)) {
      from = { x: board.x + clickPoint.x * board.w, y: board.y + clickPoint.y * board.h };
    } else if (!from && hit) {
      from = { x: hit.x + hit.w / 2, y: hit.y + hit.h / 2 };
    }
    return {
      itemId,
      type: item ? item.type : null,
      from,
      itemCenter: item ? { x: item.x + item.w / 2, y: item.y + item.h / 2 } : null,
      slotsBefore: app.game.slots.slice(),
      activeBefore: app.game.active[CHANNEL].slice(),
      containersBefore: Object.keys(app.game.containers).reduce((result, id) => {
        result[id] = app.game.containers[id].filled;
        return result;
      }, {}),
      targets: app.skewerTargets || {},
      slotRects: app.slotRects || [],
    };
  }

  function buildSkewerEvents(snapshot) {
    const game = app.game;
    if (!snapshot || !snapshot.from) return [];
    const events = [];
    const consumedIds = new Set();
    const drains = game.lastDrain || [];

    drains.forEach((done, index) => {
      if (consumedIds.has(done.itemId)) return;
      consumedIds.add(done.itemId);
      const target = snapshot.targets[done.containerId];
      const container = game.containers[done.containerId];
      if (!target || !container) return;
      const isNewFruit = done.itemId === snapshot.itemId;
      // 以点击前 slots 顺序为准；连续消耗时内核的实时 splice 下标会变化。
      const trayIndex = snapshot.slotsBefore.indexOf(done.itemId);
      const tray = snapshot.slotRects[trayIndex];
      events.push({
        itemId: done.itemId,
        type: isNewFruit ? 'pot-to-skewer' : 'tray-to-skewer',
        from: !isNewFruit && tray ? { x: tray.x, y: tray.y } : snapshot.from,
        to: pointOnSkewer(target, done.slotIndex, container.units || container.capacity, done.units || 1),
        containerId: done.containerId,
        slotIndex: done.slotIndex,
        units: done.units || 1,
        totalUnits: container.units || container.capacity,
        target: target ? { ...target } : null,
        delay: index * 55,
      });
    });

    if (!consumedIds.has(snapshot.itemId) && game.items[snapshot.itemId].status === 'slot') {
      const slotIndex = game.slots.indexOf(snapshot.itemId);
      const slot = app.slotRects[slotIndex];
      if (slot) {
        events.push({
          itemId: snapshot.itemId,
          type: 'pot-to-tray',
          from: snapshot.from,
          to: { x: slot.x, y: slot.y },
          slotIndex,
        });
      }
    }
    return events;
  }

  function handleItem(itemId, clickPoint, presentation) {
    const game = app.game;
    const snapshot = presentation || capturePickPresentation(itemId, clickPoint);
    const result = core.clickItem(game, itemId, clickPoint);

    if (!result.ok && result.reason === 'blocked') {
      showToast(game.picking === 'pot-physics' ? '这颗被挡住了，点能看清的部分' : '这里被盖住了，请点能看清的部分');
      return result;
    }
    if (!result.ok) {
      return result;
    }

    // CHG-20261218-POTRIPPLE：成功捞起时记下玩家点中的位置，锅内糖浆就在那里泛起一圈波纹。
    // 触摸会带归一化坐标 clickPoint；没有坐标的调用就用这颗水果在锅里的位置。
    const pickedFruit = game.items[itemId];
    const rippleX = clickPoint && Number.isFinite(clickPoint.x)
      ? clickPoint.x
      : (pickedFruit && pickedFruit.potBody ? pickedFruit.potBody.x : 0.5);
    const rippleY = clickPoint && Number.isFinite(clickPoint.y)
      ? clickPoint.y
      : (pickedFruit && pickedFruit.potBody ? pickedFruit.potBody.y : 0.5);
    app.potRipples.push({ x: rippleX, y: rippleY, startedAt: now() });
    // 快速连点时最多同时保留 8 圈，旧的自动挤掉，避免数组无限变长。
    if (app.potRipples.length > 8) {
      app.potRipples.shift();
    }

    // CHG-20261219-BOTTOMUP：糖葫芦要从最下面往上串。点到的水果没被穿走、
    // 又确实有订单在等它时，提醒玩家先串哪一颗，以及乱放会占托盘。
    if (pickedFruit && pickedFruit.status === 'slot') {
      const blocked = core.describeOrderBlock(game, pickedFruit.type);
      if (blocked) {
        const nextName = ITEM_TYPES[blocked.nextType] ? ITEM_TYPES[blocked.nextType].name : '下一颗';
        showToast(`要从下往上串，先串${nextName}；放错会占托盘`, 1900);
      }
    }

    const events = buildSkewerEvents(snapshot);
    animator.start(events, now());
    app.skewerAnimations = animator.frame(now());
    app.lastResult = { ...result, animationEvents: events.map(event => ({ ...event })) };
    if (result.completed) {
      const completedEvent = events.slice().reverse().find(event => event.containerId);
      app.lastCompletedType = completedEvent ? game.items[completedEvent.itemId].type : app.lastCompletedType;
      app.lastCompletedRecipe = completedEvent && game.containers[completedEvent.containerId]
        ? game.containers[completedEvent.containerId].placements.map(entry => ({ ...entry }))
        : app.lastCompletedRecipe;
      app.celebration = { until: now() + 1000, skewers: game.completedContainers };
      showToast('一串收好啦', 850);
    }

    if (result.won) {
      completeMode();
    } else if (result.lost) {
      failMode();
    }
    return result;
  }

  function watchAdThen(callback) {
    if (app.adPlaying) {
      return;
    }
    const gameAtStart = app.game;
    app.adPlaying = true;
    showAd(() => {
      // 广告期间不能点其他按钮；这里仍核对对局，避免异步回调串局。
      if (app.game !== gameAtStart) {
        app.adPlaying = false;
        return;
      }
      app.adPlaying = false;
      app.adsWatched += 1;
      callback();
    });
  }

  function handleAction(action, payload) {
    if (app.adPlaying) {
      return;
    }

    // CHG-20261216-01：确认弹窗打开后，底层所有 action 都不再分发。
    if (app.confirm) {
      if (action === 'confirmAccept') {
        acceptConfirm();
      } else if (action === 'confirmCancel') {
        cancelConfirm();
      }
      return;
    }

    if (action === 'startMode') {
      startMode(payload);
      return;
    }
    if (action === 'goChallenge') {
      startMode('challenge');
      return;
    }
    if (action === 'backHome') {
      requestBackHome();
      return;
    }
    if (!app.game) {
      return;
    }

    const game = app.game;
    if (action === 'restart') {
      requestRestart();
      return;
    }

    // 结算弹窗出现后，只允许点弹窗自己的按钮。
    if (game.phase !== 'playing' && !['revive', 'restart', 'backHome', 'goChallenge'].includes(action)) {
      return;
    }

    if (action === 'item') {
      // CHG-20261216-02：payload 可为 { id, point }。真实触摸必须携带归一化坐标，
      // 不能再用整张未旋转矩形热区中心代替玩家实际点中的可见位置。
      if (payload && typeof payload === 'object') {
        handleItem(payload.id, payload.point);
      } else {
        handleItem(payload);
      }
      return;
    }

    if (action === 'hint') {
      watchAdThen(() => {
        const id = core.useHint(game);
        if (id === null) {
          showToast('现在没有能拿的水果');
        }
      });
      return;
    }

    if (action === 'undo') {
      watchAdThen(() => {
        if (!core.useUndo(game)) {
          showToast('还没有可以撤销的拿取');
        } else {
          animator.clear();
          app.skewerAnimations = [];
        }
      });
      return;
    }

    if (action === 'shake') {
      const result = core.shakeBoard(game, now() + game.moves * 97);
      if (!result.ok) {
        showToast('本局颠锅次数用完了');
      } else {
        track('mode_shake', {
          mode: game.modeKey,
          used: result.used,
          cleared: game.cleared,
        });
        showToast(`颠锅完成，还剩${result.remaining}次`);
      }
      return;
    }

    if (action === 'revive') {
      if (game.phase !== 'lost') {
        return;
      }
      watchAdThen(() => {
        if (core.revive(game, REVIVE_RETURN_COUNT)) {
          animator.clear();
          app.skewerAnimations = [];
          track('mode_revive', {
            mode: game.modeKey,
            cleared: game.cleared,
            revives: game.revivesUsed,
          });
          showToast(game.picking === 'pot-physics' ? '托盘最前面的3件已放回锅里' : '托盘最前面的3件已放回牌堆');
        }
      });
    }
  }

  function updateFrame(frameNow) {
    const at = frameNow || now();
    const delta = Math.max(0, at - app.lastFrameAt) / 1000;
    app.lastFrameAt = at;
    if (app.pressedButton && at >= app.pressedButton.until) {
      app.pressedButton = null;
    }
    if (app.game) {
      if (!app.confirm && !app.adPlaying && app.game.phase === 'playing') {
        core.update(app.game, delta);
      }
      app.skewerAnimations = animator.frame(at);
      customerShow.sync(
        app.game.active[CHANNEL],
        at,
        !app.confirm && !app.adPlaying && app.game.phase === 'playing',
      );
      app.customerSpeech = customerShow.getSpeech(at);
    } else {
      app.customerSpeech = null;
    }
    // CHG-20261218-POTRIPPLE：波纹超过 700ms 就过期清掉。
    if (app.potRipples.length) {
      app.potRipples = app.potRipples.filter(ripple => at - ripple.startedAt < 700);
    }
    return app.game;
  }

  // 从最上层的热区往下找。物品按 z 从小到大绘制，所以倒序就是从上层开始。
  function tap(x, y, touchAt) {
    const at = touchAt || now();
    const record = { at, x, y, target: null };
    app.touchLog.push(record);
    if (app.touchLog.length > 30) {
      app.touchLog.shift();
    }

    const last = app.lastAcceptedTouch;
    const samePoint = last
      && Math.abs(last.x - x) <= DUPLICATE_TOUCH_DISTANCE
      && Math.abs(last.y - y) <= DUPLICATE_TOUCH_DISTANCE;
    const duplicateWindow = at - app.transitionAt < TRANSITION_TOUCH_MS
      ? TRANSITION_TOUCH_MS
      : DUPLICATE_TOUCH_MS;
    if (samePoint && at - last.at < duplicateWindow) {
      record.ignored = 'duplicate';
      return null;
    }
    app.lastAcceptedTouch = { at, x, y };

    const hits = app.ui.hits || [];
    for (let i = hits.length - 1; i >= 0; i -= 1) {
      const hit = hits[i];
      // 物品热区不参与旧矩形命中；可见区域由下方同一套旋转几何精确判定。
      if (hit.action === 'item') {
        continue;
      }
      if (x < hit.x || x > hit.x + hit.w || y < hit.y || y > hit.y + hit.h) {
        continue;
      }
      record.target = `${hit.action}:${hit.payload === null || hit.payload === undefined ? '' : hit.payload}`;
      if (hit.action !== 'item') {
        // 只保留短暂的视觉按压；动作仍在本次 touchstart 立即执行。
        app.pressedButton = {
          action: hit.action,
          payload: hit.payload === undefined ? null : hit.payload,
          until: at + 160,
        };
      }
      handleAction(hit.action, hit.payload);
      return hit;
    }

    // CHG-20261216-02：宁可返回 null，也不猜一个附近物品。点空不扣托盘、不计 invalidClicks。
    if (app.game && app.game.phase === 'playing' && (app.game.picking === 'visible-region' || app.game.picking === 'pot-physics') && app.boardRect) {
      const board = app.boardRect;
      if (x >= board.x && x <= board.x + board.w && y >= board.y && y <= board.y + board.h) {
        const point = {
          x: (x - board.x) / board.w,
          y: (y - board.y) / board.h,
        };
        const item = core.hitTest(app.game, point.x, point.y, { visibleOnly: true });
        if (item) {
          record.target = `item:${item.id}`;
          handleAction('item', { id: item.id, point });
          return { action: 'item', payload: item.id };
        }
        record.ignored = 'empty-or-covered';
      }
    }
    return null;
  }

  function getState() {
    if (!app.game) {
      return {
        screen: app.screen,
        save: app.save,
        adPlaying: app.adPlaying,
        confirm: app.confirm,
        hits: app.ui.hits,
      };
    }

    const game = app.game;
    const channel = CHANNEL;
    const at = now();
    const customerPlaying = !app.confirm && !app.adPlaying && game.phase === 'playing';
    const nextId = game.solution.find(id => game.items[id].status === 'pile');
    const nextHit = nextId === undefined ? null : app.ui.hits
      .slice()
      .reverse()
      .find(hit => hit.action === 'item' && hit.payload === nextId);
    const hintHit = game.hintId === null ? null : app.ui.hits.find(hit => (
      hit.action === 'item' && hit.payload === game.hintId && hit.visiblePoint
    ));

    return {
      screen: app.screen,
      mode: game.modeKey,
      phase: game.phase,
      rule: game.rule,
      layout: game.layout,
      slots: game.slots.length,
      maxSlots: game.maxSlots,
      cleared: game.cleared,
      total: game.items.length,
      moves: game.moves,
      invalidClicks: game.invalidClicks,
      completedContainers: game.completedContainers,
      completedGroups: game.completedGroups,
      shufflesUsed: game.shufflesUsed,
      maxShuffles: game.maxShuffles,
      revivesUsed: game.revivesUsed,
      hintsUsed: game.hintsUsed,
      undosUsed: game.undosUsed,
      active: {
        [channel]: game.active[channel].map(id => ({ id, ...game.containers[id] })),
      },
      pending: {
        [channel]: game.pending[channel].slice(),
      },
      hintId: game.hintId,
      customers: game.active[channel].map(id => ({
        orderId: id,
        ...customerForOrder(orderIndex(id)),
        waitedSeconds: customerShow.getWaitingSeconds(id, at, customerPlaying),
      })),
      customerSpeech: customerShow.getSpeech(at, customerPlaying),
      skewerAnimation: animator.getState(at),
      lastPickAnimation: app.lastResult && app.lastResult.animationEvents ? app.lastResult.animationEvents : [],
      hintTap: hintHit ? { ...hintHit.visiblePoint, id: game.hintId } : null,
      deadlockRecoveries: game.deadlockRecoveries,
      adPlaying: app.adPlaying,
      confirm: app.confirm,
      toast: app.toast && app.toast.message,
      finishedSeconds: app.finishedSeconds,
      items: game.items.map(item => ({
        id: item.id,
        type: item.type,
        status: item.status,
        revealed: item.revealed,
        pile: item.pile,
        z: item.z,
        exposed: item.status === 'pile' && core.isExposed(game, item.id),
      })),
      nextTap: nextHit && nextHit.visiblePoint ? {
        x: Math.round(nextHit.visiblePoint.x),
        y: Math.round(nextHit.visiblePoint.y),
        id: nextId,
      } : null,
      touchLog: app.touchLog.slice(-12),
      hits: app.ui.hits,
    };
  }

  // 给 IDE 坐标验收找一个“最上层确实是这张牌”的点。
  // 只返回坐标，不直接执行点击；正式玩法仍走 onTouchStart。
  function findSafeItemPoint(options) {
    if (!app.game) {
      return null;
    }
    const opt = options || {};
    const game = app.game;
    const activeTypes = [];
    Object.keys(game.active).forEach(channel => {
      game.active[channel].forEach(id => {
        const container = game.containers[id];
        const entries = container.recipe || [{ type: container.type, count: container.capacity }];
        entries.forEach(entry => {
          const delivered = container.delivered && container.delivered[entry.type]
            ? container.delivered[entry.type]
            : 0;
          if (delivered < entry.count) activeTypes.push(entry.type);
        });
      });
    });
    const hits = app.ui.hits.filter(hit => hit.action === 'item');
    const candidates = game.items
      .filter(item => item.status === 'pile' && item.revealed !== false)
      .filter(item => opt.includeWanted || !activeTypes.includes(item.type))
      .sort((a, b) => a.id - b.id);

    for (const item of candidates) {
      const hit = hits.find(entry => entry.payload === item.id);
      if (hit && hit.visiblePoint) {
        return { id: item.id, type: item.type, ...hit.visiblePoint };
      }
    }
    return null;
  }

  return {
    app,
    elapsedSeconds,
    showToast,
    startMode,
    updateFrame,
    backHome,
    handleAction,
    tap,
    getState,
    findSafeItemPoint,
  };
}

module.exports = {
  createController,
};
