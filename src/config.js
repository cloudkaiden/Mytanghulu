'use strict';

// 所有水果名称、颜色和模式数值都来自同步后的主题包。
// 调数值请改 vendor/sort-core/theme.js，不要在界面层另写一套。
const theme = require('../vendor/sort-core/theme');

const MODE_ORDER = ['practice', 'challenge'];
const CHANNEL = 'skewer';

module.exports = {
  theme,
  ITEM_TYPES: theme.itemTypes,
  MODES: theme.modes,
  MODE_ORDER,
  CHANNEL,
  SLOT_COUNT: 7,
  REVIVE_RETURN_COUNT: 3,
  // 软著封测版本不含广告：复活改为每局预设 1 次的游戏内能力。
  REVIVE_LIMIT: 1,
};
