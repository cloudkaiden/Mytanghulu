'use strict';

// [CHG-20261216-ART04 | 2026-12-16 | 单果与竹签正式资源入库]
// 原行为：所有水果由 Canvas 几何图形临时绘制。
// 新行为：按 asset-manifest.json 的稳定 assetId 加载已抠图、统一尺寸的 PNG。
// 加载失败、未加载完成或 Node 测试环境均返回 null，由 render.js 使用原几何回退。
// 注意：所有图片均在原始高分辨率格图完成背景分离后，再降采样到统一画布。
// [CHG-20261216-UI04 | 2026-12-16] 扩大接入：按钮、工具、托盘、订单纸底和场景图；
// 未通过质量门禁的特效/错误订单图仍不加载，继续使用程序化表现。

const FRUIT_FILES = {
  hawthorn: 'fruits/fruit_hawthorn.png',
  strawberry: 'fruits/fruit_strawberry.png',
  grape: 'fruits/fruit_grape.png',
  orange: 'fruits/fruit_orange.png',
  apple: 'fruits/fruit_apple.png',
  kiwi: 'fruits/fruit_kiwi.png',
  banana: 'fruits/fruit_banana.png',
  blueberry: 'fruits/fruit_blueberry.png',
  pineapple: 'fruits/fruit_pineapple.png',
  // CHG-20261219-BATCH5520：圣女果/芒果/杨桃/桑葚正式图入库（本体+糖衣）。
  // IMAGE_FILES 会根据 FRUIT_FILES 自动登记 fruit.<type> 与 syrup.<type>。
  cherry_tomato: 'fruits/fruit_cherry_tomato.png',
  mango: 'fruits/fruit_mango.png',
  starfruit: 'fruits/fruit_starfruit.png',
  mulberry: 'fruits/fruit_mulberry.png',
  // CHG-20261221-BATCH3682：深水区新水果正式图入库。
  dragonfruit: 'fruits/fruit_dragonfruit.png',
  // CHG-20261219-BATCH8025：黄桃改为去皮1/4球去核中空（同名覆盖）；新增西瓜、红枣。
  yellow_peach: 'fruits/fruit_yellow_peach.png',
  purple_grape: 'fruits/fruit_purple_grape.png',
  pear: 'fruits/fruit_pear.png',
  cantaloupe: 'fruits/fruit_cantaloupe.png',
  watermelon: 'fruits/fruit_watermelon.png',
  red_date: 'fruits/fruit_red_date.png',
};

const CUSTOMER_FILES = {
  boy: 'customers/customer_boy.png',
  girl: 'customers/customer_girl.png',
  man: 'customers/customer_man.png',
  woman: 'customers/customer_woman.png',
  grandpa: 'customers/customer_grandpa.png',
  grandma: 'customers/customer_grandma.png',
  golden: 'customers/customer_golden.png',
  malamute: 'customers/customer_malamute.png',
};

const IMAGE_FILES = {
  ...Object.keys(FRUIT_FILES).reduce((result, type) => {
    result[`fruit.${type}`] = FRUIT_FILES[type];
    return result;
  }, {}),
  ...Object.keys(CUSTOMER_FILES).reduce((result, customer) => {
    result[`customer.${customer}`] = CUSTOMER_FILES[customer];
    return result;
  }, {}),
  'scene.boss_point': 'scene/boss_point.png',
  'pot.syrup_surface': 'scene/pot_syrup_surface.png',
  // CHG-20261218-POTRIPPLE：捞取点的糖浆涟漪，5 帧扩散序列。
  // 第 1 帧的键不带帧号，和素材审计脚本的加载键规则保持一致。
  'fx.syrup_ripple.one-shot': 'feedback/fx_syrup_ripple_one-shot_00.png',
  'fx.syrup_ripple.one-shot.1': 'feedback/fx_syrup_ripple_one-shot_01.png',
  'fx.syrup_ripple.one-shot.2': 'feedback/fx_syrup_ripple_one-shot_02.png',
  'fx.syrup_ripple.one-shot.3': 'feedback/fx_syrup_ripple_one-shot_03.png',
  'fx.syrup_ripple.one-shot.4': 'feedback/fx_syrup_ripple_one-shot_04.png',
  ...Object.keys(FRUIT_FILES).reduce((result, type) => {
    // 糖衣是独立透明层，按每种水果的外形分别贴合；正式蒙版可同名替换。
    result[`syrup.${type}`] = `syrup/syrup_${type}.png`;
    return result;
  }, {}),
  'skewer.stick': 'skewers/skewer_stick.png',
  'background.home': 'backgrounds/background_home.jpg',
  'background.play': 'backgrounds/background_play.jpg',
  'tray.panel': 'tray/tray_panel.png',
  // CHG-20261216-HANDOFF01：原登记键 order.card.empty 与 art-assets 的
  // order.card.current/empty 不一致，形成孤立加载项；现改为清单稳定键。
  // 当前仍无绘制请求，因此只是修正对账名称，不改变现有游戏画面。
  'order.card.current.empty': 'orders/order_card_current_empty.png',
  'order.card.pending': 'orders/order_card_pending.png',
  'ui.panel.modal': 'ui/ui_panel_modal.png',
  // CHG-20261216-BUTTON01：三套 AI 按钮底图中央带白勾/星星，且比例不适合直接拉伸。
  // 操作按钮改由 render.js 绘制统一的三档立体样式；旧文件保留在 assets/generated，
  // 但不再预加载，避免下载后又被覆盖。工具自身的 normal/pressed/disabled 图标仍使用。
  'ui.icon.lock': 'ui/ui_icon_lock.png',
  'ui.icon.sound.on': 'ui/ui_icon_sound_on.png',
  'ui.icon.sound.off': 'ui/ui_icon_sound_off.png',
  'ui.icon.music.on': 'ui/ui_icon_music_on.png',
  'ui.icon.music.off': 'ui/ui_icon_music_off.png',
  'stall.signboard': 'scene/stall_signboard.png',
  'stall.syrup_pot': 'scene/stall_syrup_pot.png',
  'result.skewer_stand': 'result/result_skewer_stand.png',
  'board.frame': 'table/board_frame.png',
  'board.surface': 'table/board_surface.png',
  ...['hint', 'undo', 'shake', 'restart'].reduce((result, tool) => {
    ['normal', 'pressed', 'disabled'].forEach(variant => {
      result[`tool.${tool}.${variant}`] = `tools/tool_${tool}_${variant}.png`;
    });
    return result;
  }, {}),
};

