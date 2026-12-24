'use strict';

const recipes = require('./recipes');

const SUPPORTED_RULES = ['container', 'match3'];
const SUPPORTED_PICKING = ['cover-lock', 'visible-region', 'pot-physics'];
const INTEGER_FIELDS = [
  'piles',
  'slotCount',
  'containerCapacity',
  'activeContainersPerChannel',
  'previewPerChannel',
];

function fail(message) {
  throw new Error(`[数值配置错误] ${message}`);
}

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

function validateMode(theme, modeKey, mode) {
  if (!mode || typeof mode !== 'object') {
    fail(`${theme.id}.modes.${modeKey} 必须是对象`);
  }

  if (!SUPPORTED_RULES.includes(mode.rule)) {
    fail(`${modeKey}.rule 只能是 ${SUPPORTED_RULES.join(' / ')}`);
  }

  INTEGER_FIELDS.forEach(field => {
    const valid = field === 'previewPerChannel'
      ? Number.isInteger(mode[field]) && mode[field] >= 0
      : isPositiveInteger(mode[field]);
    if (!valid) {
      fail(`${modeKey}.${field} 必须是${field === 'previewPerChannel' ? '非负' : '正'}整数，当前为 ${mode[field]}`);
    }
  });

  if (!Number.isInteger(mode.seed)) {
    fail(`${modeKey}.seed 必须是整数`);
  }

  if (mode.layout && !['spindle', 'chaos', 'pot'].includes(mode.layout)) {
    fail(`${modeKey}.layout 只能是 spindle / chaos / pot`);
  }

  if (mode.picking !== undefined && !SUPPORTED_PICKING.includes(mode.picking)) {
    fail(`${modeKey}.picking 只能是 ${SUPPORTED_PICKING.join(' / ')}`);
  }

  if (mode.sequenceStages !== undefined) {
    if (!Array.isArray(mode.sequenceStages)) {
      fail(`${modeKey}.sequenceStages 必须是数组`);
    }
    mode.sequenceStages.forEach((stage, index) => {
      if (!stage || !['cycle', 'blocks'].includes(stage.pattern)) {
        fail(`${modeKey}.sequenceStages[${index}].pattern 只能是 cycle / blocks`);
      }
      if (stage.fromOrder !== undefined && (!Number.isInteger(stage.fromOrder) || stage.fromOrder < 0)) {
        fail(`${modeKey}.sequenceStages[${index}].fromOrder 必须是非负整数`);
      }
    });
  }

  if (mode.layoutOptions && typeof mode.layoutOptions !== 'object') {
    fail(`${modeKey}.layoutOptions 必须是对象`);
  }

  if (mode.maxSkewerUnits !== undefined && !isPositiveInteger(mode.maxSkewerUnits)) {
    fail(`${modeKey}.maxSkewerUnits 必须是正整数`);
  }

  if (mode.rule === 'match3' && mode.containerCapacity !== 3) {
    fail(`${modeKey} 使用 match3 时，containerCapacity 必须为 3`);
  }

  if (mode.rule === 'container') {
    const channels = theme.channels || {};
    if (Object.keys(channels).length === 0) {
      fail(`${modeKey} 使用 container 时，至少要配置一个 channel`);
    }
    if (mode.activeContainersPerChannel < 1) {
      fail(`${modeKey}.activeContainersPerChannel 至少为 1`);
    }
  }

  let totalGroups = 0;
  let totalItems = 0;

  if (mode.orderQueue) {
    if (!Array.isArray(mode.orderQueue) || mode.orderQueue.length === 0) {
      fail(`${modeKey}.orderQueue 至少需要一张订单`);
    }
    mode.orderQueue.forEach((recipe, orderIndex) => {
      const entries = recipes.normalizeRecipe(recipe);
      if (entries.length === 0) {
        fail(`${modeKey}.orderQueue[${orderIndex}] 不能为空`);
      }
      const summary = recipes.summarizeRecipe(entries, theme.itemTypes);
      if (mode.maxSkewerUnits && summary.units > mode.maxSkewerUnits) {
        fail(`${modeKey}.orderQueue[${orderIndex}] 占 ${summary.units} 个签位，超过上限 ${mode.maxSkewerUnits}`);
      }
      if (summary.capacity < 3 || summary.units < 3) {
        fail(`${modeKey}.orderQueue[${orderIndex}] 至少需要3件水果或3个果位`);
      }
      if (summary.units === 3 && recipe.apple) {
        fail(`${modeKey}.orderQueue[${orderIndex}] 是3格单，不能放苹果`);
      }
      entries.forEach(entry => {
        const item = theme.itemTypes[entry.type];
        if (!item) {
          fail(`${modeKey}.orderQueue[${orderIndex}] 引用了不存在的物品类型 ${entry.type}`);
        }
        if (!isPositiveInteger(entry.count)) {
          fail(`${modeKey}.orderQueue[${orderIndex}].${entry.type} 必须是正整数`);
        }
        if (item && item.channel && item.channel !== Object.keys(theme.channels)[0]) {
          fail(`${modeKey} 目前只支持同通道混合订单，${entry.type} 通道不一致`);
        }
      });
      totalGroups += 1;
      totalItems += summary.capacity;
    });
  } else {
    if (!mode.groupsByType || typeof mode.groupsByType !== 'object') {
      fail(`${modeKey} 需要 orderQueue 或 groupsByType`);
    }
    Object.keys(mode.groupsByType).forEach(type => {
      const count = mode.groupsByType[type];
      if (!theme.itemTypes[type]) {
        fail(`${modeKey}.groupsByType.${type} 引用了不存在的物品类型`);
      }
      if (!isPositiveInteger(count)) {
        fail(`${modeKey}.groupsByType.${type} 必须是正整数`);
      }
      totalGroups += count;
    });
    totalItems = totalGroups * mode.containerCapacity;
  }

  if (totalGroups === 0 || totalItems === 0) {
    fail(`${modeKey} 至少需要一组物品`);
  }

  if (mode.piles > totalItems) {
    fail(`${modeKey}.piles 不能大于物品总数 ${totalItems}，否则会出现空堆`);
  }

  return {
    modeKey,
    totalGroups,
    totalItems,
  };
}

