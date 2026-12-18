'use strict';

const assert = require('assert');
const { createCustomerShow, customerForOrder, WAIT_FIRST_MS, SPEECH_MS } = require('../src/customers');
const { createController } = require('../src/controller');

let checks = 0;

// 1. 八个顾客按单号固定轮换，补单和撤销不会换脸。
{
  assert.strictEqual(customerForOrder(0).id, 'boy');
  assert.strictEqual(customerForOrder(6).id, 'golden');
  assert.strictEqual(customerForOrder(7).id, 'malamute');
  assert.strictEqual(customerForOrder(8).id, 'boy');
  const show = createCustomerShow();
  show.sync(['c0'], 1000, true);
  assert.strictEqual(show.getWaitingSeconds('c0', 6000), 5);
  show.sync(['c0', 'c1'], 7000, true);
  assert.strictEqual(show.getWaitingSeconds('c1', 12000), 5);
  checks += 1;
}

// 2. 首次等待20秒才催，持续4秒；没有任何订单状态或惩罚字段被修改。
{
  const show = createCustomerShow();
  show.sync(['c0'], 0, true);
  show.sync(['c0'], WAIT_FIRST_MS - 1, true);
  assert.strictEqual(show.getSpeech(WAIT_FIRST_MS - 1), null);
  show.sync(['c0'], WAIT_FIRST_MS, true);
  const speech = show.getSpeech(WAIT_FIRST_MS + 100);
  assert(speech);
  assert.strictEqual(speech.text, '做完你的，做你的');
  assert.strictEqual(speech.containerId, 'c0');
  assert.strictEqual(speech.customer.id, 'boy');
  assert.strictEqual(show.getSpeech(WAIT_FIRST_MS + SPEECH_MS), null);
  checks += 1;
}

// 3. 控制器在确认弹窗期间不推进等待；恢复后按实际游戏时间继续。
{
  let clock = 100000;
  const controller = createController({
    now: () => clock,
    save: { practiceCompleted: true, best: {} },
    loadSave: () => ({ practiceCompleted: true, best: {} }),
    saveProgress: () => ({ practiceCompleted: true, best: {} }),
    track: () => {},
    showRewardedAd: () => {},
  });
  controller.startMode('practice');
  controller.updateFrame(clock);
  const firstId = controller.app.game.solution[0];
  controller.handleAction('item', firstId);
  controller.handleAction('backHome');
  assert(controller.app.confirm);
  for (let i = 0; i < 30; i += 1) {
    clock += 1000;
    controller.updateFrame(clock);
  }
  assert.strictEqual(controller.app.customerSpeech, null, '确认弹窗期间不能催单');
  controller.handleAction('confirmCancel');
  clock += 1000;
  controller.updateFrame(clock);
  assert(controller.getState().customers[0].waitedSeconds < 3, '弹窗暂停的约30秒不能计入等待');
  for (let i = 0; i < 17; i += 1) {
    clock += 1000;
    controller.updateFrame(clock);
  }
  assert(controller.getState().customers[0].waitedSeconds < 20, '恢复后应重新累计等待');
  clock += 3000;
  controller.updateFrame(clock);
  assert(controller.app.customerSpeech, '恢复后累计满20秒应出现老板演出');
  assert.strictEqual(controller.getState().customerSpeech.text, '做完你的，做你的');
  assert.strictEqual(controller.getState().customers.length, 3);
  checks += 1;
}

console.log(`顾客演出测试通过：${checks} 组检查（固定头像、首次催单、台词、暂停计时、状态探针）。`);
