'use strict';

const assert = require('assert');
const { createAdService } = require('../src/ads');
const { createController } = require('../src/controller');
const core = require('../vendor/sort-core');
const { AD_CONFIG } = require('../src/config');

let checks = 0;

function createFakeAdTT(options) {
  const opt = options || {};
  const state = {
    rewardedClose: null,
    rewardedError: null,
    rewardedLoadCalls: 0,
    rewardedShowCalls: 0,
    interstitialClose: null,
    interstitialShowCalls: 0,
    banner: null,
    bannerStyle: null,
    bannerShows: 0,
    bannerHides: 0,
  };
  const ttRef = {};
  if (opt.rewarded !== false) {
    ttRef.createRewardedVideoAd = () => ({
      onClose(cb) { state.rewardedClose = cb; },
      onError(cb) { state.rewardedError = cb; },
      onLoad() {},
      load() {
        state.rewardedLoadCalls += 1;
        return opt.loadReject ? Promise.reject({ errMsg: 'no fill' }) : Promise.resolve();
      },
      show() {
        state.rewardedShowCalls += 1;
        if (opt.showReject) return Promise.reject({ errMsg: 'not loaded' });
        return Promise.resolve();
      },
    });
  }
  if (opt.interstitial !== false) {
    ttRef.createInterstitialAd = () => ({
      onClose(cb) { state.interstitialClose = cb; },
      onError() {},
      show() {
        state.interstitialShowCalls += 1;
        return Promise.resolve();
      },
    });
  }
  if (opt.banner !== false) {
    ttRef.createBannerAd = params => {
      state.bannerStyle = params.style;
      state.banner = {
        style: params.style,
        onResize(cb) { state.bannerResize = cb; },
        onError() {},
        show() {
          state.bannerShows += 1;
          return Promise.resolve();
        },
        hide() { state.bannerHides += 1; },
      };
      return state.banner;
    };
  }
  return { ttRef, state };
}

function tick() {
  return new Promise(resolve => setTimeout(resolve, 0));
}

async function testRewardedService() {
  // 1. 没有广告位 ID / 不支持时直接放行，避免卡流程。
  {
    let reward = null;
    const ads = createAdService({ tt: {}, config: { rewardVideoId: '' }, track: () => {} });
    const started = ads.showRewarded({ kind: 'revive', onReward(info) { reward = info; } });
    assert.strictEqual(started, true);
    assert(reward && reward.fallback === true, '无广告位 ID 时应直接放行');
    checks += 1;
  }

  // 2. 只有 isEnded=true 才发奖励；中途关闭返回取消。
  {
    const fake = createFakeAdTT();
    const events = [];
    const ads = createAdService({
      tt: fake.ttRef,
      config: { rewardVideoId: 'unit-reward' },
      track: name => events.push(name),
    });
    ads.preload();
    let rewarded = 0;
    let cancelled = 0;
    ads.showRewarded({ kind: 'hint', onReward() { rewarded += 1; }, onCancel() { cancelled += 1; } });
    fake.state.rewardedClose({ isEnded: false });
    assert.strictEqual(rewarded, 0, '中途关闭不能发奖励');
    assert.strictEqual(cancelled, 1);

    ads.showRewarded({ kind: 'hint', onReward() { rewarded += 1; } });
    fake.state.rewardedClose({ isEnded: true });
    assert.strictEqual(rewarded, 1, '完整看完才发奖励');
    assert(events.includes('ad_reward_grant'));
    checks += 1;
  }

  // 3. show 失败后自动 load 再试；仍然失败则放行一次。
  {
    const fake = createFakeAdTT({ showReject: true, loadReject: true });
    const ads = createAdService({
      tt: fake.ttRef,
      config: { rewardVideoId: 'unit-reward' },
      track: () => {},
    });
    let reward = null;
    ads.showRewarded({ kind: 'revive', onReward(info) { reward = info; } });
    await tick();
    await tick();
    assert(reward && reward.fallback === true, '广告拉取失败时应直接放行一次');
    checks += 1;
  }

  // 4. 插屏频控 + 本会话上限。
  {
    const fake = createFakeAdTT();
    let clock = 1000000;
    const ads = createAdService({
      tt: fake.ttRef,
      config: { interstitialId: 'unit-inter', interstitialMinIntervalMs: 60000, interstitialMaxPerSession: 2 },
      now: () => clock,
      track: () => {},
    });
    assert.strictEqual(ads.showInterstitial({ trigger: 't1' }), true);
    assert.strictEqual(ads.showInterstitial({ trigger: 't2' }), false, '间隔不足应跳过');
    clock += 61000;
    assert.strictEqual(ads.showInterstitial({ trigger: 't3' }), true);
    clock += 61000;
    assert.strictEqual(ads.showInterstitial({ trigger: 't4' }), false, '达到会话上限应跳过');
    assert.strictEqual(fake.state.interstitialShowCalls, 2);
    checks += 1;
  }

  // 5. Banner 创建、显示、隐藏和尺寸回调更新位置。
  {
    const fake = createFakeAdTT();
    const ads = createAdService({
      tt: fake.ttRef,
      config: { bannerId: 'unit-banner', bannerReserveHeight: 62 },
      layout: { width: 393, height: 852, safeBottom: 8 },
      track: () => {},
    });
    assert.strictEqual(ads.isBannerEnabled(), true);
    assert.strictEqual(ads.showBanner(), true);
    await tick();
    assert.strictEqual(fake.state.bannerShows, 1);
    assert(fake.state.bannerStyle.width >= 300, '竖屏 Banner 宽度应不小于 300');
    assert.strictEqual(fake.state.bannerStyle.top, 852 - 8 - 62);
    fake.state.bannerResize({ width: 300, height: 80 });
    assert.strictEqual(fake.state.banner.style.height, 80);
    assert.strictEqual(fake.state.banner.style.top, 852 - 8 - 80 - 2);
    ads.hideBanner();
    assert.strictEqual(fake.state.bannerHides, 1);
    checks += 1;
  }
}