// 运行时只加载当前游戏用字的子集，完整原始字体保留在 resources/fonts。
// 以后新增玩家文案时，要重新生成子集；子集没收录的字无法显示。
const FONT_FILE = 'assets/fonts/TanghuluCute.ttf';
const SYSTEM_FONT = 'sans-serif';
let loadedFontFamily = '';

function loadGameFont(ttRef) {
  loadedFontFamily = '';
  const api = ttRef || (typeof tt !== 'undefined' ? tt : null);
  if (!api || typeof api.loadFont !== 'function') {
    return null;
  }

  try {
    const family = api.loadFont(FONT_FILE);
    if (typeof family === 'string' && family.trim()) {
      loadedFontFamily = family.trim();
      return loadedFontFamily;
    }
  } catch (error) {
    // 字体只是表现资源，读取失败时继续用系统字体，不能卡住游戏启动。
    loadedFontFamily = '';
  }
  return null;
}

function getLoadedFontFamily() {
  return loadedFontFamily || SYSTEM_FONT;
}

function getCanvasFont(weight, size) {
  const style = `${weight || 'normal'} ${size}px`;
  if (!loadedFontFamily) {
    return `${style} ${SYSTEM_FONT}`;
  }
  // loadFont 可能返回带空格的 family，必须加引号，否则 Canvas 会解析失败。
  const safeFamily = loadedFontFamily.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return `${style} '${safeFamily}', ${SYSTEM_FONT}`;
}

function createAssetLoader(options) {
  const opt = options || {};
  const ttRef = opt.tt || (typeof tt !== 'undefined' ? tt : null);
  const images = {};
  let revision = 0;

  function load() {
    if (!ttRef || typeof ttRef.createImage !== 'function') {
      return images;
    }
    Object.keys(IMAGE_FILES).forEach(assetId => {
      try {
        const image = ttRef.createImage();
        image.__assetLoaded = false;
        image.onload = () => {
          image.__assetLoaded = true;
          image.__assetFailed = false;
          revision += 1;
        };
        image.onerror = () => {
          // 保留 failed 状态；绘制层会继续使用程序图形。
          image.__assetLoaded = false;
          image.__assetFailed = true;
          revision += 1;
        };
        image.src = `assets/generated/${IMAGE_FILES[assetId]}`;
        images[assetId] = image;
      } catch (error) {
        images[assetId] = null;
      }
    });
    return images;
  }

  function get(assetId) {
    const image = images[assetId];
    if (!image || !image.__assetLoaded || image.__assetFailed) return null;
    // 抖音图片完成加载后通常有 width/height；Node mock 可显式提供。
    if (!image.width || !image.height) return null;
    return image;
  }

  function getRevision() {
    return revision;
  }

  return { load, get, getRevision, files: IMAGE_FILES };
}

module.exports = {
  createAssetLoader,
  IMAGE_FILES,
  FONT_FILE,
  loadGameFont,
  getLoadedFontFamily,
  getCanvasFont,
};
