'use strict';

// 顾客只做演出，不参与订单消除，也没有耐心、离开、扣费等惩罚。
const CUSTOMERS = [
  { id: 'boy', name: '小男孩', color: '#E9B07C' },
  { id: 'girl', name: '小女孩', color: '#E9A0AE' },
  { id: 'man', name: '青年', color: '#91A9BE' },
  { id: 'woman', name: '姐姐', color: '#B58DA6' },
  { id: 'grandpa', name: '爷爷', color: '#A89B86' },
  { id: 'grandma', name: '奶奶', color: '#C77D72' },
  { id: 'golden', name: '金毛', color: '#D9A34E' },
  { id: 'malamute', name: '阿拉斯加', color: '#87939E' },
];

const WAIT_FIRST_MS = 20000;
const WAIT_REPEAT_MS = 16000;
const SPEECH_MS = 4000;

function customerForOrder(orderIndex) {
  return CUSTOMERS[orderIndex % CUSTOMERS.length];
}

// 订单 id 是 c0/c1...，用原始单号固定顾客，补单和撤销都不会变脸。
function orderIndex(containerId) {
  const match = /^c(\d+)$/.exec(String(containerId));
  return match ? Number(match[1]) : 0;
}

function createCustomerShow() {
  const appearedAt = {};
  const lastUrgedAt = {};
  let speech = null;
  let pausedAt = null;

  function reset() {
    Object.keys(appearedAt).forEach(key => delete appearedAt[key]);
    Object.keys(lastUrgedAt).forEach(key => delete lastUrgedAt[key]);
    speech = null;
    pausedAt = null;
  }

  function sync(activeIds, at, playing) {
    if (!playing) {
      if (pausedAt === null) pausedAt = at;
      return;
    }

    // 弹窗、广告和结算停留的时间全部补回等待起点，恢复后不会突然催单。
    if (pausedAt !== null) {
      const pausedMs = Math.max(0, at - pausedAt);
      Object.keys(appearedAt).forEach(key => { appearedAt[key] += pausedMs; });
      Object.keys(lastUrgedAt).forEach(key => { lastUrgedAt[key] += pausedMs; });
      if (speech) {
        speech.startedAt += pausedMs;
        speech.until += pausedMs;
      }
      pausedAt = null;
    }

    const active = activeIds || [];
    active.forEach(id => {
      if (appearedAt[id] === undefined) {
        appearedAt[id] = at;
        lastUrgedAt[id] = at;
      }
    });

    if (speech && at < speech.until) {
      return;
    }
    speech = null;

    // 两张单都等久时，优先催等得更久的那位。
    let chosen = null;
    active.forEach(id => {
      const waited = at - appearedAt[id];
      const sinceUrge = at - (lastUrgedAt[id] === undefined ? appearedAt[id] : lastUrgedAt[id]);
      if (waited < WAIT_FIRST_MS || sinceUrge < WAIT_REPEAT_MS) return;
      if (!chosen || appearedAt[id] < appearedAt[chosen]) chosen = id;
    });

    if (chosen !== null) {
      lastUrgedAt[chosen] = at;
      speech = {
        containerId: chosen,
        customer: customerForOrder(orderIndex(chosen)),
        text: '做完你的，做你的',
        until: at + SPEECH_MS,
        startedAt: at,
      };
    }
  }

  function getSpeech(at, playing) {
    if (!speech) return null;
    const time = playing === false && pausedAt !== null ? pausedAt : at;
    if (time >= speech.until) return null;
    return speech;
  }

  function getWaitingSeconds(containerId, at, playing) {
    if (appearedAt[containerId] === undefined) return 0;
    const time = playing === false && pausedAt !== null ? pausedAt : at;
    return Math.max(0, (time - appearedAt[containerId]) / 1000);
  }

  return { reset, sync, getSpeech, getWaitingSeconds, orderIndex };
}

module.exports = {
  CUSTOMERS,
  WAIT_FIRST_MS,
  WAIT_REPEAT_MS,
  SPEECH_MS,
  customerForOrder,
  orderIndex,
  createCustomerShow,
};