function createFakeAds(mode) {
  const calls = [];
  return {
    calls,
    isBannerEnabled() { return true; },
    showBanner() { calls.push('banner:show'); return true; },
    hideBanner() { calls.push('banner:hide'); },
    showInterstitial(payload) { calls.push(`interstitial:${payload && payload.trigger}`); return true; },
    showRewarded(request) {
      calls.push(`reward:${request.kind}`);
      if (mode === 'grant') {
        request.onReward({ fallback: false });
      } else if (mode === 'cancel') {
        request.onCancel();
      } else if (mode === 'fallback') {
        request.onReward({ fallback: true });
      }
      return true;
    },
  };
}

function createHarness(options) {
  const opt = options || {};
  let clock = 100000;
  const storage = {
    practiceCompleted: Boolean(opt.practiceCompleted),
    best: {},
    gamesFinished: opt.gamesFinished || 0,
    challengeHintSeen: Boolean(opt.challengeHintSeen),
  };
  const events = [];
  const audioCalls = [];
  const audio = opt.audio || {
    enabled: true,
    play(name) { audioCalls.push(name); },
    pauseAll() { audioCalls.push('pauseAll'); },
    setEnabled(on) { this.enabled = Boolean(on); audioCalls.push(`enabled:${on}`); },
  };
  const settingsCalls = [];
  let cleared = 0;
  const controller = createController({
    now: () => clock,
    save: Object.assign({}, storage),
    loadSave: () => Object.assign({}, storage),
    saveProgress: (modeKey, result) => {
      storage.practiceCompleted = storage.practiceCompleted || modeKey === 'practice';
      storage.best[modeKey] = { bestSeconds: result.seconds, moves: result.moves, skewers: result.skewers };
      return Object.assign({}, storage);
    },
    saveSettings: patch => {
      settingsCalls.push(patch);
      storage.settings = Object.assign({}, storage.settings, patch);
      return Object.assign({}, storage);
    },
    clearSave: () => {
      cleared += 1;
      storage.practiceCompleted = false;
      storage.best = {};
      return { practiceCompleted: false, best: {}, gamesFinished: 0, challengeHintSeen: false };
    },
    markGameEnded: () => {
      storage.gamesFinished = Math.max(0, Number(storage.gamesFinished) || 0) + 1;
      return Object.assign({}, storage);
    },
    markChallengeHintSeen: () => {
      storage.challengeHintSeen = true;
      return Object.assign({}, storage);
    },
    track: (name, params) => events.push({ name, params: params || {} }),
    ads: opt.ads || null,
    audio,
    share: opt.share,
  });
  return {
    controller,
    app: controller.app,
    audio,
    audioCalls,
    settingsCalls,
    events,
    storage,
    get cleared() { return cleared; },
    advance(ms) { clock += ms; },
  };
}

function fillSlots(game) {
  while (game.slots.length < game.maxSlots) {
    const item = game.items.find(entry => entry.status === 'pile');
    if (!item) break;
    item.status = 'slot';
    game.slots.push(item.id);
  }
}

