'use strict';

// 固定种子的伪随机数。所有游戏共用，方便复现同一局和回归测试。
function makeRandom(seed) {
  let value = seed >>> 0;
  return function random() {
    value += 0x6D2B79F5;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(array, random) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const current = array[i];
    array[i] = array[j];
    array[j] = current;
  }
  return array;
}

module.exports = {
  makeRandom,
  shuffle,
};
