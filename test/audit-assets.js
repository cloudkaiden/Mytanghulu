'use strict';

// 只读资产审计：对照 92 项提示词、导入报告、实际文件、加载表和各界面绘制请求。
// 运行：node test/audit-assets.js --write
// 不修改游戏逻辑；--write 只更新 docs/asset-usage-audit.json 和 .md。

const fs = require('fs');
const path = require('path');
const { IMAGE_FILES } = require('../src/assets');
const { createController } = require('../src/controller');
const { createRenderer } = require('../src/render');

const root = path.join(__dirname, '..');
const docs = path.join(root, 'docs');
const art = JSON.parse(fs.readFileSync(path.join(docs, 'art-assets.json'), 'utf8'));
const prompts = JSON.parse(fs.readFileSync(path.join(docs, 'art-prompts.json'), 'utf8'));
const importReport = JSON.parse(fs.readFileSync(path.join(docs, 'asset-import-report.json'), 'utf8'));

const requested = new Set();
const registered = new Set(Object.keys(IMAGE_FILES));

function makeContext() {
  const noop = function noop() {};
  return new Proxy({}, {
    get(target, key) {
      if (key === 'createLinearGradient' || key === 'createRadialGradient') {
        return () => ({ addColorStop: noop });
      }
      if (!(key in target)) target[key] = noop;
      return target[key];
    },
    set(target, key, value) {
      target[key] = value;
      return true;
    },
  });
}

function collectRenderedAssetRequests() {
  const controller = createController({
    now: () => 1000,
    // CHG-20261216-HANDOFF01：原初始存档误设 practiceCompleted=true，
    // 与“首页，挑战未解锁也渲染锁定态”的注释不符，漏采锁图标和锁定按钮。
    // 先以未通关存档渲染锁定首页，再解锁渲染一次；不改变游戏流程测试。
    save: { practiceCompleted: false, best: {} },
    loadSave: () => ({ practiceCompleted: true, best: {} }),
    saveProgress: () => ({ practiceCompleted: true, best: {} }),
    track: () => {},
  });
  const app = controller.app;
  app.layout = { width: 393, height: 852, dpr: 1, safeTop: 50, safeBottom: 8 };
  app.assets = {
    get(id) {
      requested.add(id);
      if (!registered.has(id)) return null;
      return { width: 256, height: 256 };
    },
  };
  const render = createRenderer(makeContext());

  render(app); // 启动画面（进入游戏、健康游戏忠告、隐私指引）。
  controller.handleAction('openPrivacy');
  render(app); // 隐私指引弹窗。
  controller.handleAction('closePrivacy');
  controller.handleAction('enterGame');
  render(app); // 首页，挑战未解锁也渲染锁定态。
  app.save.practiceCompleted = true;
  render(app); // 首页，挑战可开始。
  controller.startMode('practice');
  render(app); // 对局。
  app.customerSpeech = {
    containerId: app.game.active.skewer[0],
    text: '做完你的，做你的',
    startedAt: 0,
    until: 5000,
  };
  app.now = () => 1000;
  render(app); // 老板催单。
  app.customerSpeech = null;
  app.game.shufflesUsed = app.game.maxShuffles;
  render(app); // 工具禁用态。
  app.game.phase = 'lost';
  render(app); // 失败复活弹窗。
  app.game.phase = 'won';
  app.finishedSeconds = 42;
  render(app); // 胜利弹窗。
  app.game.phase = 'playing';
  app.confirm = { type: 'backHome' };
  render(app); // 二次确认弹窗。
  app.confirm = null;
}

collectRenderedAssetRequests();

const reportByKey = new Map();
for (const record of importReport.records || []) {
  reportByKey.set(`${record.assetId}|${record.variant}|${record.frame}`, record);
}

function loaderKey(assetId, variant, frame) {
  if (frame) return `${assetId}.${variant}.${frame}`;
  return variant === 'default' ? assetId : `${assetId}.${variant}`;
}

function isRemovedMechanic(assetId) {
  return assetId.startsWith('card.') || assetId === 'board.reserve_pad';
}

function isRuntimeGenerated(assetId, generationMode) {
  return generationMode === 'runtime-composite-no-static-prompt'
    || assetId === 'result.before_snapshot'
    || assetId === 'result.after_snapshot';
}

