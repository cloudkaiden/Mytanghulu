'use strict';

const core = require('../vendor/sort-core');
const { ITEM_TYPES, MODE_ORDER, MODES, CHANNEL, AD_CONFIG } = require('./config');
const recipes = require('../vendor/sort-core/core/recipes');
const { customerForOrder, orderIndex } = require('./customers');
const { pointOnSkewer } = require('./skewer-animation');
const { getCanvasFont } = require('./assets');

const COLORS = {
  night: '#2B2030',
  nightLine: '#5B4050',
  cream: '#FFF7E8',
  paper: '#FFFDF6',
  board: '#E7C38C',
  boardDeep: '#D5A96F',
  wood: '#75452F',
  woodDark: '#553023',
  ink: '#4B2B21',
  muted: '#8B624D',
  red: '#B7463C',
  redDark: '#8E302C',
  gold: '#F3C45B',
  green: '#5C875F',
  disabled: '#D9CCB8',
};

// 按钮统一由程序绘制。AI 按钮底图曾把白勾、星星等装饰烤在中央，
// 会和运行时文字、工具图标重叠，因此不再使用那些带图案的底图。
const BUTTON_STYLES = {
  primary: {
    top: '#C9543F',
    bottom: '#962F2D',
    edge: '#742925',
    rim: '#F0C57D',
    text: '#FFF9EE',
  },
  green: {
    top: '#5E8C58',
    bottom: '#3F6B47',
    edge: '#315238',
    rim: '#DFCB93',
    text: '#FFFDF2',
  },
  paper: {
    top: '#FFF9EC',
    bottom: '#EAD6B2',
    edge: '#AE8254',
    rim: '#F7E8CA',
    text: COLORS.ink,
  },
  disabled: {
    top: '#DDD4C5',
    bottom: '#C8BCA8',
    edge: '#A39581',
    rim: '#EAE1D3',
    text: '#6F6458',
  },
};

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillRound(ctx, x, y, w, h, r, color) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

function strokeRound(ctx, x, y, w, h, r, color, lineWidth) {
  roundRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth || 1;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color, align, weight) {
  // 所有文字都从这里取字体，避免标题、按钮和水果名各自使用不同字体。
  ctx.font = getCanvasFont(weight, size);
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(value), x, y);
}