// 只校验规则和数值，不检查图片、名称等表现资源。
function validateTheme(theme) {
  if (!theme || typeof theme !== 'object') {
    fail('主题配置必须是对象');
  }
  if (!theme.id || typeof theme.id !== 'string') {
    fail('缺少字符串类型的 id');
  }
  if (!theme.itemTypes || typeof theme.itemTypes !== 'object') {
    fail(`${theme.id}.itemTypes 必须是对象`);
  }
  if (!theme.modes || typeof theme.modes !== 'object') {
    fail(`${theme.id}.modes 必须至少包含一个模式`);
  }

  Object.keys(theme.itemTypes).forEach(type => {
    const item = theme.itemTypes[type];
    if (!item || typeof item !== 'object') {
      fail(`itemTypes.${type} 必须是对象`);
    }
    if (!item.name || typeof item.name !== 'string') {
      fail(`itemTypes.${type}.name 必须是字符串`);
    }
    if (theme.channels && Object.keys(theme.channels).length > 0 && !item.channel) {
      fail(`itemTypes.${type}.channel 未配置`);
    }
    if (item.channel && !theme.channels[item.channel]) {
      fail(`itemTypes.${type}.channel 指向不存在的容器通道 ${item.channel}`);
    }
  });

  const summaries = {};
  Object.keys(theme.modes).forEach(modeKey => {
    summaries[modeKey] = validateMode(theme, modeKey, theme.modes[modeKey]);
  });

  return summaries;
}

function getMode(theme, modeKey) {
  validateTheme(theme);
  const mode = theme.modes[modeKey];
  if (!mode) {
    fail(`找不到模式 ${modeKey}，可选：${Object.keys(theme.modes).join(', ')}`);
  }
  return mode;
}

module.exports = {
  validateTheme,
  validateMode,
  getMode,
};