async function testControllerAds() {
  // 1. [2026/12/24] 库存为 0 时看广告：奖励发到道具栏对应位置并加数量，不直接消耗订单。
  {
    const ads = createFakeAds('grant');
    const t = createHarness({ ads });
    t.controller.startMode('practice');
    const game = t.app.game;
    t.app.toolStock.completeOrder = 0;
    t.controller.handleAction('completeOrder');
    assert.strictEqual(t.app.adRewards.completes, 1);
    assert.strictEqual(t.app.toolStock.completeOrder, 1, '看广告后完成订单道具应发到道具栏');
    assert.strictEqual(game.completesUsed, 0, '发到道具栏不等于立刻使用');
    assert(ads.calls.includes('reward:completeOrder'));
    checks += 1;
  }
  {
    const ads = createFakeAds('cancel');
    const t = createHarness({ ads });
    t.controller.startMode('practice');
    t.app.toolStock.completeOrder = 0;
    t.controller.handleAction('completeOrder');
    assert.strictEqual(t.app.adRewards.completes, 0);
    assert.strictEqual(t.app.toolStock.completeOrder, 0, '中途关闭广告不能发放道具');
    assert(ads.calls.includes('reward:completeOrder'));
    assert(/完整看完/.test(t.app.toast.message));
    checks += 1;
  }

  // 2. 撤销道具有库存时拖动使用；库存为 0 时看广告发到道具栏，不自动撤销。
  {
    const ads = createFakeAds('grant');
    const t = createHarness({ ads });
    t.controller.startMode('practice');
    const game = t.app.game;
    const stray = game.items.find(item => item.status === 'pile');
    stray.status = 'slot';
    game.slots.push(stray.id);
    game.moves = 1;
    t.app.toolStock.undo = 0;
    t.controller.handleAction('undo');
    assert.strictEqual(t.app.adRewards.undos, 1);
    assert.strictEqual(t.app.toolStock.undo, 1, '看广告后撤销道具应发到道具栏');
    assert.strictEqual(stray.status, 'slot', '发到道具栏后要等玩家拖动使用');
    assert(ads.calls.includes('reward:undo'));
    assert.strictEqual(core.useUndo(game, stray.id), true);
    assert.strictEqual(game.moves, 0);
    assert.strictEqual(stray.status, 'pile');
    checks += 1;
  }

  // 3. 颠锅免费次数用完后看广告加一次上限。
  {
    const ads = createFakeAds('grant');
    const t = createHarness({ ads, practiceCompleted: true });
    t.controller.startMode('challenge');
    const game = t.app.game;
    game.shufflesUsed = game.maxShuffles;
    const beforeMax = game.maxShuffles;
    t.controller.handleAction('shake');
    assert.strictEqual(game.maxShuffles, beforeMax + 1);
    assert.strictEqual(game.shufflesUsed, beforeMax + 1);
    assert.strictEqual(t.app.adRewards.shakes, 1);
    assert(ads.calls.includes('reward:shake'));
    checks += 1;
  }

  // 4. 复活：1 次免费 + 2 次广告，超过后提示用完。
  {
    const ads = createFakeAds('grant');
    const t = createHarness({ ads, practiceCompleted: true });
    t.controller.startMode('challenge');
    const game = t.app.game;
    fillSlots(game);
    game.phase = 'lost';
    t.controller.handleAction('revive');
    assert.strictEqual(game.phase, 'playing');
    assert.strictEqual(game.revivesUsed, 1, '第一次免费复活');

    fillSlots(game);
    game.phase = 'lost';
    t.controller.handleAction('revive');
    assert.strictEqual(game.phase, 'playing');
    assert.strictEqual(game.revivesUsed, 2);
    assert.strictEqual(t.app.adRewards.revives, 1);

    fillSlots(game);
    game.phase = 'lost';
    t.controller.handleAction('revive');
    assert.strictEqual(game.revivesUsed, 3);
    assert.strictEqual(t.app.adRewards.revives, 2);

    fillSlots(game);
    game.phase = 'lost';
    t.controller.handleAction('revive');
    assert.strictEqual(game.phase, 'lost');
    assert(/用完/.test(t.app.toast.message));
    assert.strictEqual(ads.calls.filter(item => item === 'reward:revive').length, 2);
    checks += 1;
  }

  // 5. 插屏：新手前几局不弹，达标后回首页弹；Banner 只在首页显示。
  {
    const ads = createFakeAds('grant');
    const t = createHarness({ ads, practiceCompleted: true, gamesFinished: AD_CONFIG.interstitialNewbieGames - 1 });
    assert.strictEqual(t.app.adBannerActive, true);
    t.controller.handleAction('enterGame');
    assert(ads.calls.includes('banner:show'), '进入首页应展示 Banner');
    t.controller.startMode('practice');
    assert(ads.calls.includes('banner:hide'), '进入对局应隐藏 Banner');
    t.app.game.phase = 'won';
    t.controller.backHome();
    assert(!ads.calls.some(item => item.startsWith('interstitial:')), '新手期不弹插屏');

    t.storage.gamesFinished = AD_CONFIG.interstitialNewbieGames;
    t.app.save.gamesFinished = AD_CONFIG.interstitialNewbieGames;
    t.controller.startMode('challenge');
    t.app.game.phase = 'won';
    t.controller.backHome();
    assert(ads.calls.includes('interstitial:result_home'), '完成足够局数后回首页应触发插屏');
    checks += 1;
  }

  // 6. 暂停/恢复：计时冻结、拖拽清空；恢复后计时只补没暂停的部分。
  {
    const t = createHarness();
    t.controller.startMode('practice');
    const game = t.app.game;
    t.advance(5000);
    t.app.drag = { itemId: game.items[0].id, x: 0, y: 0 };
    t.app.dragCandidate = { itemId: game.items[0].id };
    t.controller.pause(105000);
    assert.strictEqual(t.app.paused, true);
    assert.strictEqual(t.app.drag, null, '暂停应取消拖拽');
    assert.strictEqual(t.app.dragCandidate, null);
    t.advance(10000);
    assert.strictEqual(t.controller.elapsedSeconds(), 5, '暂停期间计时不能继续走');
    t.controller.resume(115000);
    assert.strictEqual(t.app.paused, false);
    t.advance(2000);
    assert(Math.abs(t.controller.elapsedSeconds() - 7) < 0.01, '恢复后只增加实际游玩时间');
    checks += 1;
  }

  // 7. 设置：音效开关、隐私入口、清除本地记录二次确认。
  {
    const t = createHarness();
    t.controller.handleAction('enterGame');
    t.controller.handleAction('openSettings');
    assert.strictEqual(t.app.settingsOpen, true);
    t.controller.handleAction('toggleSound');
    assert.strictEqual(t.app.settings.soundOn, false);
    assert.strictEqual(t.audio.enabled, false);
    assert.strictEqual(t.settingsCalls.length, 1);

    t.controller.handleAction('openPrivacy');
    assert.strictEqual(t.app.privacyOpen, true);
    t.controller.handleAction('closePrivacy');
    assert.strictEqual(t.app.privacyOpen, false);
    assert.strictEqual(t.app.settingsOpen, true, '关闭隐私协议后回到设置弹窗');

    t.controller.handleAction('clearSave');
    assert.strictEqual(t.app.settingsClearConfirm, true, '清除本地记录需要二次确认');
    assert.strictEqual(t.cleared, 0);
    t.controller.handleAction('clearSave');
    assert.strictEqual(t.cleared, 1);
    assert.strictEqual(t.app.save.practiceCompleted, false);
    assert.strictEqual(t.app.settingsClearConfirm, false);
    t.controller.handleAction('closeSettings');
    assert.strictEqual(t.app.settingsOpen, false);
    checks += 1;
  }

  // 8. 分享入口回调。
  {
    const shares = [];
    const t = createHarness({ share: payload => shares.push(payload) });
    t.controller.handleAction('enterGame');
    t.controller.handleAction('share');
    assert.strictEqual(shares.length, 1);
    assert.strictEqual(shares[0].from, 'home');
    checks += 1;
  }

  // 9. 启动转化埋点、挑战首次提示只弹一次、云服务占位默认安全关闭。
  {
    const t = createHarness({ practiceCompleted: true });
    t.controller.handleAction('enterGame');
    assert(t.events.some(item => item.name === 'splash_enter_game'), '进入游戏应记启动转化');
    t.controller.startMode('challenge');
    assert(t.events.some(item => item.name === 'challenge_hint_shown'), '挑战首次进入应记提示');
    assert(/拖到订单卡/.test(t.app.toast.message));
    assert.strictEqual(t.storage.challengeHintSeen, true, '挑战提示状态应写入存档');
    t.controller.backHome();
    const beforeCount = t.events.filter(item => item.name === 'challenge_hint_shown').length;
    t.controller.startMode('challenge');
    const afterCount = t.events.filter(item => item.name === 'challenge_hint_shown').length;
    assert.strictEqual(afterCount, beforeCount, '挑战提示只应展示一次');

    const { createCloudService } = require('../src/cloud');
    const cloud = createCloudService({ tt: {}, config: { enabled: false, envId: '' } });
    assert.strictEqual(cloud.isEnabled(), false, '未配置云服务时应保持关闭');
    return cloud.login().then(result => {
      assert.strictEqual(result.ok, false);
      assert.strictEqual(result.reason, 'not_configured');
      checks += 1;
    });
  }
}

(async function main() {
  await testRewardedService();
  await testControllerAds();
  console.log(`糖葫芦广告与生命周期测试通过：${checks} 组检查（激励视频、插屏频控、Banner、广告道具/复活、暂停恢复、设置与分享）。`);
})().catch(error => {
  console.error(error);
  process.exit(1);
});