const rows = [];
for (const asset of art.assets) {
  const prompt = prompts.entries.find(entry => entry.assetId === asset.assetId);
  let cells = prompt && Array.isArray(prompt.cells) ? prompt.cells.slice() : [];
  if (cells.length === 0) {
    const variants = asset.variants && asset.variants.length ? asset.variants : ['default'];
    const frames = asset.frames || 1;
    for (const variant of variants) {
      for (let frame = 0; frame < frames; frame += 1) cells.push({ variant, frame });
    }
  }

  for (const cell of cells) {
    const variant = cell.variant || 'default';
    const frame = cell.frame || 0;
    const key = `${asset.assetId}|${variant}|${frame}`;
    const imported = reportByKey.get(key);
    const lk = loaderKey(asset.assetId, variant, frame);
    const fileExists = imported && imported.path && fs.existsSync(path.join(root, imported.path));
    let status;
    let evidence = '';

    if (asset.assetId === 'app.icon' && fs.existsSync(path.join(root, 'icon.png'))) {
      status = 'platform-used';
      evidence = '工程根 icon.png；由平台读取，不是 Canvas assets.get。';
    } else if (isRuntimeGenerated(asset.assetId, prompt && prompt.generationMode)) {
      status = 'runtime-generated';
      evidence = '竹签+单果合成或运行时截图，不需要固定静态图。';
    } else if (isRemovedMechanic(asset.assetId)) {
      status = 'removed-mechanic';
      evidence = '暗牌、卡牌背面、备用牌区已从当前圆锅玩法移除。';
    } else if (requested.has(lk) && registered.has(lk)) {
      status = 'used';
      evidence = `至少一个已审计界面通过 assets.get('${lk}') 请求。`;
    } else if (imported && imported.status === 'rejected') {
      status = 'rejected';
      evidence = imported.rejectionReason || '未通过素材质量门禁。';
    } else if (registered.has(lk)) {
      status = 'loaded-not-drawn';
      evidence = `IMAGE_FILES 已登记 '${lk}'，但首页/对局/弹窗/胜负状态均未请求。`;
    } else if (fileExists) {
      status = 'imported-not-loaded';
      evidence = `文件存在（${imported.path}），但未登记到 IMAGE_FILES，也没有绘制路径。`;
    } else if (requested.has(lk)) {
      status = 'requested-but-not-loaded';
      evidence = `渲染请求了 '${lk}'，但加载表没有该键，实际会回退。`;
    } else if (asset.media === 'audio') {
      status = 'not-generated-audio';
      evidence = '只有音频提示词，工程内没有音频文件，也没有音频播放系统。';
    } else {
      status = 'not-generated';
      evidence = '没有对应的已导入图片；可能只有提示词或尚未生成。';
    }

    rows.push({
      assetId: asset.assetId,
      media: asset.media,
      priority: asset.priority,
      variant,
      frame,
      loaderKey: lk,
      status,
      evidence,
      path: imported && imported.path ? imported.path : null,
    });
  }
}

const counts = rows.reduce((result, row) => {
  result[row.status] = (result[row.status] || 0) + 1;
  return result;
}, {});

const assetSummaries = [];
for (const asset of art.assets) {
  const own = rows.filter(row => row.assetId === asset.assetId);
  const used = own.filter(row => ['used', 'platform-used'].includes(row.status)).length;
  let status = 'unused';
  if (used === own.length && own.length) status = 'fully-used';
  else if (used > 0) status = 'partially-used';
  else if (own.every(row => row.status === 'runtime-generated')) status = 'runtime-generated';
  else if (own.every(row => row.status === 'removed-mechanic')) status = 'removed-mechanic';
  assetSummaries.push({ assetId: asset.assetId, status, used, total: own.length });
}

// 2026-12-17 新增的水果、顾客和老板只登记在当前素材清单，不在最初的92项美术计划里。
// 单独核对它们“已登记、文件存在、确实被请求”，不要误报成孤立键。
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets/generated/asset-manifest.json'), 'utf8'));
const plannedKeys = new Set(rows.map(row => row.loaderKey));
const runtimeRows = [];
for (const entry of manifest.assets) {
  const key = loaderKey(entry.assetId, entry.variant || 'default', entry.frame || 0);
  if (plannedKeys.has(key) || !registered.has(key)) continue;
  const fileExists = fs.existsSync(path.join(root, entry.path));
  runtimeRows.push({
    assetId: entry.assetId,
    media: 'image',
    priority: 'current',
    variant: entry.variant || 'default',
    frame: entry.frame || 0,
    loaderKey: key,
    status: !fileExists ? 'imported-not-loaded' : (requested.has(key) ? 'used' : 'loaded-not-drawn'),
    evidence: fileExists
      ? `2026-12-17 新增运行时素材；assets.get('${key}') 已${requested.has(key) ? '请求' : '登记，当前审计画面未请求'}。`
      : '素材清单登记的文件不存在。',
    path: entry.path,
  });
}
rows.push(...runtimeRows);
for (const row of runtimeRows) {
  if (row.status === 'used') counts.used = (counts.used || 0) + 1;
  if (row.status === 'loaded-not-drawn') counts['loaded-not-drawn'] = (counts['loaded-not-drawn'] || 0) + 1;
  if (row.status === 'imported-not-loaded') counts['imported-not-loaded'] = (counts['imported-not-loaded'] || 0) + 1;
}
const orphanLoaderKeys = [...registered].filter(key => !rows.some(row => row.loaderKey === key));
const report = {
  schemaVersion: 1,
  date: '2026-12-16',
  scope: '92项 art-assets 及其 variant/frame；绘制审计覆盖启动画面、隐私指引、首页、对局、工具禁用、失败、胜利和确认状态。',
  notes: [
    'used 表示代码在至少一个已审计状态请求该图，不代表所有状态都已人工目视验收。',
    'loaded-not-drawn 不等于文件无用；可能是预加载后供特定状态使用，但当前没有该状态或没有接线。',
    'not-generated 与 rejected 必须分开：前者没有图，后者生成过但未通过质量门禁。',
    'app.icon 是工程图标，不计入 Canvas 加载数。',
  ],
  counts,
  assetCounts: assetSummaries.reduce((result, row) => {
    result[row.status] = (result[row.status] || 0) + 1;
    return result;
  }, {}),
  registeredLoaderEntries: registered.size,
  requestedLoaderEntries: requested.size,
  orphanLoaderKeys,
  assets: assetSummaries,
  rows,
};

