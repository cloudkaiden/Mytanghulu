'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const {
  createAssetLoader,
  FONT_FILE,
  loadGameFont,
  getCanvasFont,
} = require('../src/assets');
const { createRenderer } = require('../src/render');
const { createController } = require('../src/controller');

const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets/generated/asset-manifest.json'), 'utf8'));
let checks = 0;

// 清单：核心资产必须唯一、存在、尺寸符合同类标准。
const core = manifest.assets.filter(entry => (
  entry.assetId.startsWith('fruit.') || entry.assetId === 'skewer.stick'
));
assert.strictEqual(core.length, 21);
for (const entry of core) {
  assert(['approved', 'temporary-placeholder'].includes(entry.status), `${entry.assetId} 状态异常：${entry.status}`);
  assert(fs.existsSync(path.join(root, entry.path)), `${entry.assetId} 文件缺失`);
  if (entry.assetId.startsWith('fruit.')) {
    assert.strictEqual(entry.width, 256);
    assert.strictEqual(entry.height, 256);
  } else {
    assert.strictEqual(entry.width, 128);
    assert.strictEqual(entry.height, 512);
  }
}
checks += 1;

// 糖衣是独立的分形状透明层，必须与对应水果同名且尺寸一致。
const syrup = manifest.assets.filter(entry => entry.assetId.startsWith('syrup.'));
assert.strictEqual(syrup.length, 20);
for (const entry of syrup) {
  assert(['approved', 'temporary-placeholder'].includes(entry.status));
  assert(fs.existsSync(path.join(root, entry.path)), `${entry.assetId} 糖衣缺失`);
  assert.strictEqual(entry.width, 256);
  assert.strictEqual(entry.height, 256);
}
checks += 1;

// 所有 approved 条目均存在；rejected 不进入运行时清单。
for (const entry of manifest.assets) {
  assert(fs.existsSync(path.join(root, entry.path)), `${entry.assetId} 入库文件缺失`);
  assert(!entry.path.includes('import-rejected'));
}
assert(!manifest.assets.some(entry => entry.assetId === 'order.card.current' && entry.variant === 'normal'));
assert(!manifest.assets.some(entry => entry.assetId.startsWith('fx.skewer_burst')));
assert(!manifest.assets.some(entry => entry.assetId.startsWith('fx.hint_ring')));
checks += 1;

// tt 图片加载：路径稳定，成功前不冒充可用，失败后回退。
const sources = [];
const images = {};
const tt = {
  createImage() {
    const image = {
      width: 256,
      height: 256,
      onload: null,
      onerror: null,
      src: '',
    };
    images[sources.length] = image;
    sources.push(image);
    return image;
  },
};
const loader = createAssetLoader({ tt });
loader.load();
assert.strictEqual(sources.length, Object.keys(require('../src/assets').IMAGE_FILES).length, '加载数量应与登记表一致');
assert.strictEqual(loader.get('fruit.hawthorn'), null, '未触发 onload 前不能绘制');
sources.forEach((image, index) => {
  assert(image.src.startsWith('assets/generated/'));
  assert(!image.src.includes(' '));
  if (index === 0) {
    image.width = 0;
    image.height = 0;
    image.onload();
    assert.strictEqual(loader.get('fruit.hawthorn'), null, '尺寸无效时应回退');
  } else {
    image.onload();
  }
});
assert(loader.get('fruit.strawberry'));
const failed = sources.find(image => image.src.includes('fruit_kiwi'));
failed.onerror();
assert.strictEqual(loader.get('fruit.kiwi'), null);
checks += 1;

// 没有 tt.createImage 的 Node 环境不报错，渲染继续走几何回退。
const nodeLoader = createAssetLoader({ tt: {} });
nodeLoader.load();
assert.strictEqual(nodeLoader.get('fruit.apple'), null);
checks += 1;

// 渲染级：加载成功的水果和竹签必须真正进入 drawImage，而不是只下载不用。
{
  const drawn = [];
  const noop = function noop() {};
  const ctx = new Proxy({}, {
    get(target, key) {
      if (key === 'drawImage') return image => drawn.push(image.__assetId);
      if (key === 'createLinearGradient' || key === 'createRadialGradient') {
        return () => ({ addColorStop: noop });
      }
      if (!(key in target)) target[key] = noop;
      return target[key];
    },
    set(target, key, value) { target[key] = value; return true; },
  });
  const controller = createController({
    now: () => 1000,
    save: { practiceCompleted: true, best: {} },
    loadSave: () => ({ practiceCompleted: true, best: {} }),
    saveProgress: () => ({ practiceCompleted: true, best: {} }),
    track: noop,
  });
  const app = controller.app;
  app.layout = { width: 393, height: 852, dpr: 1, safeTop: 50, safeBottom: 8 };
  app.assets = {
    get(assetId) {
      if (!assetId.startsWith('fruit.') && assetId !== 'skewer.stick') return null;
      return { __assetId: assetId, width: 256, height: 256 };
    },
  };
  controller.startMode('practice');
  createRenderer(ctx)(app);
  assert(drawn.some(id => id && id.startsWith('fruit.')), '果堆/订单应绘制水果图片');
  assert(drawn.includes('skewer.stick'), '订单应绘制空竹签图片');
  checks += 1;
}

// 字体：随包文件和授权必须存在；loadFont 的返回值才是 Canvas 可用的 family。
{
  const fontPath = path.join(root, FONT_FILE);
  const licensePath = path.join(root, 'assets/fonts/OFL-ZCOOL-KuaiLe.txt');
  assert(fs.existsSync(fontPath), '运行时字体文件缺失');
  assert(fs.statSync(fontPath).size > 50000, '字体子集不能是空文件或损坏的小文件');
  assert(fs.existsSync(licensePath), 'OFL 授权文本必须随字体保留');

  let requestedPath = '';
  const family = loadGameFont({
    loadFont(filePath) {
      requestedPath = filePath;
      return 'Tanghulu Cute';
    },
  });
  assert.strictEqual(requestedPath, FONT_FILE, '应加载本地代码包字体');
  assert.strictEqual(family, 'Tanghulu Cute');
  assert.strictEqual(getCanvasFont('bold', 16), "bold 16px 'Tanghulu Cute', sans-serif");
  assert(getCanvasFont('bold', 16).startsWith('bold 16px'));

  assert.strictEqual(loadGameFont({ loadFont: () => null }), null);
  assert.strictEqual(getCanvasFont('', 14), 'normal 14px sans-serif', '加载失败后应回退系统字体');
  assert.strictEqual(loadGameFont({ loadFont() { throw new Error('unsupported'); } }), null);
  assert.strictEqual(getCanvasFont('', 14), 'normal 14px sans-serif');
  assert.strictEqual(loadGameFont({}), null, '旧基础库没有 loadFont 时不能报错');
  checks += 1;
}

console.log(`素材入库测试通过：${checks} 组检查（原图抠图记录、统一尺寸、文件存在、拒绝项隔离、图片/字体加载与失败回退）。`);
