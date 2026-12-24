'use strict';

const { createGame, isExposed, exposedItems, describeOrderBlock, clickItem, drainSlots, useHint, shakeBoard, useUndo, completeOrder, revive, recoverSystemSoftLock } = require('./core/engine');
const picking = require('./core/picking');
const recovery = require('./core/recovery');
const pot = require('./core/pot');
const { generateLayout } = require('./core/layout');
const { validateTheme, validateMode } = require('./core/validate');
const { makeRandom, shuffle } = require('./core/rng');

module.exports = {
  createGame,
  drainSlots,
  isExposed,
  exposedItems,
  describeOrderBlock,
  clickItem,
  useHint,
  shakeBoard,
  useUndo,
  completeOrder,
  revive,
  recoverSystemSoftLock,
  ...picking,
  ...recovery,
  ...pot,
  generateLayout,
  validateTheme,
  validateMode,
  makeRandom,
  shuffle,
};