if (process.argv.includes('--write')) {
  fs.writeFileSync(path.join(docs, 'asset-usage-audit.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  const labels = {
    used: '已绘制请求',
    'platform-used': '工程图标使用',
    'runtime-generated': '运行时合成',
    'removed-mechanic': '玩法已移除',
    rejected: '生成后弃用',
    'loaded-not-drawn': '已加载未绘制',
    'imported-not-loaded': '已入库未加载',
    'requested-but-not-loaded': '代码请求但未登记',
    'not-generated-audio': '音频未生成',
    'not-generated': '未生成图片',
  };
  const lines = [
    '# 糖葫芦资源使用审计',
    '',
    '日期：2026-12-16。由 `test/audit-assets.js --write` 生成。',
    '',
    `审计覆盖 ${art.assets.length} 个资产条目、${rows.length} 个 variant/frame。当前 IMAGE_FILES 登记 ${registered.size} 个加载键，状态渲染中请求 ${requested.size} 个键。`,
    '',
    '## 汇总',
    '',
    '| 状态 | 变体/帧数量 |',
    '|---|---:|',
  ];
  Object.keys(labels).forEach(status => {
    if (counts[status]) lines.push(`| ${labels[status]} | ${counts[status]} |`);
  });
  lines.push('', '## 需要交接方处理的已生成资源', '');
  lines.push('| 资产 | 变体/帧 | 状态 | 文件 | 说明 |');
  lines.push('|---|---|---|---|---|');
  for (const row of rows.filter(row => ['loaded-not-drawn', 'imported-not-loaded', 'requested-but-not-loaded'].includes(row.status))) {
    lines.push(`| ${row.assetId} | ${row.variant}/${row.frame} | ${labels[row.status]} | ${row.path || '—'} | ${row.evidence} |`);
  }
  lines.push('', '## 全部条目', '');
  lines.push('| 资产 | 使用情况 | 已用/总数 |');
  lines.push('|---|---|---:|');
  for (const row of assetSummaries) {
    lines.push(`| ${row.assetId} | ${row.status} | ${row.used}/${row.total} |`);
  }
  lines.push('', '## 加载表中的孤立键', '');
  orphanLoaderKeys.forEach(key => lines.push(`- \`${key}\``));
  fs.writeFileSync(path.join(docs, 'asset-usage-audit.md'), lines.join('\n') + '\n', 'utf8');
}

console.log(JSON.stringify({ counts, assetCounts: report.assetCounts, registered: registered.size, requested: requested.size, orphanLoaderKeys }, null, 2));
if (process.argv.includes('--assert-no-missing-files')) {
  // [CHG-20261216-HANDOFF01 | 2026-12-16 | 资源审计退出码修复]
  // 原行为：检查 importReport 中的所有 path，连 status=rejected 的弃用图也要求存在；
  // 34 个已拒绝并隔离的条目因此被误报为“missing files”，审计命令以 1 退出。
  // 本次改动：文件完整性断言只跳过明确 rejected 的记录；approved 或未标拒绝的路径仍必须存在。
  // 影响范围：仅审计命令的退出判定，不改变素材加载、游戏画面、玩法或 --write 的使用状态分类。
  const missing = rows.filter(row => {
    if (!row.path) return false;
    const imported = reportByKey.get(`${row.assetId}|${row.variant}|${row.frame}`);
    if (imported && imported.status === 'rejected') return false;
    return !fs.existsSync(path.join(root, row.path));
  });
  if (missing.length) {
    console.error('missing approved/runtime files', missing.map(row => row.path));
    process.exit(1);
  }
  console.log('asset audit files OK（明确 rejected 的弃用路径不参与文件完整性断言）');
}
