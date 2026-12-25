import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
let definition;
const sandbox = {
  window: {
    __ModuleLoader__: {
      load(value) {
        definition = value;
      },
    },
  },
};
vm.runInNewContext(source, sandbox, { filename: 'client.js' });

assert.ok(definition, 'client.js registers a DSH client module');
const client = definition.factory((specifier) => {
  if (specifier === 'react') return { createElement() {}, Fragment: 'fragment' };
  throw new Error(`Unexpected client dependency: ${specifier}`);
});
const {
  classifyOutcome,
  composeNotice,
  findFinishedSessions,
  getText,
  outcomeFromBinding,
  readOutcome,
} = client.__testing;

const zh = getText({ locale: { getLocale: () => ({ active: 'zh-CN' }) } });
const en = getText({ locale: { getLocale: () => ({ active: 'en-US' }) } });

test('registers under the renamed module id and exposes the overlay slot', () => {
  assert.equal(definition.id, 'dsh-work-reminder');
  assert.deepEqual(Array.from(client.inject), [
    'slots', 'sessions', 'uiSession', 'uiSession.sessionStatus', 'uiWorkspace', 'locale',
  ]);
  let registration;
  client.apply({
    sessions: {},
    uiWorkspace: {},
    locale: {},
    slots: { inject: (_name, register) => register(), register: (value) => { registration = value; } },
  });
  assert.equal(registration.name, 'shell.overlay');
  assert.equal(registration.id, 'dsh-work-reminder.notices');
});

test('the first snapshot never raises a reminder', () => {
  const next = new Map([['done', { running: false }]]);
  assert.equal(findFinishedSessions(null, next, () => ({ origin: 'user' })).length, 0);
});

test('only top-level sessions that stopped running finish a turn', () => {
  const previous = new Map([
    ['top', { running: true }],
    ['sub', { running: true }],
    ['side', { running: true }],
    ['still', { running: true }],
    ['idle', { running: false }],
  ]);
  const next = new Map([
    ['top', { running: false }],
    ['sub', { running: false }],
    ['side', { running: false }],
    ['still', { running: true }],
    ['idle', { running: false }],
    ['appeared-idle', { running: false }],
  ]);
  const rows = {
    top: { origin: 'user' },
    sub: { origin: 'subagent' },
    side: { origin: 'side' },
    still: { origin: 'user' },
    idle: { origin: 'user' },
    'appeared-idle': { origin: 'user' },
  };
  const finished = findFinishedSessions(previous, next, (id) => rows[id]);
  assert.deepEqual(Array.from(finished, ([id]) => id), ['top']);
});

test('maps turn-end reasons without guessing success', () => {
  assert.equal(classifyOutcome('completed', false), 'success');
  assert.equal(classifyOutcome('error', false), 'error');
  assert.equal(classifyOutcome('completed', true), 'error');
  assert.equal(classifyOutcome('aborted', false), 'aborted');
  assert.equal(classifyOutcome('max-tokens', false), 'max-tokens');
  assert.equal(classifyOutcome('blocked', false), 'blocked');
  assert.equal(classifyOutcome(undefined, false), 'unknown');
  assert.equal(classifyOutcome('something-new', false), 'unknown');
});

test('reads only a turn that ended after the baseline', () => {
  const binding = {
    eventSource: {
      getSnapshot: () => ({
        entries: [
          { event: { type: 'turn/end', data: { turn: 2, reason: { kind: 'error' } } } },
          { event: { type: 'message', data: {} } },
          { event: { type: 'turn/end', data: { turn: 3, reason: { kind: 'completed' } } } },
        ],
      }),
    },
  };
  assert.equal(outcomeFromBinding(binding, 2), 'completed');
  assert.equal(outcomeFromBinding(binding, 3), undefined);
  assert.equal(outcomeFromBinding(binding, undefined), 'completed');
  assert.equal(outcomeFromBinding(undefined, 2), undefined);
});

test('an unavailable running status reports completionFailed as an error', async () => {
  assert.equal(await readOutcome({}, 's1', { completionFailed: true }, 1), 'error');
  assert.equal(await readOutcome({}, 's1', { running: false }, 1), 'unknown');
});

test('builds the Chinese successful reminder and matching notification', () => {
  const notice = composeNotice([
    { sessionId: 's1', kind: 'success', sessionTitle: '修复登录' },
  ], zh, 1);
  assert.equal(notice.tone, 'success');
  assert.equal(notice.sound, 'success');
  assert.equal(notice.headline, '任务完成');
  assert.equal(notice.detail, '修复登录 · 点击查看结果');
  assert.equal(notice.notificationTitle, 'DeepSeek Harness · 任务完成');
  assert.equal(notice.notificationBody, '「修复登录」点击查看结果。');
  assert.equal(notice.ttlMs, 12000);
});

test('builds the English failed reminder with its own tone and lifetime', () => {
  const notice = composeNotice([
    { sessionId: 's1', kind: 'error', sessionTitle: 'Build report' },
  ], en, 2);
  assert.equal(notice.tone, 'error');
  assert.equal(notice.sound, 'error');
  assert.equal(notice.headline, 'Task failed');
  assert.equal(notice.detail, 'Build report · View error');
  assert.equal(notice.notificationTitle, 'DeepSeek Harness · Task failed');
  assert.equal(notice.notificationBody, '“Build report” View error.');
  assert.equal(notice.ttlMs, 30000);
});

test('groups a burst into one notice and one notification', () => {
  const notice = composeNotice([
    { sessionId: 'a', kind: 'success', sessionTitle: 'A' },
    { sessionId: 'b', kind: 'error', sessionTitle: 'B' },
    { sessionId: 'c', kind: 'error', sessionTitle: 'C' },
  ], zh, 3);
  assert.equal(notice.tone, 'error');
  assert.equal(notice.sound, 'error');
  assert.equal(notice.headline, '3 个任务已结束');
  assert.equal(notice.detail, '1 个完成 · 2 个出错 · 点击查看');
  assert.equal(notice.notificationTitle, 'DeepSeek Harness · 3 个任务已结束');
  assert.equal(notice.notificationBody, '1 个完成 · 2 个出错。点击查看完成的会话。');
});

test('reports an all-success burst separately from a mixed one', () => {
  const notice = composeNotice([
    { sessionId: 'a', kind: 'success', sessionTitle: 'A' },
    { sessionId: 'b', kind: 'success', sessionTitle: 'B' },
  ], en, 4);
  assert.equal(notice.tone, 'success');
  assert.equal(notice.sound, 'success');
  assert.equal(notice.headline, '2 tasks completed');
  assert.equal(notice.detail, '2 completed · Click to view');
  assert.equal(notice.ttlMs, 12000);
});
