'use strict';

// 所有水果名称、颜色和模式数值都来自同步后的主题包。
// 调数值请改 vendor/sort-core/theme.js，不要在界面层另写一套。
const theme = require('../vendor/sort-core/theme');

const MODE_ORDER = ['practice', 'challenge'];
const CHANNEL = 'skewer';

// [2026/12/24] 广告位配置：在抖音开放平台「商业化 > 流量主 > 广告管理」创建广告位后，
// 把三个 ID 填进来即可；留空或平台广告拉取失败时会自动跳过，不会卡住复活和道具。
const AD_CONFIG = {
  rewardVideoId: '',
  interstitialId: '',
  bannerId: '',
  // 每局免费额度，用完后按钮会显示小电视，提示看广告补一次。
  // [2026/12/24] 去掉提示道具，改为“完成订单”：每局免费 1 次，看广告最多再补 1 次。
  freeCompletes: 1,
  freeUndos: 2,
  freeRevives: 1,
  // 每局最多通过广告额外获得的次数。
  adCompleteLimit: 1,
  adReviveLimit: 2,
  adShakeLimit: 2,
  // 首页底部给 Banner 预留的高度。
  bannerReserveHeight: 62,
  // 插屏广告：新手前几局不弹，两次展示至少隔一段时间。
  interstitialNewbieGames: 2,
  interstitialMinIntervalMs: 90000,
  interstitialMaxPerSession: 4,
};

// [2026/12/24] 云服务占位配置：排行榜、云存档等需要软著下来后开通云服务再填。
// enabled 保持 false 时所有云请求安全返回未配置，不影响单机玩法。
const CLOUD_CONFIG = {
  enabled: false,
  envId: '',
  leaderboardEnabled: false,
};

module.exports = {
  theme,
  ITEM_TYPES: theme.itemTypes,
  MODES: theme.modes,
  MODE_ORDER,
  CHANNEL,
  SLOT_COUNT: 7,
  REVIVE_RETURN_COUNT: 3,
  // 免费复活次数，兼容旧引用。
  REVIVE_LIMIT: AD_CONFIG.freeRevives,
  AD_CONFIG,
  CLOUD_CONFIG,
};