function formatTime(seconds) {
  const value = Math.max(0, Math.floor(seconds || 0));
  const minute = Math.floor(value / 60);
  const second = value % 60;
  return `${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
}

function computeGameLayout(app) {
  const W = app.layout.width;
  const H = app.layout.height;
  const top = app.layout.safeTop + 4;
  const bottom = H - app.layout.safeBottom;
  const compact = H < 640;
  const headerH = 40;
  const progressY = top + headerH + 8;
  const orderY = progressY + 25;
  // 主场景顶部并排三位客人；每张卡是原来的紧凑尺寸（右上制作竖串 + 下方横放成品目标）。
  const orderH = compact ? 142 : 158;
  const toolsH = compact ? 50 : 54;
  const toolsY = bottom - toolsH - 2;
  const slotH = compact ? 46 : 50;
  const slotY = toolsY - slotH - 8;
  const boardY = orderY + orderH + 8;
  const boardBottom = slotY - 8;

  return {
    W,
    H,
    top,
    bottom,
    compact,
    header: { x: 16, y: top, w: 58, h: headerH },
    progressY,
    order: { x: 16, y: orderY, w: W - 32, h: orderH },
    board: { x: 16, y: boardY, w: W - 32, h: Math.max(70, boardBottom - boardY) },
    pot: (() => {
      const bx = 16;
      const bw = W - 32;
      const bh = Math.max(70, boardBottom - boardY);
      const size = Math.min(bw, bh);
      return { x: bx + (bw - size) / 2, y: boardY + (bh - size) / 2, size };
    })(),
    slots: { x: 16, y: slotY, w: W - 32, h: slotH },
    tools: { x: 16, y: toolsY, w: W - 32, h: toolsH },
  };
}

function createRenderer(ctx) {
  let renderApp = null;

  function drawBackground(W, H, isHome, app) {
    const bg = app && app.assets
      ? app.assets.get(isHome ? 'background.home' : 'background.play')
      : null;
    if (bg) {
      const scale = Math.max(W / bg.width, H / bg.height);
      const dw = bg.width * scale;
      const dh = bg.height * scale;
      ctx.drawImage(bg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      // 上下稍深、中间更透明，保留摊位背景细节，同时保证 HUD 可读。
      const veil = ctx.createLinearGradient(0, 0, 0, H);
      if (isHome) {
        veil.addColorStop(0, 'rgba(30,20,34,0.58)');
        veil.addColorStop(0.42, 'rgba(30,20,34,0.30)');
        veil.addColorStop(1, 'rgba(30,20,34,0.52)');
      } else {
        veil.addColorStop(0, 'rgba(245,229,199,0.88)');
        veil.addColorStop(0.32, 'rgba(245,229,199,0.62)');
        veil.addColorStop(0.72, 'rgba(245,229,199,0.50)');
        veil.addColorStop(1, 'rgba(245,229,199,0.82)');
      }
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, W, H);
      return;
    }
    ctx.fillStyle = isHome ? COLORS.night : '#F5E5C7';
    ctx.fillRect(0, 0, W, H);

    if (!isHome) {
      fillRound(ctx, 0, 0, W, 8, 0, COLORS.redDark);
      ctx.fillStyle = 'rgba(122, 70, 47, 0.055)';
      for (let x = -20; x < W + 30; x += 42) {
        ctx.beginPath();
        ctx.ellipse(x, H * 0.48, 26, H * 0.55, -0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawLights(W, top) {
    ctx.strokeStyle = COLORS.nightLine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, top + 8);
    ctx.quadraticCurveTo(W / 2, top + 30, W - 12, top + 8);
    ctx.stroke();

    const count = Math.max(5, Math.floor(W / 62));
    for (let i = 0; i < count; i += 1) {
      const x = 24 + i * ((W - 48) / Math.max(1, count - 1));
      const y = top + 15 + Math.sin((i / Math.max(1, count - 1)) * Math.PI) * 10;
      fillRound(ctx, x - 2, y - 5, 4, 5, 1, '#3B2A32');
      ctx.beginPath();
      ctx.arc(x, y + 3, 5, 0, Math.PI * 2);
      ctx.fillStyle = i % 3 === 0 ? '#F08B68' : COLORS.gold;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - 1, y + 1, 1.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fill();
    }
  }

  function isButtonPressed(app, action, payload) {
    const pressed = app && app.pressedButton;
    if (!pressed || pressed.action !== action) return false;
    const pressedPayload = pressed.payload === undefined ? null : pressed.payload;
    const currentPayload = payload === undefined ? null : payload;
    return pressedPayload === currentPayload;
  }

  // 画一个限制在热区内的立体按钮。按下时整体下沉 2px、底部厚度减少，
  // 不改变 x/y/w/h，因此视觉反馈不会让点击区域发生位移。
  function drawProgramButton(x, y, w, h, style, pressed, radius) {
    const r = Math.max(8, Math.min(radius || 13, h / 2));
    const dy = pressed ? 2 : 0;
    const bodyH = h - dy;
    const top = y + dy;

    ctx.save();
    if (!pressed) {
      fillRound(ctx, x, y + 3, w, h - 3, r, 'rgba(74,35,26,0.16)');
    }
    fillRound(ctx, x, top + 2, w, bodyH - 2, r, style.edge);
    fillRound(ctx, x, top, w, bodyH - 2, r, style.rim);

    const innerX = x + 2;
    const innerY = top + 2;
    const innerW = w - 4;
    const innerH = Math.max(12, bodyH - 6);
    let fillStyle = style.top;
    if (typeof ctx.createLinearGradient === 'function') {
      const gradient = ctx.createLinearGradient(0, innerY, 0, innerY + innerH);
      if (gradient && typeof gradient.addColorStop === 'function') {
        gradient.addColorStop(0, style.top);
        gradient.addColorStop(1, style.bottom);
        fillStyle = gradient;
      }
    }
    fillRound(ctx, innerX, innerY, innerW, innerH, Math.max(6, r - 3), fillStyle);
    ctx.restore();
  }

  // [2026/12/24] 广告符号先画一个小电视机占位：天线 + 圆角机身 + 屏幕 + 小脚。
  function drawTvIcon(cx, cy, size, color) {
    const s = size || 18;
    const w = s;
    const h = s * 0.72;
    const x = cx - w / 2;
    const y = cy - h / 2 + s * 0.05;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.4, s * 0.1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.16, y + 1);
    ctx.lineTo(cx - s * 0.3, y - s * 0.2);
    ctx.moveTo(cx + s * 0.16, y + 1);
    ctx.lineTo(cx + s * 0.3, y - s * 0.2);
    ctx.stroke();
    roundRect(ctx, x, y, w, h, s * 0.16);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.globalAlpha *= 0.24;
    roundRect(ctx, x + s * 0.14, y + s * 0.14, w - s * 0.28, h - s * 0.28, s * 0.08);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.22, y + h + s * 0.03);
    ctx.lineTo(cx - s * 0.26, y + h + s * 0.15);
    ctx.moveTo(cx + s * 0.22, y + h + s * 0.03);
    ctx.lineTo(cx + s * 0.26, y + h + s * 0.15);
    ctx.stroke();
    ctx.restore();
  }

  function drawButton(ui, x, y, w, h, label, action, payload, options) {
    const opt = options || {};
    // locked 只是首页“尚未解锁但仍可点击查看原因”，不能像 disabled 一样移除热区。
    const unavailable = Boolean(opt.disabled || opt.locked);
    const pressed = !unavailable && isButtonPressed(renderApp, action, payload);
    const tone = opt.buttonSet === 'green'
      ? 'green'
      : (opt.buttonSet === 'secondary' ? 'paper' : 'primary');
    const style = unavailable ? BUTTON_STYLES.disabled : BUTTON_STYLES[tone];
    drawProgramButton(x, y, w, h, style, pressed, opt.radius || 13);

    const fontSize = opt.fontSize || 16;
    const textY = y + h / 2 - (opt.subLabel ? 7 : 0) + (pressed ? 1 : 0);
    if (opt.tvIcon) {
      // 带小电视的按钮 = 看完广告才发奖励。
      ctx.font = getCanvasFont('bold', fontSize);
      let labelWidth;
      try {
        const measured = typeof ctx.measureText === 'function' ? ctx.measureText(label) : null;
        labelWidth = measured && Number.isFinite(measured.width)
          ? measured.width
          : label.length * fontSize * 0.9;
      } catch (error) {
        labelWidth = label.length * fontSize * 0.9;
      }
      const iconSize = Math.min(19, h * 0.44);
      const gap = 6;
      const totalWidth = iconSize + gap + labelWidth;
      const startX = x + (w - totalWidth) / 2;
      drawTvIcon(startX + iconSize / 2, textY, iconSize, style.text);
      text(ctx, label, startX + iconSize + gap, textY, fontSize, style.text, 'left', 'bold');
    } else {
      text(ctx, label, x + w / 2, textY, fontSize, style.text, 'center', 'bold');
    }
    if (opt.subLabel) {
      text(ctx, opt.subLabel, x + w / 2, y + h / 2 + 12 + (pressed ? 1 : 0), 10, style.text, 'center');
    }
    if (!opt.disabled) {
      ui.hits.push({ x, y, w, h, action, payload });
    }
  }

  // 所有水果都用几何图形绘制，后续有正式素材时只替换这里。
  function drawOrderFruit(typeId, x, y, size, app) {
    // [2026/12/16] 水果自身颜色与订单卡底色相同，直接绘制会只剩高光。
    // 浅色圆底保证葡萄/山楂等深色水果在彩色订单卡上仍有清晰轮廓。
    drawFruit(typeId, x, y, size, app);
  }

  function drawSyrupOverlay(typeId, x, y, size, app, hasImage) {
    const mask = app && app.assets ? app.assets.get(`syrup.${typeId}`) : null;
    if (mask) {
      const drawSize = size * 1.18;
      ctx.save();
      // [2026/12/19] 糖衣要能看出来是“裹了糖壳”而不是水果串子，但也不能过度发白。
      // 实测对齐：先正常叠加 over 0.30（保留水果本色，只透出即梦壳的奶油糖膜/金线/高光），
      // 再补 screen 0.48 提亮成透亮糖壳；相比早期只 screen 0.72 明显，又不会像 over 0.9 那样糊一大片白边。
      ctx.globalAlpha = 0.3;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(mask, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
      ctx.globalAlpha = 0.48;
      ctx.globalCompositeOperation = 'screen';
      ctx.drawImage(mask, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
      ctx.restore();
      return;
    }

    // 没有正式糖衣蒙版时，用淡金边+高光表现薄糖壳，不把整颗果涂成黄色。
    const s = size;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(176,104,26,0.55)';
    ctx.lineWidth = Math.max(1.2, s * 0.028);
    ctx.beginPath();
    if (typeId === 'pineapple') {
      ctx.arc(0, 0, s * 0.325, -0.05, Math.PI * 0.43);
    } else if (typeId === 'banana') {
      ctx.moveTo(-s * 0.12, -s * 0.27);
      ctx.quadraticCurveTo(-s * 0.21, 0, -s * 0.11, s * 0.25);
    } else {
      ctx.ellipse(0, s * 0.02, s * 0.32, s * 0.34, -0.1, Math.PI * 0.92, Math.PI * 1.98);
    }
    ctx.stroke();
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = 'rgba(255,236,178,0.55)';
    ctx.lineWidth = Math.max(1, s * 0.02);
    ctx.beginPath();
    ctx.ellipse(-s * 0.06, -s * 0.06, s * 0.24, s * 0.29, -0.35, Math.PI * 1.02, Math.PI * 1.58);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-s * 0.13, -s * 0.17, s * 0.09, s * 0.036, -0.45, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,240,0.72)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.15, s * 0.12, Math.max(1.1, s * 0.02), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,242,196,0.56)';
    ctx.fill();
    ctx.restore();
  }

  function drawFruit(typeId, x, y, size, app, options) {
    // [2026/12/18] 锅里泡在糖浆里的水果不叠糖衣（options.syrup === false），
    // 出锅飞行、托盘、订单和签上仍按默认叠加糖衣层。
    const withSyrup = !options || options.syrup !== false;
    const image = app && app.assets ? app.assets.get(`fruit.${typeId}`) : null;
    if (image) {
      // 统一素材画布为正方形；size 是程序回退图的整体参考直径。
      const drawSize = size * 1.18;
      ctx.save();
      ctx.drawImage(image, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
      ctx.restore();
      if (withSyrup) {
        drawSyrupOverlay(typeId, x, y, size, app, true);
      }
      return;
    }
    const type = ITEM_TYPES[typeId];
    const color = type.color;
    const s = size;
    ctx.save();
    ctx.translate(x, y);

    // [2026/12/16] 所有回退图也遵循“一个可穿签单果”，
    // 不再画多颗果簇、整串葡萄、带皮整果或完整水果加切面。
    if (typeId === 'hawthorn') {
      ctx.beginPath();
      ctx.arc(0, s * 0.03, s * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-s * 0.1, -s * 0.08, s * 0.075, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.62)';
      ctx.fill();
      ctx.fillStyle = 'rgba(255,226,190,0.75)';
      for (let i = 0; i < 5; i += 1) {
        const angle = i * 1.26 + 0.4;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * s * 0.22, s * 0.03 + Math.sin(angle) * s * 0.2, Math.max(1, s * 0.014), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, -s * 0.3, s * 0.035, 0, Math.PI * 2);
      ctx.fillStyle = '#8E302C';
      ctx.fill();
    } else if (typeId === 'strawberry') {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.42);
      ctx.quadraticCurveTo(-s * 0.43, s * 0.08, -s * 0.31, -s * 0.2);
      ctx.quadraticCurveTo(0, -s * 0.34, s * 0.31, -s * 0.2);
      ctx.quadraticCurveTo(s * 0.43, s * 0.08, 0, s * 0.42);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.25, s * 0.09, s * 0.035, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#B94755';
      ctx.fill();
      for (let i = 0; i < 6; i += 1) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        ctx.beginPath();
        ctx.arc((col - 1) * s * 0.16, s * (-0.04 + row * 0.16), s * 0.022, 0, Math.PI * 2);
        ctx.fillStyle = '#FFE2B5';
        ctx.fill();
      }
    } else if (typeId === 'grape') {
      ctx.beginPath();
      ctx.ellipse(0, s * 0.03, s * 0.3, s * 0.35, -0.08, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-s * 0.09, -s * 0.09, s * 0.07, s * 0.1, -0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(241,255,205,0.62)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -s * 0.3, s * 0.035, 0, Math.PI * 2);
      ctx.fillStyle = '#527A2E';
      ctx.fill();
    } else if (typeId === 'orange') {
      ctx.beginPath();
      ctx.moveTo(-s * 0.18, -s * 0.32);
      ctx.quadraticCurveTo(s * 0.36, -s * 0.22, s * 0.28, s * 0.17);
      ctx.quadraticCurveTo(s * 0.18, s * 0.4, -s * 0.18, s * 0.3);
      ctx.quadraticCurveTo(s * 0.08, s * 0.04, -s * 0.18, -s * 0.32);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,244,210,0.8)';
      ctx.lineWidth = Math.max(1.2, s * 0.025);
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.1, s * 0.24);
        ctx.quadraticCurveTo(s * 0.02, i * s * 0.08, s * 0.17, -s * 0.2);
        ctx.stroke();
      }
    } else if (typeId === 'apple') {
      // 整只光秃红苹果：正式图已经去掉果梗和叶子，回退图也不画，只留顶部小凹窝。
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.25);
      ctx.bezierCurveTo(-s * 0.18, -s * 0.4, -s * 0.39, -s * 0.23, -s * 0.35, s * 0.04);
      ctx.bezierCurveTo(-s * 0.32, s * 0.29, -s * 0.12, s * 0.39, 0, s * 0.32);
      ctx.bezierCurveTo(s * 0.12, s * 0.39, s * 0.32, s * 0.29, s * 0.35, s * 0.04);
      ctx.bezierCurveTo(s * 0.39, -s * 0.23, s * 0.18, -s * 0.4, 0, -s * 0.25);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.26, s * 0.12, s * 0.035, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(120,32,28,0.55)';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-s * 0.14, -s * 0.08, s * 0.07, s * 0.11, 0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,236,218,0.5)';
      ctx.fill();
    } else if (typeId === 'kiwi') {
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.33, s * 0.29, -0.12, 0, Math.PI * 2);
      ctx.fillStyle = '#91AD55';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.11, s * 0.09, -0.12, 0, Math.PI * 2);
      ctx.fillStyle = '#E8E7B0';
      ctx.fill();
      for (let i = 0; i < 10; i += 1) {
        const angle = i * Math.PI / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * s * 0.21, Math.sin(angle) * s * 0.17, Math.max(1, s * 0.018), 0, Math.PI * 2);
        ctx.fillStyle = '#3F3527';
        ctx.fill();
      }
    } else if (typeId === 'banana') {
      fillRound(ctx, -s * 0.17, -s * 0.33, s * 0.34, s * 0.66, s * 0.16, color);
      ctx.strokeStyle = 'rgba(151,121,45,0.38)';
      ctx.lineWidth = Math.max(1, s * 0.022);
      ctx.beginPath();
      ctx.moveTo(-s * 0.04, -s * 0.24);
      ctx.lineTo(-s * 0.04, s * 0.24);
      ctx.moveTo(s * 0.07, -s * 0.22);
      ctx.lineTo(s * 0.07, s * 0.22);
      ctx.stroke();
      fillRound(ctx, -s * 0.13, -s * 0.35, s * 0.26, s * 0.07, s * 0.03, '#C7A34A');
    } else if (typeId === 'pineapple') {
      // 四分之一菠萝块：只画90度扇形，两条直切边清楚，不画完整圆环。
      ctx.rotate(-Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, s * 0.36, 0, Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = '#65834B';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, s * 0.31, 0, Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(151,105,35,0.45)';
      ctx.lineWidth = Math.max(1, s * 0.018);
      for (let i = 1; i <= 3; i += 1) {
        const angle = i * Math.PI / 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * s * 0.08, Math.sin(angle) * s * 0.08);
        ctx.lineTo(Math.cos(angle) * s * 0.28, Math.sin(angle) * s * 0.28);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,244,196,0.8)';
      ctx.lineWidth = Math.max(1.5, s * 0.026);
      ctx.beginPath();
      ctx.moveTo(s * 0.035, s * 0.035);
      ctx.lineTo(s * 0.25, s * 0.035);
      ctx.moveTo(s * 0.035, s * 0.035);
      ctx.lineTo(s * 0.035, s * 0.25);
      ctx.stroke();
    } else if (typeId === 'cherry_tomato') {
      // 圣女果：橙红色小椭圆，顶部一个小绿蒂点。
      ctx.beginPath();
      ctx.ellipse(0, s * 0.03, s * 0.25, s * 0.31, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-s * 0.08, -s * 0.08, s * 0.07, s * 0.1, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,240,220,0.72)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(s * 0.02, -s * 0.27, s * 0.045, 0, Math.PI * 2);
      ctx.fillStyle = '#5D8A3A';
      ctx.fill();
    } else if (typeId === 'mango') {
      // 芒果：金黄色圆角方块果肉丁。
      fillRound(ctx, -s * 0.28, -s * 0.28, s * 0.56, s * 0.56, s * 0.14, color);
      ctx.save();
      ctx.rotate(-0.5);
      fillRound(ctx, -s * 0.2, -s * 0.2, s * 0.26, s * 0.1, s * 0.05, 'rgba(255,240,190,0.55)');
      ctx.restore();
    } else if (typeId === 'dragonfruit') {
      // 火龙果：去皮的中间果肉块，乳白带一点淡粉、布满黑色小籽，没有玫红外皮。
      fillRound(ctx, -s * 0.28, -s * 0.28, s * 0.56, s * 0.56, s * 0.12, '#FFF4EE');
      strokeRound(ctx, -s * 0.28, -s * 0.28, s * 0.56, s * 0.56, s * 0.12, 'rgba(190,110,130,0.45)', 1.5);
      fillRound(ctx, -s * 0.21, -s * 0.2, s * 0.42, s * 0.4, s * 0.09, '#FCE7EA');
      for (let i = 0; i < 9; i += 1) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        ctx.beginPath();
        ctx.arc(s * (-0.14 + col * 0.14), s * (-0.12 + row * 0.12), Math.max(1, s * 0.02), 0, Math.PI * 2);
        ctx.fillStyle = '#3B2B36';
        ctx.fill();
      }
      fillRound(ctx, -s * 0.17, -s * 0.23, s * 0.16, s * 0.06, s * 0.03, 'rgba(255,255,255,0.75)');
    } else if (typeId === 'yellow_peach') {
      // 黄桃：去皮 1/4 球，去掉果核后的中空凹腔（和 batch 8025 正式图一致）。
      ctx.beginPath();
      ctx.arc(0, s * 0.02, s * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(214,122,26,0.55)';
      ctx.lineWidth = Math.max(1, s * 0.022);
      ctx.beginPath();
      ctx.moveTo(0, s * 0.02);
      ctx.lineTo(s * 0.24, -s * 0.26);
      ctx.moveTo(0, s * 0.02);
      ctx.lineTo(-s * 0.12, s * 0.34);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, s * 0.02, s * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = '#D97A1F';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-s * 0.16, -s * 0.12, s * 0.08, s * 0.12, -0.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,244,214,0.55)';
      ctx.fill();
    } else if (typeId === 'watermelon') {
      // 西瓜：去皮三角形 1/4 片，红瓤黑籽。
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.38);
      ctx.lineTo(s * 0.36, s * 0.28);
      ctx.quadraticCurveTo(0, s * 0.44, -s * 0.36, s * 0.28);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.04, -s * 0.3);
      ctx.lineTo(-s * 0.2, s * 0.26);
      ctx.quadraticCurveTo(-s * 0.24, s * 0.3, -s * 0.12, s * 0.32);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.26)';
      ctx.fill();
      ctx.fillStyle = '#4A2620';
      [[-0.1, 0.08], [0.02, 0.16], [0.13, 0.08], [-0.02, -0.04]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.ellipse(s * dx, s * dy, s * 0.022, s * 0.034, 0.3, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (typeId === 'red_date') {
      // 红枣：深红椭圆带纵向褶皱纹。
      ctx.beginPath();
      ctx.ellipse(0, s * 0.02, s * 0.26, s * 0.36, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = 'rgba(96,20,18,0.55)';
      ctx.lineWidth = Math.max(1, s * 0.022);
      [-0.12, 0, 0.12].forEach(offset => {
        ctx.beginPath();
        ctx.moveTo(s * offset, -s * 0.2);
        ctx.quadraticCurveTo(s * (offset + 0.05), 0, s * offset, s * 0.24);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.ellipse(-s * 0.08, -s * 0.11, s * 0.06, s * 0.1, -0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,206,190,0.42)';
      ctx.fill();
    } else if (typeId === 'purple_grape') {
      // 紫葡萄：单颗竖椭圆紫果，带果粉柔光。
      ctx.beginPath();
      ctx.ellipse(0, s * 0.02, s * 0.25, s * 0.33, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-s * 0.08, -s * 0.1, s * 0.08, s * 0.13, -0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(235,225,245,0.55)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -s * 0.27, s * 0.045, 0, Math.PI * 2);
      ctx.fillStyle = '#4B6B35';
      ctx.fill();
    } else if (typeId === 'mulberry') {
      // 桑葚：紫黑色长椭圆，带小颗粒亮点。
      ctx.beginPath();
      ctx.ellipse(0, s * 0.04, s * 0.2, s * 0.33, 0.12, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      for (let i = 0; i < 7; i += 1) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        ctx.beginPath();
        ctx.arc((col ? 1 : -1) * s * 0.06, s * (-0.16 + row * 0.13), Math.max(1, s * 0.06), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(196,168,228,0.5)';
        ctx.fill();
      }
    } else if (typeId === 'pear') {
      // 梨子：去皮的大只梨形，上窄下宽，奶油黄色果肉。
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.34);
      ctx.bezierCurveTo(-s * 0.14, -s * 0.2, -s * 0.34, -s * 0.02, -s * 0.31, s * 0.18);
      ctx.bezierCurveTo(-s * 0.28, s * 0.37, -s * 0.1, s * 0.42, 0, s * 0.38);
      ctx.bezierCurveTo(s * 0.1, s * 0.42, s * 0.28, s * 0.37, s * 0.31, s * 0.18);
      ctx.bezierCurveTo(s * 0.34, -s * 0.02, s * 0.14, -s * 0.2, 0, -s * 0.34);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-s * 0.12, s * 0.08, s * 0.07, s * 0.11, 0.25, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,252,235,0.66)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -s * 0.3, s * 0.035, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(150,132,72,0.5)';
      ctx.fill();
    } else if (typeId === 'cantaloupe') {
      // 哈密瓜：去皮的四分之一扇形块，浅绿与乳白相间。
      ctx.rotate(-Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, s * 0.34, 0, Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, s * 0.28, 0, Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = '#EEF4DC';
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,150,80,0.55)';
      ctx.lineWidth = Math.max(1, s * 0.018);
      for (let i = 1; i <= 3; i += 1) {
        const angle2 = i * Math.PI / 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle2) * s * 0.08, Math.sin(angle2) * s * 0.08);
        ctx.lineTo(Math.cos(angle2) * s * 0.3, Math.sin(angle2) * s * 0.3);
        ctx.stroke();
      }
    } else if (typeId === 'starfruit') {
      // 杨桃：五角星切片，黄绿色果肉，中心浅色小星芯。
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const angle = -Math.PI / 2 + (i * Math.PI) / 5;
        const radius = i % 2 === 0 ? s * 0.38 : s * 0.17;
        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius + s * 0.02;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, s * 0.02, s * 0.1, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,250,205,0.75)';
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, s * 0.03, s * 0.31, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-s * 0.09, -s * 0.08, s * 0.065, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(220,235,255,0.5)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -s * 0.27, s * 0.045, 0, Math.PI * 2);
      ctx.fillStyle = '#344B78';
      ctx.fill();
    }

    ctx.restore();
    if (withSyrup) {
      drawSyrupOverlay(typeId, x, y, size, app, false);
    }
  }

  // [2026/12/16] 成品不再使用“三颗山楂”的整根静态图，
  // 而是同一根竹签 + 每个订单真实水果类型的单果逐层合成。
  function drawBareSkewer(x, top, length, width, app) {
    const image = app && app.assets ? app.assets.get('skewer.stick') : null;
    if (image) {
      const drawWidth = Math.max(5, length * 128 / 512);
      ctx.save();
      ctx.drawImage(image, x - drawWidth / 2, top - 4, drawWidth, length + 8);
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#C99A58';
    ctx.lineWidth = width || 3;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + length);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,235,178,0.65)';
    ctx.lineWidth = Math.max(1, (width || 3) * 0.32);
    ctx.beginPath();
    ctx.moveTo(x - (width || 3) * 0.18, top + 4);
    ctx.lineTo(x - (width || 3) * 0.18, top + length - 5);
    ctx.stroke();
    ctx.restore();
  }

  function drawFruitOnSkewer(typeId, x, y, radius, alpha, app) {
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    // radius 是签上果肉的目标半径；drawFruit 的正方形素材四周约有15%留白，
    // 因此这里除以0.78，让实际看到的果肉足够大，而不是把整张透明画布当果实。
    drawFruit(typeId, x, y, radius * 2 / 0.78, app);

    // 签上的成品比锅里的水果多一层透亮糖壳。高光位置统一在左上，
    // 只点一小块，不把水果本来的纹理和种类特征盖住。
    ctx.globalCompositeOperation = 'screen';
    ctx.beginPath();
    ctx.ellipse(
      x - radius * 0.32,
      y - radius * 0.38,
      Math.max(1.4, radius * 0.23),
      Math.max(0.8, radius * 0.105),
      -0.45,
      0,
      Math.PI * 2,
    );
    ctx.fillStyle = 'rgba(255,255,238,0.52)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - radius * 0.12, y - radius * 0.5, Math.max(0.8, radius * 0.075), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill();
    if (typeId !== 'pineapple' && typeId !== 'banana') {
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.82, Math.PI * 0.12, Math.PI * 0.72);
      ctx.strokeStyle = 'rgba(255,208,111,0.32)';
      ctx.lineWidth = Math.max(0.8, radius * 0.09);
      ctx.stroke();
    }
    ctx.restore();
  }

  function skewerFruitRadius(target, totalUnits, units) {
    // [2026/12/19] 签上所有普通水果统一按 3 件单（山楂 3 颗）的大小来画：
    // 3/4/5/6 件只在顶部 3/4 里挤得更紧、彼此压着填满水果段，不再把 6 件单的水果缩得很小，
    // 也不让水果之间或两端露出竹签。苹果/梨占 2 格，保持比普通果大一圈（1.38 倍）。
    const span = Math.max(18, Number(target.fruitSpan) || 18);
    const ordinary = span / 6;
    return ordinary * (units > 1 ? 1.38 : 1);
  }

  function drawTanghulu(x, y, scale, typeId, filled, app) {
    const s = scale || 1;
    const count = filled === undefined ? 3 : filled;
    drawBareSkewer(x, y - 44 * s, 92 * s, 3 * s, app);
    // 装饰串也遵守1/3/5：1号在最上，5号在最下。
    [-28, 0, 28].forEach((dy, index) => {
      if (index < count) drawFruitOnSkewer(typeId || 'hawthorn', x, y + dy * s, 12 * s, 1, app);
    });
  }

  // 启动画面：游戏名称、“进入游戏”按钮、健康游戏忠告、适龄提示与隐私协议入口。
  // 软著补正要求文档能体现游戏健康忠告与完整流程，因此放在首页之前作为首屏。
  function drawSplash(app, ui, W, H, top, bottom) {
    drawBackground(W, H, true, app);
    drawLights(W, top);

    const compact = H < 640;
    const footerH = compact ? 152 : 162;
    const footerY = bottom - footerH;
    const titleSize = compact ? 30 : Math.min(42, Math.round(W * 0.1));
    const titleY = top + (compact ? 46 : 78);
    const subtitleY = titleY + (compact ? 26 : 34);

    text(ctx, '消消糖葫芦', W / 2, titleY, titleSize, COLORS.cream, 'center', 'bold');
    text(ctx, '从果堆里找出订单水果，按单穿成糖葫芦', W / 2, subtitleY, compact ? 12 : 13, '#D9BDA6', 'center');

    const artScale = compact ? 0.86 : Math.min(1.2, W / 330);
    const artSize = 92 * artScale;
    const btnW = Math.min(260, W - 64);
    const btnH = compact ? 50 : 56;
    const gap = compact ? 14 : 20;
    const regionTop = subtitleY + (compact ? 16 : 24);
    const regionBottom = footerY - 12;
    const contentH = artSize + gap + btnH;
    const contentTop = Math.max(regionTop, regionTop + (regionBottom - regionTop - contentH) / 2);
    const artCenterY = contentTop + artSize / 2;
    const btnY = contentTop + artSize + gap;

    drawTanghulu(W / 2, artCenterY, artScale, 'hawthorn', 3, app);

    drawButton(ui, (W - btnW) / 2, btnY, btnW, btnH, '进入游戏', 'enterGame', null, {
      buttonSet: 'primary',
      fontSize: compact ? 18 : 20,
      radius: 16,
    });

    fillRound(ctx, 16, footerY, W - 32, footerH, 15, 'rgba(255,247,232,0.09)');
    text(ctx, '健康游戏忠告', W / 2, footerY + 16, 12, COLORS.gold, 'center', 'bold');
    const advice = [
      '抵制不良游戏，拒绝盗版游戏。',
      '注意自我保护，谨防受骗上当。',
      '适度游戏益脑，沉迷游戏伤身。',
      '合理安排时间，享受健康生活。',
    ];
    advice.forEach((line, index) => {
      text(ctx, line, W / 2, footerY + 35 + index * 14, 10.5, '#E7D3BD', 'center');
    });
    text(ctx, '适龄提示：本游戏适合 8 周岁及以上用户使用', W / 2, footerY + 94, 10, '#D9BDA6', 'center');
    // [2026/12/24] 8+ 适龄提示徽标占位；后续有官方图标时替换这里即可。
    fillRound(ctx, 30, footerY + 82, 26, 22, 5, '#F2C14E');
    text(ctx, '8+', 43, footerY + 93, 10, '#4B2B21', 'center', 'bold');

    drawButton(ui, 28, footerY + 106, 112, 40, '隐私协议', 'openPrivacy', null, {
      buttonSet: 'secondary',
      fontSize: 13,
      radius: 11,
    });
    text(ctx, '消消糖葫芦游戏软件 V1.1', W - 28, footerY + 126, 10, '#CBB59F', 'right');
  }

  // 隐私协议弹窗：按惯例列出信息收集、本地存储、第三方、未成年人、开发者与联系。
  function drawPrivacyModal(app, ui, W, H) {
    drawModalMask(W, H);
    const w = Math.min(336, W - 32);
    const sections = [
      { head: '一、信息收集', lines: ['本游戏为单机休闲游戏，不收集个人信息，', '无需注册登录。'] },
      { head: '二、本地存储', lines: ['仅在设备本地保存游戏进度与最佳成绩，', '用于恢复进度和显示成绩。'] },
      {
        head: '三、广告与第三方服务',
        lines: ['本游戏接入抖音小游戏广告服务（激励视频、', '插屏广告、Banner），由平台提供并展示；', '相关信息处理以平台隐私保护指引为准。'],
      },
      { head: '四、权限与信息', lines: ['除广告服务外，不申请其他系统权限，', '不向其他第三方提供个人信息。'] },
      { head: '五、未成年人保护', lines: ['本游戏适合8周岁及以上用户使用，', '未成年人请在监护人指导下使用。'] },
      {
        head: '六、开发者与联系',
        lines: ['开发者：合肥云皆传数字科技有限公司', '如有疑问，可通过抖音小游戏平台内', '开发者联系方式反馈。'],
      },
    ];
    const lineH = 16;
    let bodyH = 0;
    sections.forEach(section => {
      bodyH += 15 + section.lines.length * lineH + 5;
    });
    const h = 92 + bodyH + 60;
    const x = (W - w) / 2;
    const y = Math.max(24, (H - h) / 2);

    fillRound(ctx, x, y, w, h, 22, COLORS.cream);
    text(ctx, '隐私协议', x + w / 2, y + 32, 20, COLORS.ink, 'center', 'bold');
    text(ctx, '更新日期：2026-12-24  生效日期：2026-12-24', x + w / 2, y + 54, 9, '#8B624D', 'center');

    let cy = y + 74;
    sections.forEach(section => {
      text(ctx, section.head, x + 24, cy, 11.5, '#75452F', 'left', 'bold');
      cy += 15;
      section.lines.forEach(line => {
        text(ctx, line, x + 24, cy, 10, COLORS.muted, 'left');
        cy += lineH;
      });
      cy += 5;
    });

    drawButton(ui, x + 24, y + h - 58, w - 48, 44, '我知道了', 'closePrivacy', null, {
      buttonSet: 'primary',
      fontSize: 15,
    });
  }

  // [2026/12/24] 设置弹窗：音效开关、隐私协议常驻入口、清除本地记录。
  function drawSettingsModal(app, ui, W, H) {
    drawModalMask(W, H);
    const w = Math.min(320, W - 32);
    const h = 318;
    const x = (W - w) / 2;
    const y = Math.max(30, (H - h) / 2);
    fillRound(ctx, x, y, w, h, 22, COLORS.cream);
    text(ctx, '设置', x + w / 2, y + 34, 21, COLORS.ink, 'center', 'bold');
    text(ctx, '消消糖葫芦 V1.1', x + w / 2, y + 58, 10, COLORS.muted, 'center');

    const btnX = x + 24;
    const btnW = w - 48;
    let cy = y + 80;
    drawButton(ui, btnX, cy, btnW, 46, `音效：${app.settings && app.settings.soundOn === false ? '关' : '开'}`, 'toggleSound', null, {
      fontSize: 15,
      buttonSet: 'secondary',
    });
    cy += 54;
    drawButton(ui, btnX, cy, btnW, 46, '隐私协议', 'openPrivacy', null, {
      fontSize: 15,
      buttonSet: 'secondary',
    });
    cy += 54;
    if (app.settingsClearConfirm) {
      text(ctx, '清除后练习解锁和最佳成绩都会清空', x + w / 2, cy + 6, 10, COLORS.red, 'center');
      const halfW = (btnW - 10) / 2;
      drawButton(ui, btnX, cy + 18, halfW, 44, '确认清除', 'clearSave', null, {
        fontSize: 14,
        buttonSet: 'primary',
      });
      drawButton(ui, btnX + halfW + 10, cy + 18, halfW, 44, '先不清', 'cancelClearSave', null, {
        fontSize: 14,
        buttonSet: 'secondary',
      });
    } else {
      drawButton(ui, btnX, cy, btnW, 46, '清除本地记录', 'clearSave', null, {
        fontSize: 15,
        buttonSet: 'secondary',
      });
    }
    drawButton(ui, btnX, y + h - 58, btnW, 44, '关闭', 'closeSettings', null, {
      fontSize: 15,
      buttonSet: 'primary',
    });
  }

  function drawHome(app, ui, W, H, top, bottom) {
    drawBackground(W, H, true, app);
    drawLights(W, top);

    text(ctx, '消消糖葫芦', 20, top + 48, 29, COLORS.cream, 'left', 'bold');
    text(ctx, '从果堆里找出订单水果，按单穿成糖葫芦', 21, top + 77, 13, '#D9BDA6');

    // 首页右上角常驻：分享成绩/邀请好友 + 设置（隐私协议、音效、清除记录）。
    const cornerW = 46;
    const cornerH = 40;
    const cornerY = top + 24;
    drawButton(ui, W - 16 - cornerW, cornerY, cornerW, cornerH, '设置', 'openSettings', null, {
      buttonSet: 'secondary',
      fontSize: 11,
      radius: 11,
    });
    drawButton(ui, W - 16 - cornerW * 2 - 6, cornerY, cornerW, cornerH, '分享', 'share', null, {
      buttonSet: 'secondary',
      fontSize: 11,
      radius: 11,
    });

    const bannerReserve = app.adBannerActive ? AD_CONFIG.bannerReserveHeight : 0;
    const contentBottom = bottom - bannerReserve;
    const footerH = 74;
    const contentY = top + 98;
    const footerY = contentBottom - footerH;
    const available = Math.max(260, footerY - contentY - 14);
    const cardH = Math.min(280, Math.max(136, (available - 12) / 2));
    const compactCard = cardH < 160;
    let y = contentY;

    MODE_ORDER.forEach(modeKey => {
      const mode = MODES[modeKey];
      const locked = modeKey === 'challenge' && !app.save.practiceCompleted;
      const best = app.save.best && app.save.best[modeKey];
      const practice = modeKey === 'practice';
      const cardColor = locked ? 'rgba(216,203,184,0.72)' : (practice ? 'rgba(255,245,227,0.76)' : 'rgba(249,230,200,0.76)');
      const accent = practice ? COLORS.red : '#7B5B91';

      fillRound(ctx, 16, y, W - 32, cardH, 20, cardColor);
      const cardArt = locked ? null : (practice ? 'stall.syrup_pot' : 'result.skewer_stand');
      if (cardArt) {
        ctx.save();
        roundRect(ctx, 16, y, W - 32, cardH, 20);
        ctx.clip();
        ctx.globalAlpha = 0.34;
        drawAssetCover(app, cardArt, W - 150, y + 4, 138, cardH - 16, true);
        ctx.restore();
      }
      fillRound(ctx, 16, y, 8, cardH, 4, locked ? '#B4A58F' : accent);

      ctx.beginPath();
      ctx.arc(W - 66, y + 58, 34, 0, Math.PI * 2);
      ctx.fillStyle = locked ? '#C7B9A4' : 'rgba(183,70,60,0.1)';
      ctx.fill();
      if (locked) {
        if (!drawAssetCover(app, 'ui.icon.lock', W - 91, y + 25, 50, 50, true)) {
          fillRound(ctx, W - 82, y + 45, 32, 25, 6, '#8F7E6B');
          ctx.strokeStyle = '#8F7E6B';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(W - 66, y + 45, 10, Math.PI, 0);
          ctx.stroke();
        }
      } else {
        drawTanghulu(W - 66, y + 56, 0.72, practice ? 'hawthorn' : 'strawberry', 3, app);
      }

      text(ctx, mode.name, 36, y + (compactCard ? 29 : 35), 22, locked ? '#837665' : COLORS.ink, 'left', 'bold');
      text(
        ctx,
        practice ? '9种水果 · 16单 · 六格入门' : '20种水果 · 70单 · 六层挑战',
        37,
        y + (compactCard ? 54 : 64),
        13,
        locked ? '#948674' : COLORS.muted,
      );
      text(
        ctx,
        best ? `最佳 ${formatTime(best.bestSeconds)} · ${best.moves}次拿取` : (locked ? '完成练习串摊后开放' : '第一次出摊，先从练习开始'),
        37,
        y + (compactCard ? 76 : 91),
        12,
        locked ? '#948674' : '#7B5B48',
      );

      const buttonW = W - 72;
      const buttonH = 40;
      const buttonY = y + cardH - 50;
      drawButton(ui, 36, buttonY, buttonW, buttonH,
        locked ? '先完成练习' : (best ? '再玩一次' : (practice ? '开始练习' : '开始挑战')),
        'startMode', modeKey,
        {
          buttonSet: practice ? 'primary' : 'green',
          locked,
          fontSize: 15,
          radius: 12,
        });
      y += cardH + 12;
    });

    fillRound(ctx, 16, footerY, W - 32, footerH, 15, 'rgba(255,247,232,0.09)');
    text(ctx, '怎么玩', 30, footerY + 17, 12, COLORS.gold, 'left', 'bold');
    text(ctx, '点锅里的水果；糖葫芦从下往上串，串对自动穿好，串错进托盘。', 30, footerY + 37, 11, '#E7D3BD');
    text(ctx, '水果会碰撞滚动；看不清就别盲点，其他水果进托盘。', 30, footerY + 56, 11, '#CBB59F');

    // 配置了 Banner 广告位时在底部留出一条广告区；原生广告会盖在上面，
    // 加载不出来时显示小电视机占位，不挡卡片和玩法说明。
    if (app.adBannerActive) {
      const bannerY = contentBottom + 4;
      const bannerH = Math.max(40, bottom - bannerY - 4);
      fillRound(ctx, 16, bannerY, W - 32, bannerH, 12, 'rgba(255,247,232,0.10)');
      strokeRound(ctx, 16, bannerY, W - 32, bannerH, 12, 'rgba(255,247,232,0.16)', 1);
      drawTvIcon(W / 2 - 24, bannerY + bannerH / 2, 18, '#D9BDA6');
      text(ctx, '广告', W / 2 + 14, bannerY + bannerH / 2, 11, '#CBB59F', 'center');
    }

    const now = app.now ? app.now() : Date.now();
    if (app.toast && now < app.toast.until) {
      const toastW = Math.min(W - 56, 286);
      const toastX = (W - toastW) / 2;
      const toastY = contentY + 14;
      fillRound(ctx, toastX, toastY, toastW, 38, 11, 'rgba(65,38,29,0.94)');
      text(ctx, app.toast.message, W / 2, toastY + 19, 12, '#FFF8E9', 'center', 'bold');
    }
  }

  function drawCustomerAvatar(app, customer, cx, cy, radius) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF8E9';
    ctx.fill();
    ctx.strokeStyle = 'rgba(117,69,47,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();
    const image = app.assets ? app.assets.get(`customer.${customer.id}`) : null;
    if (image) {
      ctx.drawImage(image, cx - radius, cy - radius, radius * 2, radius * 2);
    } else {
      // 没有头像图片时的简洁程序脸；不依赖外部资源，也不会白屏。
      ctx.fillStyle = customer.color;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      ctx.beginPath();
      ctx.arc(cx, cy - radius * 0.12, radius * 0.52, 0, Math.PI * 2);
      ctx.fillStyle = '#F3D1AE';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - radius * 0.2, cy - radius * 0.16, 1.6, 0, Math.PI * 2);
      ctx.arc(cx + radius * 0.2, cy - radius * 0.16, 1.6, 0, Math.PI * 2);
      ctx.fillStyle = '#4B2B21';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy + radius * 0.08, radius * 0.2, 0.1, Math.PI - 0.1);
      ctx.strokeStyle = '#8E4B3E';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCustomers(app, geometry) {
    // 顾客头像已经并入每一行订单，这里不再额外占用一行。
  }

  function completeRecipeSlots(container) {
    return recipes.recipeSequence(recipes.recipeEntries(container), ITEM_TYPES, container.sequencePattern)
      .map(entry => ({ ...entry, filled: true }));
  }

  // [2026/12/19] 在竖直局部坐标里画一整根糖葫芦：
  // 竹签固定总长 stickLength，顶部 3/4 排水果、底部 1/4 留手持位；
  // 不管这一单占 3/4/5/6 格，都在水果段里按占格紧密排满，不再有 1/3/5 那种分散空位。
  function drawSkewerShape(app, container, x, top, stickLength, completeOnly) {
    const totalUnits = container.units || container.capacity;
    const fruitSpan = stickLength * 0.75;
    const target = { x, top, fruitTop: 0, fruitSpan };
    drawBareSkewer(x, top - 6, stickLength + 12, 2, app);
    const slots = completeOnly
      ? completeRecipeSlots(container)
      : recipes.buildSkewerSlots(container, ITEM_TYPES);
    // 从下往上串：找出最靠下还没串的空槽，用金色圆圈标出来，提醒玩家下一颗该串哪。
    let nextUnitIndex = null;
    if (!completeOnly) {
      slots.forEach((slot, index) => {
        const unitPos = slot.unitIndex === undefined ? index : slot.unitIndex;
        if (!slot.filled && (nextUnitIndex === null || unitPos > nextUnitIndex)) {
          nextUnitIndex = unitPos;
        }
      });
    }
    let fallbackUnit = 0;
    slots.forEach(slot => {
      const slotUnitIndex = slot.unitIndex === undefined ? fallbackUnit : slot.unitIndex;
      const p = pointOnSkewer(target, slotUnitIndex, totalUnits, slot.units);
      const r = skewerFruitRadius(target, totalUnits, slot.units);
      if (slot.filled) {
        drawFruitOnSkewer(slot.type, p.x, p.y, r, completeOnly ? 0.9 : 1, app);
      } else {
        const isNext = !completeOnly && slotUnitIndex === nextUnitIndex;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(1.8, r * (isNext ? 0.62 : 0.46)), 0, Math.PI * 2);
        ctx.fillStyle = isNext ? 'rgba(243,196,91,0.28)' : 'rgba(139,98,77,0.10)';
        ctx.fill();
        ctx.strokeStyle = isNext ? 'rgba(243,196,91,0.95)' : 'rgba(139,98,77,0.3)';
        ctx.lineWidth = isNext ? 1.4 : 1;
        ctx.stroke();
      }
      fallbackUnit += slot.units;
    });
  }

  // 竖直签：top 是签尖（水果段起点），length 是整根竹签长度（含底部 1/4 手持位）。
  function drawOrderSkewer(app, container, x, top, length, targetKey, completeOnly) {
    const stickLength = Math.max(24, length);
    const fruitSpan = stickLength * 0.75;
    drawSkewerShape(app, container, x, top, stickLength, completeOnly);
    if (!completeOnly) {
      app.skewerTargets[targetKey] = {
        x,
        top,
        fruitTop: 0,
        fruitSpan,
        totalUnits: container.units || container.capacity,
      };
    }
  }

  // 横放签 = 竖串整体顺时针转 90°（签尖在右、签柄在左），只转画布坐标系，排布完全沿用上面。
  function drawOrderSkewerHorizontal(app, container, x, y, w, h, targetKey, completeOnly) {
    const stickLength = Math.max(24, w - 16);
    const fruitSpan = stickLength * 0.75;
    const tipX = x + w - 8;
    const axisY = y + h / 2;
    ctx.save();
    ctx.translate(tipX, axisY);
    ctx.rotate(Math.PI / 2);
    drawSkewerShape(app, container, 0, 0, stickLength, completeOnly);
    ctx.restore();
    if (!completeOnly) {
      app.skewerTargets[targetKey] = {
        horizontal: true,
        tipX,
        axisY,
        fruitSpan,
        totalUnits: container.units || container.capacity,
      };
    }
  }

  function drawOrderPanel(app, geometry) {
    const game = app.game;
    const { x, y, w, h } = geometry.order;
    fillRound(ctx, x, y, w, h, 14, 'rgba(255,250,240,0.78)');
    strokeRound(ctx, x, y, w, h, 14, 'rgba(255,244,220,0.48)', 1);
    app.skewerTargets = {};
    app.orderCards = {};

    const activeIds = game.active[CHANNEL] || [];
    const cardGap = geometry.compact ? 5 : 7;
    const cardW = (w - cardGap * 2) / 3;
    const cardY = y + 6;
    const cardH = h - 12;

    for (let index = 0; index < 3; index += 1) {
      const cx = x + index * (cardW + cardGap);
      const containerId = activeIds[index];
      if (!containerId) {
        fillRound(ctx, cx, cardY, cardW, cardH, 10, '#F0E7D8');
        text(ctx, '等待下一位', cx + cardW / 2, cardY + cardH / 2, 10, '#A39380', 'center');
        continue;
      }

      const container = game.containers[containerId];
      const entries = recipes.recipeEntries(container);
      const firstType = ITEM_TYPES[entries[0].type];
      fillRound(ctx, cx, cardY, cardW, cardH, 10, 'rgba(255,253,247,0.76)');
      strokeRound(ctx, cx, cardY, cardW, cardH, 10, firstType.color, 1.35);
      // [2026/12/19] 记录每张订单卡的位置，拖拽时用来判定拖到了哪位客人的串子上。
      app.orderCards[containerId] = { x: cx, y: cardY, w: cardW, h: cardH };
      if (app.drag && app.drag.targetContainerId === containerId) {
        strokeRound(ctx, cx - 1, cardY - 1, cardW + 2, cardH + 2, 11, '#F3C45B', 2.6);
      }

      const customer = customerForOrder(orderIndex(containerId));
      const avatarR = geometry.compact ? 14 : 16;
      const avatarX = cx + avatarR + 7;
      const avatarCY = cardY + avatarR + 7;
      drawCustomerAvatar(app, customer, avatarX, avatarCY, avatarR);
      text(ctx, customer.name, avatarX, cardY + avatarR * 2 + 13, 8, COLORS.muted, 'center', 'bold');

      const totalCount = container.capacity;
      const infoX = avatarX + avatarR + 6;
      text(ctx, `${container.filled}/${totalCount}`, infoX, cardY + 17, geometry.compact ? 11 : 12, COLORS.green, 'left', 'bold');
      text(ctx, '制作中', infoX, cardY + 30, 7.5, COLORS.muted, 'left');

      // [2026/12/19] 上方竖着展示“串好了的”成品糖葫芦（顾客要的完成样）；
      // 下方横着展示离玩家更近的“当前进度”串（等待串起来，已串的果+空位提示）。
      const liveX = cx + cardW - 20;
      const goalTop = cardY + 14;
      const goalLength = cardH * 0.44;
      drawOrderSkewer(app, container, liveX, goalTop, goalLength, `${containerId}.goal`, true);

      const progressY = cardY + cardH * 0.64;
      text(ctx, '当前进度', cx + 8, progressY - 2, 8, COLORS.muted, 'left', 'bold');
      drawOrderSkewerHorizontal(
        app,
        container,
        cx + 5,
        progressY + 2,
        cardW - 10,
        cardH * 0.27,
        containerId,
        false,
      );
    }

    if (app.celebration && (app.now ? app.now() : Date.now()) < app.celebration.until) {
      ctx.save();
      ctx.globalAlpha = 0.94;
      fillRound(ctx, x + w / 2 - 54, y + 2, 108, 25, 12, COLORS.gold);
      text(ctx, '成串啦 +1', x + w / 2, y + 15, 12, COLORS.redDark, 'center', 'bold');
      ctx.restore();
    }
  }

  function drawBoard(app, geometry) {
    const game = app.game;
    if (game.picking === 'pot-physics') {
      drawPotBoard(app, geometry);
      return;
    }

    const board = geometry.board;
    const { x, y, w, h } = board;
    // [2026/12/16] 控制器把屏幕坐标转成归一化坐标后做旋转可见区域命中。
    app.boardRect = { x, y, w, h };

    fillRound(ctx, x - 4, y - 4, w + 8, h + 8, 18, COLORS.wood);
    fillRound(ctx, x, y, w, h, 14, COLORS.board);

    ctx.save();
    roundRect(ctx, x, y, w, h, 14);
    ctx.clip();

    ctx.fillStyle = 'rgba(255,244,214,0.16)';
    for (let i = 0; i < 6; i += 1) {
      const lineY = y + 22 + i * 31;
      ctx.fillRect(x, lineY, w, 1);
    }
    text(ctx, game.modeKey === 'practice' ? '练习果摊' : '夜市果堆', x + 12, y + 14, 10, '#765034', 'left', 'bold');

    const items = game.items
      .filter(item => item.status === 'pile')
      .sort((a, b) => a.z - b.z);

    items.forEach(item => {
      const cardW = item.w * w;
      const cardH = item.h * h;
      const itemX = x + item.x * w;
      const itemY = y + item.y * h;
      const exposed = core.isExposed(game, item.id);
      const hinted = game.hintId === item.id;
      const type = ITEM_TYPES[item.type];

      ctx.save();
      ctx.translate(itemX + cardW / 2, itemY + cardH / 2);
      ctx.rotate(item.rotation || 0);
      ctx.shadowColor = 'rgba(74,43,28,0.24)';
      ctx.shadowBlur = exposed ? 7 : 3;
      ctx.shadowOffsetY = 2;

      if (item.revealed === false) {
        fillRound(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 8, '#A9794E');
        ctx.shadowColor = 'transparent';
        strokeRound(ctx, -cardW / 2 + 4, -cardH / 2 + 4, cardW - 8, cardH - 8, 6, 'rgba(255,235,200,0.35)', 1);
        text(ctx, '?', 0, 0, Math.min(22, Math.max(13, cardH * 0.55)), '#FFF0D2', 'center', 'bold');
      } else {
        fillRound(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 8, COLORS.paper);
        ctx.shadowColor = 'transparent';
        fillRound(ctx, -cardW / 2 + 3, -cardH / 2 + 3, 5, cardH - 6, 2.5, type.color);

        if (cardH >= 36 && cardW >= 48) {
          const iconSize = Math.min(cardW * 0.34, cardH * 0.48);
          drawFruit(item.type, 0, -cardH * 0.17, iconSize);
          text(
            ctx,
            type.name,
            0,
            cardH / 2 - 9,
            cardW < 60 ? 10 : 11,
            COLORS.ink,
            'center',
            'bold',
          );
        } else {
          drawFruit(item.type, -cardW / 2 + 16, 0, Math.min(18, cardH * 0.55));
          text(ctx, type.name, 5, 0, cardW < 58 ? 10 : 11, COLORS.ink, 'center', 'bold');
        }
      }
      ctx.restore();

      if (hinted) {
        // [2026/12/16] 提示圈只标实际可见点，不再把被压住的整张牌框成可拿。
        const hintPoint = core.findVisiblePoint(game, item);
        if (hintPoint) {
          const hx = x + hintPoint.x * w;
          const hy = y + hintPoint.y * h;
          const pulse = 17 + Math.sin((app.now ? app.now() : Date.now()) / 150) * 2;
          ctx.beginPath();
          ctx.arc(hx, hy, pulse, 0, Math.PI * 2);
          ctx.strokeStyle = '#FFE27A';
          ctx.lineWidth = 4;
          ctx.stroke();
          fillRound(ctx, hx + 10, hy - 25, 38, 18, 8, COLORS.gold);
          text(ctx, '点这里', hx + 29, hy - 16, 9, COLORS.redDark, 'center', 'bold');
        }
      } else if (exposed) {
        strokeRound(ctx, itemX, itemY, cardW, cardH, 8, 'rgba(255,248,220,0.8)', 1.5);
      }

      // [2026/12/16] 保留包围盒供布局测试和调试，但 tap 不再按整张矩形拿牌。
      // visiblePoint 是该物品真实未被覆盖的点，提示与自动化共用这一坐标。
      const visiblePoint = core.findVisiblePoint(game, item);
      uiHitsPush(app, {
        x: itemX,
        y: itemY,
        w: cardW,
        h: cardH,
        action: 'item',
        payload: item.id,
        visiblePoint: visiblePoint ? {
          x: x + visiblePoint.x * w,
          y: y + visiblePoint.y * h,
        } : null,
      });
    });

    if (game.maxShuffles > 0) {
      text(
        ctx,
        `颠锅 ${game.maxShuffles - game.shufflesUsed}/${game.maxShuffles}`,
        x + w - 12,
        y + 14,
        10,
        '#765034',
        'right',
        'bold',
      );
    }

    ctx.restore();
    strokeRound(ctx, x, y, w, h, 14, 'rgba(85,48,35,0.22)', 2);
  }

  // [2026/12/19] 水果上层糖浆覆盖的不透明度；点击波纹也用同一档，避免波纹比糖浆面更显眼。
  const POT_SYRUP_ALPHA = 0.32;

  // [2026/12/16] 圆锅替代静态果牌；水果图案本身就是点击对象，没有问号和卡牌底。
  function drawPotBoard(app, geometry) {
    const game = app.game;
    const potRect = geometry.pot;
    const { x, y, size } = potRect;
    const cx = x + size / 2;
    const cy = y + size / 2;
    const radius = size * 0.48;
    const mapX = nx => x + nx * size;
    const mapY = ny => y + ny * size;

    app.boardRect = { x, y, w: size, h: size };
    app.potRect = potRect;

    // 锅体、锅沿和两侧把手；不使用外框矩形把圆锅画成牌桌。
    ctx.save();
    ctx.shadowColor = 'rgba(66,38,25,0.28)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 7;
    ctx.beginPath();
    ctx.arc(cx, cy + 5, radius * 1.035, 0, Math.PI * 2);
    ctx.fillStyle = '#5D4034';
    ctx.fill();
    ctx.restore();

    const rim = ctx.createLinearGradient(x, y, x, y + size);
    rim.addColorStop(0, '#9A765C');
    rim.addColorStop(0.45, '#68483A');
    rim.addColorStop(1, '#3F2C27');
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = rim;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.91, 0, Math.PI * 2);
    const inner = ctx.createRadialGradient(cx - radius * 0.2, cy - radius * 0.28, radius * 0.1, cx, cy, radius * 0.94);
    inner.addColorStop(0, '#49332B');
    inner.addColorStop(0.72, '#2E2422');
    inner.addColorStop(1, '#1D1918');
    ctx.fillStyle = inner;
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.885, 0, Math.PI * 2);
    ctx.clip();

    // 锅底不是清水，而是一层很薄的琥珀色糖浆；主要从水果缝隙和边缘反射出来。
    const syrupBase = ctx.createRadialGradient(
      cx - radius * 0.28, cy - radius * 0.32, radius * 0.08,
      cx, cy, radius * 0.9,
    );
    syrupBase.addColorStop(0, 'rgba(231,174,74,0.24)');
    syrupBase.addColorStop(0.58, 'rgba(184,116,39,0.15)');
    syrupBase.addColorStop(1, 'rgba(111,63,25,0.28)');
    ctx.fillStyle = syrupBase;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    // [2026/12/19] 糖浆面图放大到 2.18R 再画——素材最外圈那圈糖浆沿圈刚好落到锅口裁剪线(0.885R)之外，
    // 锅内不再多出那圈多余的涟漪；锅底层和水果上层覆盖都用这个尺寸。
    const syrupBox = radius * 2.18;
    drawAssetCover(
      app, 'pot.syrup_surface',
      cx - syrupBox / 2, cy - syrupBox / 2, syrupBox, syrupBox, true,
    );

    const syrupTime = (app.now ? app.now() : Date.now()) / 4200;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 5; i += 1) {
      const angle = syrupTime * 0.22 + i * Math.PI * 0.42;
      const sx = cx + Math.cos(angle) * radius * (0.18 + i * 0.1);
      const sy = cy + Math.sin(angle) * radius * (0.16 + i * 0.09);
      ctx.beginPath();
      ctx.ellipse(sx, sy, radius * (0.16 + i * 0.025), radius * 0.035, angle * 0.4, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,218,133,${0.055 + (i % 2) * 0.025})`;
      ctx.lineWidth = Math.max(1, size * 0.004);
      ctx.stroke();
    }
    ctx.restore();

    const items = game.items
      // [2026/12/20] 保留全部层一起画，玩家肉眼能看到下面压着的层，锅才有深度感。
      // 卡顿靠后面的“可见点懒计算”解决，不再靠藏层。
      .filter(item => item.status === 'pile' && item.potBody)
      // [2026/12/16] 俯视相机按 Z 高度绘制，不再让屏幕下方的水果挡住上方。
      .sort(core.compareDrawOrder);

    items.forEach(item => {
      const body = item.potBody;
      const ix = mapX(body.x);
      const iy = mapY(body.y);
      const r = (body.visualRadius || body.radius) * core.viewScale(body) * size;
      const type = ITEM_TYPES[item.type];
      const hinted = game.hintId === item.id;
      const lift = Math.max(0, -body.radius - body.z);

      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(body.angle || 0);
      ctx.shadowColor = 'rgba(0,0,0,0.30)';
      ctx.shadowBlur = 7 + Math.min(10, lift * 24);
      ctx.shadowOffsetY = 4 + Math.min(6, lift * 14);
      // [2026/12/16] 不再画浅色圆底，避免素材外形成白边。
      // 图片画布主体约78%，除以0.78后可见果肉直径约等于2r（刚体/点击直径）。
      // [2026/12/18] 锅里的水果不叠糖衣，统一由下面的上层糖浆盖住。
      drawFruit(item.type, 0, 0, r * 2 / 0.78, app, { syrup: false });
      ctx.shadowColor = 'transparent';
      ctx.restore();

      if (hinted) {
        const pulse = r + 4 + Math.sin((app.now ? app.now() : Date.now()) / 140) * 2;
        ctx.beginPath();
        ctx.arc(ix, iy, pulse, 0, Math.PI * 2);
        ctx.strokeStyle = '#FFE27A';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // [2026/12/20] 整锅 196 件时，原来每帧每颗水果都调一次 findVisiblePoint，
      // 光这一项就 20ms+/帧（模拟器直接卡死）。改成懒计算：
      // 只有测试、提示和自动化真的去读 visiblePoint 时才找一次，找到后缓存下来。
      const hit = {
        x: ix - r,
        y: iy - r,
        w: r * 2,
        h: r * 2,
        action: 'item',
        payload: item.id,
        center: { x: ix, y: iy },
      };
      Object.defineProperty(hit, 'visiblePoint', {
        configurable: true,
        enumerable: true,
        get() {
          const visiblePoint = core.findVisiblePoint(game, item, { rows: 9, cols: 9 });
          // 完全被压住、找不到任何露出点的水果没有真实可点位置，这里返回 null，
          // 不再拿包围盒中心冒充可见点，避免测试/自动化点到被压住的水果。
          const value = visiblePoint ? { x: mapX(visiblePoint.x), y: mapY(visiblePoint.y) } : null;
          Object.defineProperty(hit, 'visiblePoint', { value, enumerable: true, writable: true });
          return value;
        },
      });
      uiHitsPush(app, hit);
    });

    // [2026/12/18] 糖浆要盖在所有水果上面，表达水果是泡在糖浆里的。
    // 锅底那层已经铺过一次糖浆面；这里再轻轻盖一层，颜色深了只调 globalAlpha。
    // [2026/12/19] 同样用放大后的 2.18R 尺寸，外圈涟漪已被锅口裁掉。
    ctx.save();
    ctx.globalAlpha = POT_SYRUP_ALPHA;
    const syrupCovered = drawAssetCover(
      app, 'pot.syrup_surface',
      cx - syrupBox / 2, cy - syrupBox / 2, syrupBox, syrupBox, true,
    );
    ctx.restore();
    if (!syrupCovered) {
      // 糖浆面图片没加载好或加载失败时，用一层很淡的琥珀色渐变兜底，同样能看出糖浆盖在水果上。
      const cover = ctx.createRadialGradient(
        cx - radius * 0.26, cy - radius * 0.3, radius * 0.1,
        cx, cy, radius * 0.92,
      );
      cover.addColorStop(0, 'rgba(255,214,120,0.16)');
      cover.addColorStop(0.6, 'rgba(224,150,52,0.12)');
      cover.addColorStop(1, 'rgba(122,68,22,0.18)');
      ctx.fillStyle = cover;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    // [2026/12/18] 捞取点的糖浆波纹画在糖浆表面、所有水果之上。
    drawPotRipples(app, mapX, mapY, size);

    // 最上层只扫过几道很淡的镜面光，不遮挡水果，也不参与任何物理判定。
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const glintX = cx - radius * 0.42 + Math.sin(syrupTime * 0.7) * radius * 0.06;
    const glint = ctx.createLinearGradient(glintX, cy - radius * 0.7, glintX + radius * 0.8, cy + radius * 0.5);
    glint.addColorStop(0, 'rgba(255,244,201,0)');
    glint.addColorStop(0.48, 'rgba(255,236,177,0.075)');
    glint.addColorStop(1, 'rgba(255,244,201,0)');
    ctx.fillStyle = glint;
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius * 0.76, radius * 0.24, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.955, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,226,183,0.28)';
    ctx.lineWidth = Math.max(3, size * 0.012);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.015, Math.PI * 1.08, Math.PI * 1.92);
    ctx.strokeStyle = 'rgba(255,236,202,0.28)';
    ctx.lineWidth = 3;
    ctx.stroke();

    text(ctx, `颠锅 ${game.maxShuffles - game.shufflesUsed}/${game.maxShuffles}`, cx, y + size - 8, 10, '#E8CFAB', 'center', 'bold');
  }

  // [2026/12/18] 捞取点的糖浆涟漪。
  // 每次成功捞起水果，就在玩家点中的糖浆位置播一圈向外扩散的波纹。
  // 5 帧序列约 460ms 播完，最后 30% 时间淡出；图片没加载好或加载失败时，用两圈程序圆环兜底。
  const SYRUP_RIPPLE_FRAMES = 5;
  const SYRUP_RIPPLE_MS = 460;
  const SYRUP_RIPPLE_LIFE = 620;

  function drawPotRipples(app, mapX, mapY, size) {
    const ripples = app.potRipples || [];
    if (!ripples.length) return;
    const at = app.now ? app.now() : Date.now();
    ripples.forEach(ripple => {
      const age = at - ripple.startedAt;
      if (age < 0 || age >= SYRUP_RIPPLE_LIFE) return;
      const progress = Math.min(1, age / SYRUP_RIPPLE_MS);
      const frame = Math.min(SYRUP_RIPPLE_FRAMES - 1, Math.floor(progress * SYRUP_RIPPLE_FRAMES));
      const fade = progress > 0.7 ? Math.max(0, 1 - (progress - 0.7) / 0.3) : 1;
      const x = mapX(ripple.x);
      const y = mapY(ripple.y);
      const diameter = size * (0.3 + progress * 0.18);
      const key = frame === 0 ? 'fx.syrup_ripple.one-shot' : `fx.syrup_ripple.one-shot.${frame}`;
      const image = app.assets ? app.assets.get(key) : null;
      ctx.save();
      if (image) {
        // [2026/12/19] 波纹不透明度与水果上层的糖浆面保持一致（0.32），别再比锅面糖浆更抢眼。
        ctx.globalAlpha = POT_SYRUP_ALPHA * fade;
        ctx.drawImage(image, x - diameter / 2, y - diameter / 2, diameter, diameter);
        ctx.restore();
        return;
      }
      // 兜底：两圈黄色波纹慢慢扩开，中间留一个小亮斑；透明度同样按糖浆面的 0.32 折算。
      ctx.lineWidth = Math.max(1, size * 0.014);
      ctx.strokeStyle = `rgba(255,214,120,${0.2 * fade})`;
      ctx.beginPath();
      ctx.arc(x, y, diameter * (0.16 + progress * 0.22), 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,238,177,${0.12 * fade})`;
      ctx.beginPath();
      ctx.arc(x, y, diameter * (0.08 + progress * 0.14), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,232,160,${0.18 * fade})`;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1, size * 0.012), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // 绘制函数接收的 ui 在每一帧会被替换，热区直接挂到 app.ui。
  function uiHitsPush(app, hit) {
    app.ui.hits.push(hit);
  }

  function drawAssetCover(app, assetId, x, y, w, h, contain) {
    const image = app && app.assets ? app.assets.get(assetId) : null;
    if (!image) return false;
    const scale = contain
      ? Math.min(w / image.width, h / image.height)
      : Math.max(w / image.width, h / image.height);
    const dw = image.width * scale;
    const dh = image.height * scale;
    ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    return true;
  }

  function drawSlots(app, geometry) {
    const game = app.game;
    const { x, y, w, h } = geometry.slots;
    ctx.save();
    ctx.globalAlpha = 0.28;
    const trayArt = drawAssetCover(app, 'tray.panel', x, y, w, h, false);
    ctx.restore();
    if (!trayArt) {
      fillRound(ctx, x, y, w, h, 13, 'rgba(255,250,240,0.66)');
      strokeRound(ctx, x, y, w, h, 13, 'rgba(255,244,220,0.42)', 1);
    }
    const danger = game.slots.length >= game.maxSlots - 1;
    text(ctx, `托盘 ${game.slots.length}/${game.maxSlots}`, x + 10, y + 10, 9, danger ? COLORS.red : COLORS.muted, 'left', 'bold');

    const count = game.maxSlots;
    const gap = 5;
    const innerW = w - 20;
    const slotW = Math.min(44, (innerW - gap * (count - 1)) / count);
    const totalW = slotW * count + gap * (count - 1);
    const startX = x + (w - totalW) / 2;
    const slotY = y + 15;
    const slotH = h - 20;
    app.slotRects = [];

    for (let i = 0; i < count; i += 1) {
      const sx = startX + i * (slotW + gap);
      app.slotRects.push({
        x: sx + slotW / 2,
        y: slotY + slotH * 0.38,
        left: sx,
        top: slotY,
        w: slotW,
        h: slotH,
        index: i,
        itemId: i < game.slots.length ? game.slots[i] : null,
      });
      if (i >= game.slots.length) {
        fillRound(ctx, sx, slotY, slotW, slotH, 7, '#F2E9DA');
        strokeRound(ctx, sx, slotY, slotW, slotH, 7, '#DDD0BD', 1);
        continue;
      }

      const item = game.items[game.slots[i]];
      const incoming = (app.skewerAnimations || []).some(animation => (
        animation.itemId === item.id && animation.type === 'pot-to-tray' && !animation.done
      ));
      if (incoming) {
        // 飞行个体尚未落入托盘，目标格先保留空位，避免同一颗果画两次。
        fillRound(ctx, sx, slotY, slotW, slotH, 7, '#F2E9DA');
        continue;
      }
      fillRound(ctx, sx, slotY, slotW, slotH, 7, 'rgba(255,255,255,0.4)');
      drawFruit(item.type, sx + slotW / 2, slotY + slotH / 2, Math.min(19, slotW * 0.48), app);
    }
  }

  function drawSkewerAnimations(app) {
    const animations = app.skewerAnimations || [];
    animations.forEach(animation => {
      const item = app.game.items[animation.itemId];
      if (!item) return;
      const baseRadius = Math.min(13, Math.max(8, (item.potBody ? item.potBody.visualRadius : 0.055) * (app.boardRect ? app.boardRect.w : 320)));
      const targetRadius = animation.target && animation.totalUnits
        ? skewerFruitRadius(animation.target, animation.totalUnits, animation.units || 1)
        : null;
      const radius = (targetRadius || baseRadius) * (animation.scale || 1);
      ctx.save();
      ctx.globalAlpha = animation.alpha === undefined ? 1 : animation.alpha;
      ctx.translate(animation.x, animation.y);
      ctx.rotate(animation.rotation || 0);
      ctx.shadowColor = 'rgba(65,38,25,0.28)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.shadowColor = 'transparent';
      drawFruit(item.type, 0, 0, radius * (targetRadius ? 2 / 0.78 : 1.72), app);
      if (animation.phase === 'thread') {
        ctx.strokeStyle = 'rgba(255,226,122,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  function drawToolIcon(kind, cx, cy, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';

    if (kind === 'complete') {
      // [2026/12/24] “完成订单”图标：一个小对勾圈，替换原来的提示灯泡。
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy);
      ctx.lineTo(cx - 1, cy + 3);
      ctx.lineTo(cx + 5, cy - 4);
      ctx.stroke();
    } else if (kind === 'undo') {
      ctx.beginPath();
      ctx.arc(cx + 1, cy, 7, 0.35, Math.PI * 1.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy - 5);
      ctx.lineTo(cx - 7, cy + 1);
      ctx.lineTo(cx - 1, cy - 1);
      ctx.stroke();
    } else if (kind === 'shake') {
      ctx.beginPath();
      ctx.ellipse(cx - 2, cy + 2, 9, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 6, cy);
      ctx.lineTo(cx + 13, cy - 7);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, 7, -0.4, Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 6, cy - 8);
      ctx.lineTo(cx + 8, cy - 1);
      ctx.lineTo(cx + 1, cy - 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTools(app, geometry) {
    const game = app.game;
    const adRewards = app.adRewards || { completes: 0, undos: 0, revives: 0, shakes: 0 };
    const toolStock = app.toolStock || { completeOrder: 0, undo: 0 };
    // [2026/12/24] 完成订单/撤销改成“道具栏库存 + 拖动使用”：
    // 有库存时右上角显示数量徽章，按上去可以拖到对应订单卡/托盘水果上；库存为 0 时看广告补 1 个。
    const completeStock = Math.max(0, toolStock.completeOrder || 0);
    const completeAdLeft = Math.max(0, AD_CONFIG.adCompleteLimit - (adRewards.completes || 0));
    const completeAd = completeStock <= 0 && completeAdLeft > 0;
    const completeBlocked = completeStock <= 0 && completeAdLeft <= 0;
    const undoStock = Math.max(0, toolStock.undo || 0);
    const undoAd = undoStock <= 0;
    const tools = [
      {
        action: 'completeOrder',
        label: '完成订单',
        sub: completeStock > 0 ? '拖到订单' : (completeAd ? '看广告+1' : '本局用尽'),
        icon: 'complete',
        color: '#A0622D',
        ad: completeAd,
        disabled: completeBlocked,
        badge: completeStock,
      },
      {
        action: 'undo',
        label: '撤销',
        sub: undoStock > 0 ? '拖到托盘' : '看广告+1',
        icon: 'undo',
        color: '#8A6848',
        ad: undoAd,
        disabled: false,
        badge: undoStock,
      },
    ];
    const hasShake = game.maxShuffles > 0;
    if (hasShake) {
      const shakeLeft = Math.max(0, game.maxShuffles - game.shufflesUsed);
      const shakeAdLeft = Math.max(0, AD_CONFIG.adShakeLimit - adRewards.shakes);
      const shakeAd = shakeLeft <= 0 && shakeAdLeft > 0;
      const shakeBlocked = shakeLeft <= 0 && shakeAdLeft <= 0;
      tools.push({
        action: 'shake',
        label: '颠锅',
        sub: shakeLeft > 0 ? `剩${shakeLeft}次` : (shakeAd ? '看广告+1' : '本局用尽'),
        icon: 'shake',
        color: '#536F83',
        ad: shakeAd,
        disabled: shakeBlocked,
      });
    }
    tools.push({ action: 'restart', label: '重开', sub: '重新整理', icon: 'restart', color: COLORS.red });

    const gap = 8;
    const buttonW = (geometry.W - 32 - gap * (tools.length - 1)) / tools.length;
    tools.forEach((tool, index) => {
      const x = 16 + index * (buttonW + gap);
      const y = geometry.tools.y;
      const h = geometry.tools.h;
      const color = tool.disabled ? '#6F6458' : tool.color;
      const pressed = !tool.disabled && (
        isButtonPressed(app, tool.action, null)
        || Boolean(app.toolDrag && app.toolDrag.kind === tool.action)
      );
      const variant = tool.disabled ? 'disabled' : (pressed ? 'pressed' : 'normal');
      const style = tool.disabled ? BUTTON_STYLES.disabled : BUTTON_STYLES.paper;
      drawProgramButton(x, y, buttonW, h, style, pressed, 12);
      const iconDy = pressed ? 1 : 0;
      const iconSize = 24;
      const hasToolArt = !tool.ad && drawAssetCover(
        app,
        `tool.${tool.icon}.${variant}`,
        x + buttonW / 2 - iconSize / 2,
        y + 2 + iconDy,
        iconSize,
        iconSize,
        true,
      );
      if (!hasToolArt) {
        if (tool.ad) {
          // 免费次数用完：用一个小电视机占位表示“看广告补一次”。
          drawTvIcon(x + buttonW / 2, y + 14 + iconDy, 20, color);
        } else {
          drawToolIcon(tool.icon, x + buttonW / 2, y + 14 + iconDy, color);
        }
      }
      text(ctx, tool.label, x + buttonW / 2, y + h - 20 + iconDy, 12, color, 'center', 'bold');
      text(ctx, tool.sub, x + buttonW / 2, y + h - 10 + iconDy, 9, tool.disabled ? '#665C51' : '#6F5745', 'center');

      // [2026/12/24] 道具栏库存数量徽章：有完成订单/撤销道具时，右上角显示一个数字。
      if (tool.badge > 0) {
        const bx = x + buttonW - 8;
        const by = y + 8;
        ctx.beginPath();
        ctx.arc(bx, by, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#D44832';
        ctx.fill();
        ctx.strokeStyle = '#FFF7E8';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        text(ctx, tool.badge > 9 ? '9+' : String(tool.badge), bx, by + 0.5, 10, '#FFFFFF', 'center', 'bold');
      }

      if (!tool.disabled) {
        app.ui.hits.push({ x, y, w: buttonW, h, action: tool.action, payload: null });
      }
    });
  }

  function drawGameHud(app, geometry) {
    const game = app.game;
    const mode = game.mode;
    const { W, top, progressY } = geometry;

    drawButton(app.ui, 16, top, 58, geometry.header.h, '首页', 'backHome', null, {
      buttonSet: 'secondary',
      fontSize: 14,
      radius: 11,
    });
    text(ctx, mode.name, 84, top + 14, 18, COLORS.ink, 'left', 'bold');
    text(ctx, formatTime(app.elapsedSeconds()), W - 20, top + 14, 14, COLORS.muted, 'right', 'bold');

    const progress = game.items.length === 0 ? 0 : game.cleared / game.items.length;
    fillRound(ctx, 16, progressY, W - 32, 6, 3, '#DECDB4');
    if (progress > 0) {
      fillRound(ctx, 16, progressY, Math.max(8, (W - 32) * progress), 6, 3, COLORS.green);
    }
    text(ctx, `已收好 ${game.cleared}/${game.items.length}`, 18, progressY + 15, 10, COLORS.muted);
    text(ctx, `已成串 ${game.completedContainers}/${game.completedContainers + game.pending[CHANNEL].length + game.active[CHANNEL].length}`, W - 18, progressY + 15, 10, COLORS.muted, 'right');
  }

  // [2026/12/21] “做完你的，做你的”催单提示：不画人物、不画遮挡锅面的大气泡，
  // 只在顶部信息栏（返回键与右侧计时之间）显示一条小字提示，不占用对局操作区域。
  function drawBossUrge(app, geometry) {
    const at = app.now ? app.now() : Date.now();
    const speech = app.customerSpeech;
    if (!speech || at >= speech.until) return;
    const remain = speech.until - at;
    const alpha = Math.min(1, remain / 350, (at - speech.startedAt) / 180 + 0.25);
    const { W, top } = geometry;
    const textW = 132;
    const cx = 84 + (W - 16 - 84) / 2;
    const cy = top + 33;

    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    fillRound(ctx, cx - textW / 2, cy - 10, textW, 20, 10, 'rgba(255,249,236,0.92)');
    strokeRound(ctx, cx - textW / 2, cy - 10, textW, 20, 10, 'rgba(183,123,80,0.85)', 1);
    text(ctx, speech.text, cx, cy, 11, COLORS.ink, 'center', 'bold');
    ctx.restore();
  }

  function drawToast(app, geometry) {
    const now = app.now ? app.now() : Date.now();
    if (!app.toast || now >= app.toast.until) {
      return;
    }
    const W = geometry.W;
    const board = geometry.board;
    const toastW = Math.min(W - 56, 286);
    const x = (W - toastW) / 2;
    const y = board.y + 26;
    fillRound(ctx, x, y, toastW, 34, 11, 'rgba(65,38,29,0.92)');
    text(ctx, app.toast.message, W / 2, y + 17, 12, '#FFF8E9', 'center', 'bold');
  }

  function drawModalMask(W, H) {
    ctx.fillStyle = 'rgba(43,32,36,0.62)';
    ctx.fillRect(0, 0, W, H);
  }

  function drawLostModal(app, ui, W, H) {
    drawModalMask(W, H);
    const game = app.game;
    const adRewards = app.adRewards || { revives: 0 };
    const freeLeft = Math.max(0, AD_CONFIG.freeRevives - game.revivesUsed);
    const adLeft = Math.max(0, AD_CONFIG.adReviveLimit - adRewards.revives);
    const canRevive = freeLeft > 0 || adLeft > 0;
    const adRevive = freeLeft <= 0 && adLeft > 0;
    const w = Math.min(320, W - 40);
    const h = canRevive ? 244 : 196;
    const x = (W - w) / 2;
    const y = Math.max(70, (H - h) / 2);
    const gap = 10;
    const halfW = (w - 48 - gap) / 2;

    fillRound(ctx, x, y, w, h, 22, COLORS.cream);
    text(ctx, '托盘放满了', x + w / 2, y + 38, 22, COLORS.ink, 'center', 'bold');

    if (canRevive) {
      if (adRevive) {
        text(ctx, `免费复活用完了，看广告还能复活${adLeft}次`, x + w / 2, y + 72, 12, COLORS.muted, 'center');
        text(ctx, '把最前面3件水果放回锅里', x + w / 2, y + 93, 13, COLORS.muted, 'center');
        drawButton(ui, x + 24, y + 114, w - 48, 48, '看广告复活', 'revive', null, {
          fontSize: 16,
          buttonSet: 'green',
          tvIcon: true,
        });
      } else {
        text(ctx, `本局可免费复活 ${freeLeft} 次`, x + w / 2, y + 72, 13, COLORS.muted, 'center');
        text(ctx, '把最前面3件水果放回锅里', x + w / 2, y + 93, 13, COLORS.muted, 'center');
        drawButton(ui, x + 24, y + 114, w - 48, 48, '复活，退回3件', 'revive', null, {
          fontSize: 16,
          buttonSet: 'green',
        });
      }
      drawButton(ui, x + 24, y + 176, halfW, 44, '重新开始', 'restart', null, {
        fontSize: 14,
        buttonSet: 'secondary',
      });
      drawButton(ui, x + 34 + halfW, y + 176, halfW, 44, '返回首页', 'backHome', null, {
        fontSize: 14,
        buttonSet: 'secondary',
      });
      return;
    }

    text(ctx, '本局复活次数已用完', x + w / 2, y + 78, 13, COLORS.muted, 'center');
    drawButton(ui, x + 24, y + 120, halfW, 46, '重新开始', 'restart', null, {
      fontSize: 14,
      buttonSet: 'secondary',
    });
    drawButton(ui, x + 34 + halfW, y + 120, halfW, 46, '返回首页', 'backHome', null, {
      fontSize: 14,
      buttonSet: 'secondary',
    });
  }

  function drawWinModal(app, ui, W, H) {
    drawModalMask(W, H);
    const game = app.game;
    const practice = game.modeKey === 'practice';
    const w = Math.min(330, W - 40);
    const h = 292;
    const x = (W - w) / 2;
    const y = Math.max(54, (H - h) / 2);

    fillRound(ctx, x, y, w, h, 22, COLORS.cream);
    text(ctx, practice ? '练习串摊完成' : '夜市挑战完成', x + w / 2, y + 32, 21, COLORS.ink, 'center', 'bold');

    fillRound(ctx, x + 30, y + 52, w - 60, 76, 14, '#E8C995');
    fillRound(ctx, x + 52, y + 105, w - 104, 15, 7, '#B47B4E');
    if (app.lastCompletedRecipe && app.lastCompletedRecipe.length > 1) {
      // 结算只展示一根简化的混合长串；完整配方已经在对局订单卡中实时可见。
      const summary = app.lastCompletedRecipe;
      const shown = summary.slice(0, 6);
      drawBareSkewer(x + w / 2, y + 54, 66, 3, app);
      shown.forEach((entry, index) => {
        const py = y + 111 - index * 10;
        drawFruitOnSkewer(entry.type, x + w / 2, py, entry.units > 1 ? 11 : 7, 1, app);
      });
    } else {
      drawTanghulu(x + w / 2, y + 86, 0.72, app.lastCompletedType || game.containers[Object.keys(game.containers)[0]].type, 3, app);
    }

    text(
      ctx,
      `用时 ${formatTime(app.finishedSeconds || app.elapsedSeconds())}  ·  拿取 ${game.moves} 次`,
      x + w / 2,
      y + 143,
      12,
      COLORS.muted,
      'center',
    );
    text(ctx, `收好 ${game.completedContainers} 根竹签`, x + w / 2, y + 162, 11, '#9B806C', 'center');

    drawButton(
      ui,
      x + 24,
      y + 179,
      w - 48,
      46,
      practice ? '进入夜市挑战' : '再玩一次',
      practice ? 'goChallenge' : 'restart',
      null,
      { fontSize: 16, buttonSet: 'primary' },
    );

    if (practice) {
      const gap = 10;
      const halfW = (w - 48 - gap) / 2;
      drawButton(ui, x + 24, y + 237, halfW, 40, '再玩一次', 'restart', null, {
        fontSize: 14,
        buttonSet: 'secondary',
      });
      drawButton(ui, x + 34 + halfW, y + 237, halfW, 40, '返回首页', 'backHome', null, {
        fontSize: 14,
        buttonSet: 'secondary',
      });
    } else {
      drawButton(ui, x + 24, y + 237, w - 48, 40, '返回首页', 'backHome', null, {
        fontSize: 14,
        buttonSet: 'secondary',
      });
    }
  }

  // [2026/12/16] 返回首页/重开的放弃确认。打开时由 render 清空底层热区，
  // 控制器也拒绝非确认 action，避免只靠“看起来有遮罩”防止误触。
  function drawConfirmModal(app, ui, W, H) {
    const type = app.confirm && app.confirm.type;
    const backHome = type === 'backHome';
    drawModalMask(W, H);
    const w = Math.min(320, W - 40);
    const h = 236;
    const x = (W - w) / 2;
    const y = Math.max(54, (H - h) / 2);

    fillRound(ctx, x, y, w, h, 22, COLORS.cream);
    text(ctx, backHome ? '返回首页？' : '重新整理？', x + w / 2, y + 36, 21, COLORS.ink, 'center', 'bold');
    text(ctx, '当前对局还没有完成', x + w / 2, y + 72, 13, COLORS.muted, 'center');
    text(
      ctx,
      backHome ? '返回首页会放弃本局进度。' : '重开会清空本次拿取和托盘进度。',
      x + w / 2,
      y + 94,
      12.5,
      COLORS.muted,
      'center',
    );

    drawButton(ui, x + 24, y + 116, w - 48, 46, backHome ? '确认返回' : '确认重开', 'confirmAccept', null, {
      fontSize: 16,
      buttonSet: 'primary',
    });
    drawButton(ui, x + 24, y + 178, w - 48, 42, '继续游戏', 'confirmCancel', null, {
      fontSize: 15,
      buttonSet: 'secondary',
    });
  }

  // [2026/12/19] 完成订单的奖励反馈：在原位置盖一张“完成！”卡，
  // 给下方横着的成品糖葫芦打金光、撒一圈小星星粒子；停留片刻后整张卡向上滑出画面。
  const COMPLETION_FX_GLOW_MS = 720;
  const COMPLETION_FX_SLIDE_MS = 300;
  const COMPLETION_FX_TOTAL_MS = COMPLETION_FX_GLOW_MS + COMPLETION_FX_SLIDE_MS;

  function drawCompletionFx(app, geometry) {
    const list = app.completionFx || [];
    if (!list.length) return;
    const at = app.now ? app.now() : Date.now();
    const { x, y, w, h } = geometry.order;
    const gap = geometry.compact ? 5 : 7;
    const cardW = (w - gap * 2) / 3;
    const cardY = y + 6;
    const cardH = h - 12;

    list.forEach(fx => {
      const age = at - fx.startedAt;
      if (age < 0 || age >= COMPLETION_FX_TOTAL_MS) return;
      const glowT = Math.min(1, age / COMPLETION_FX_GLOW_MS);
      const slideT = age > COMPLETION_FX_GLOW_MS
        ? Math.min(1, (age - COMPLETION_FX_GLOW_MS) / COMPLETION_FX_SLIDE_MS)
        : 0;
      const ease = 1 - Math.pow(1 - slideT, 3);
      const fade = Math.max(0, 1 - ease);
      const cx = x + fx.slotIndex * (cardW + gap);
      const progressY = cardY + cardH * 0.64;
      const rowX = cx + 5;
      const rowY = progressY + 2;
      const rowW = cardW - 10;
      const rowH = cardH * 0.27;
      const rowCX = rowX + rowW / 2;
      const rowCY = rowY + rowH / 2;

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(0, -ease * (cardH + 28));

      // 盖在原位上的一张完成卡（底下新补位进来的订单先遮住，等它滑走再露出来）
      fillRound(ctx, cx, cardY, cardW, cardH, 10, 'rgba(255,253,247,0.98)');
      strokeRound(ctx, cx, cardY, cardW, cardH, 10, '#F3C45B', 2.4);

      // 横签背后的金光晕
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const pulse = 0.6 + 0.4 * Math.sin(glowT * Math.PI);
      const glow = ctx.createRadialGradient(rowCX, rowCY, 2, rowCX, rowCY, rowW * 0.68);
      glow.addColorStop(0, `rgba(255,238,170,${0.72 * pulse})`);
      glow.addColorStop(0.55, `rgba(255,198,86,${0.34 * pulse})`);
      glow.addColorStop(1, 'rgba(255,198,86,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx, cardY, cardW, cardH);
      ctx.restore();

      text(ctx, '完成！', cx + 8, progressY - 2, 9, COLORS.red, 'left', 'bold');

      // 完成态的横放糖葫芦：沿用同一套 3/4 紧排画法，带一点弹一下的放大
      const pop = 1 + 0.07 * Math.sin(glowT * Math.PI);
      ctx.save();
      ctx.translate(rowCX, rowCY);
      ctx.scale(pop, pop);
      ctx.translate(-rowCX, -rowCY);
      const fxContainer = {
        type: fx.type,
        recipe: fx.recipe,
        capacity: fx.capacity,
        units: fx.units,
        filled: fx.capacity,
      };
      drawOrderSkewerHorizontal(app, fxContainer, rowX, rowY, rowW, rowH, '', true);
      ctx.restore();

      // 冒出来的金色小星星粒子：沿横签周围向上飘、边飘边闪
      for (let i = 0; i < 14; i += 1) {
        const rand = k => {
          const v = Math.sin((i + 1) * (12.9898 + k * 4.1414) + fx.seed * 78.233) * 43758.5453;
          return v - Math.floor(v);
        };
        const lifecycle = (age / 640 + rand(3)) % 1;
        const alpha = Math.sin(lifecycle * Math.PI);
        if (alpha <= 0.03) continue;
        const baseX = rowX + rand(1) * rowW;
        const baseY = rowCY + (rand(2) - 0.5) * rowH * 0.75;
        const px = baseX + Math.sin((lifecycle + rand(4)) * Math.PI * 2) * 5;
        const py = baseY - lifecycle * 18;
        const size = 2.2 + rand(5) * 3.4;
        ctx.save();
        ctx.globalAlpha = Math.min(1, alpha) * fade;
        ctx.translate(px, py);
        ctx.rotate(lifecycle * Math.PI);
        ctx.fillStyle = i % 3 === 0 ? '#FFF7CC' : '#FFD65E';
        ctx.beginPath();
        for (let p = 0; p < 8; p += 1) {
          const ang = p * Math.PI / 4 - Math.PI / 2;
          const rad = p % 2 === 0 ? size : size * 0.36;
          const sx = Math.cos(ang) * rad;
          const sy = Math.sin(ang) * rad;
          if (p === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    });
  }

  // [2026/12/21] 新手关提示条：第一步教“点击串糖葫芦”，点击成功立即切到第二步；
  // 第二步教“拖动到上方订单卡完成串糖葫芦”，拖动成功立即收起，不再停留完成提示。
  function drawTutorialBanner(app, geometry) {
    const tutorial = app.tutorial;
    const game = app.game;
    if (!tutorial || !game || game.modeKey !== 'practice') return;
    if (tutorial.tapDone && tutorial.dragDone) return;
    let message;
    if (app.drag) {
      message = app.drag.targetContainerId
        ? '松手就串到这位客人的订单上'
        : '拖到客人订单卡上指定串；拖出锅外没对准会进托盘';
    } else if (!tutorial.tapDone) {
      message = '点一下亮着的水果，点击就能串成糖葫芦';
    } else {
      message = '按住亮着的水果拖动到上方订单卡上，就能串成糖葫芦';
    }
    const pot = geometry.pot;
    const barW = Math.min(pot.size - 16, 330);
    const bx = pot.x + (pot.size - barW) / 2;
    const by = pot.y + 8;
    ctx.save();
    fillRound(ctx, bx, by, barW, 28, 14, 'rgba(255,251,241,0.94)');
    strokeRound(ctx, bx, by, barW, 28, 14, 'rgba(232,174,74,0.9)', 1.5);
    text(ctx, message, pot.x + pot.size / 2, by + 14, 10.5, COLORS.ink, 'center', 'bold');
    ctx.restore();
  }

  // [2026/12/24] 拖动完成订单/撤销道具时的画面：
  // 1) 高亮手指下面的订单卡或托盘水果；2) 上方主界面正中提示拖到对应位置；
  // 3) 手指旁边画出正拖着的道具小浮标，避免玩家不知道道具在哪。
  function drawToolDrag(app, geometry) {
    const drag = app.toolDrag;
    if (!drag) return;
    const W = geometry.W;
    if (drag.target) {
      if (drag.target.type === 'order') {
        const rect = (app.orderCards && app.orderCards[drag.target.id]) || drag.target.rect;
        if (rect) {
          fillRound(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 12, 'rgba(243,196,91,0.18)');
          strokeRound(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 12, '#F3C45B', 3);
        }
      } else if (drag.target.type === 'slot') {
        const rect = drag.target.rect;
        if (rect) {
          fillRound(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 9, 'rgba(243,196,91,0.22)');
          strokeRound(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 9, '#F3C45B', 3);
        }
      }
    }

    const isComplete = drag.kind === 'completeOrder';
    const promptText = isComplete
      ? (drag.target ? '松开手，完成这张订单' : '拖到想完成的订单卡上松手')
      : (drag.target ? '松开手，撤销这颗水果' : '拖到想撤销的托盘水果上松手');
    const promptW = Math.min(W - 40, Math.max(176, promptText.length * 13 + 28));
    const promptX = (W - promptW) / 2;
    const promptY = geometry.top + geometry.header.h + 4;
    fillRound(ctx, promptX, promptY, promptW, 28, 14, 'rgba(65,38,29,0.94)');
    strokeRound(ctx, promptX, promptY, promptW, 28, 14, '#F3C45B', 1.5);
    text(ctx, promptText, W / 2, promptY + 14, 12, '#FFF8E9', 'center', 'bold');

    const label = isComplete ? '完成订单' : '撤销';
    const color = isComplete ? '#A0622D' : '#8A6848';
    const chipW = isComplete ? 92 : 70;
    const chipH = 30;
    const cx = Math.max(8 + chipW / 2, Math.min(W - 8 - chipW / 2, drag.x));
    const cy = Math.max(geometry.top + 62, drag.y - 28);
    ctx.save();
    ctx.globalAlpha = 0.96;
    fillRound(ctx, cx - chipW / 2, cy - chipH / 2, chipW, chipH, 15, 'rgba(255,249,236,0.97)');
    strokeRound(ctx, cx - chipW / 2, cy - chipH / 2, chipW, chipH, 15, drag.target ? '#5E8C58' : color, drag.target ? 2.5 : 1.5);
    drawToolIcon(isComplete ? 'complete' : 'undo', cx - chipW / 2 + 18, cy, color);
    text(ctx, label, cx - chipW / 2 + 32, cy, 12, COLORS.ink, 'left', 'bold');
    ctx.restore();
  }

  // [2026/12/19] 拖拽时跟着手指走的水果影子。
  function drawDragGhost(app) {
    const drag = app.drag;
    if (!drag || !app.game) return;
    const item = app.game.items[drag.itemId];
    const typeId = drag.type || (item && item.type);
    if (!typeId) return;
    const hit = (app.ui.hits || []).find(entry => entry.action === 'item' && entry.payload === drag.itemId);
    const r = hit ? Math.max(18, hit.w * 0.55) : 24;
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.translate(drag.x, drag.y - 6);
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    drawFruit(typeId, 0, 0, r * 2 / 0.78, app, { syrup: false });
    ctx.restore();
  }

  return function render(app) {
    renderApp = app;
    const W = app.layout.width;
    const H = app.layout.height;
    const ui = { hits: [] };
    app.ui = ui;
    ctx.setTransform(app.layout.dpr || 1, 0, 0, app.layout.dpr || 1, 0, 0);
    ctx.clearRect(0, 0, W, H);

    if (app.screen === 'splash') {
      const top = app.layout.safeTop;
      const bottom = H - app.layout.safeBottom;
      drawSplash(app, ui, W, H, top, bottom);
      if (app.privacyOpen) {
        ui.hits.length = 0;
        drawPrivacyModal(app, ui, W, H);
      }
    } else if (app.screen === 'home' || !app.game) {
      const top = app.layout.safeTop;
      const bottom = H - app.layout.safeBottom;
      drawHome(app, ui, W, H, top, bottom);
      if (app.privacyOpen) {
        ui.hits.length = 0;
        drawPrivacyModal(app, ui, W, H);
      } else if (app.settingsOpen) {
        ui.hits.length = 0;
        drawSettingsModal(app, ui, W, H);
      }
    } else {
      const geometry = computeGameLayout(app);
      drawBackground(W, H, false, app);
      drawGameHud(app, geometry);
      drawOrderPanel(app, geometry);
      drawCompletionFx(app, geometry);
      drawBoard(app, geometry);
      drawTutorialBanner(app, geometry);
      drawBossUrge(app, geometry);
      drawSlots(app, geometry);
      drawTools(app, geometry);
      drawSkewerAnimations(app);
      drawDragGhost(app);
      drawToolDrag(app, geometry);
      drawToast(app, geometry);

      if (app.confirm) {
        ui.hits.length = 0;
        drawConfirmModal(app, ui, W, H);
      } else if (app.game.phase === 'lost') {
        ui.hits.length = 0;
        drawLostModal(app, ui, W, H);
      } else if (app.game.phase === 'won') {
        ui.hits.length = 0;
        drawWinModal(app, ui, W, H);
      }
    }
  };
}

module.exports = {
  createRenderer,
  computeGameLayout,
  formatTime,
};
