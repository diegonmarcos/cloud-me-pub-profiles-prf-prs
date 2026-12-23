#!/usr/bin/env node
'use strict';
const assert = require('assert');
const { settleTransient } = require('./link-transient');
const ol = 'https://covers.openlibrary.org/b/isbn/1-M.jpg', yt = 'https://i.ytimg.com/vi/x/hqdefault.jpg';
const closed = url => [{ kind: 'image', url, status: 'FAILED net::ERR_CONNECTION_CLOSED' }, { kind: 'dom-placeholder', url, status: 'not rendered' }];
const run = async (bad, answers) => {
  let n = 0;
  const r = await settleTransient(bad, async () => answers[Math.min(n++, answers.length - 1)], [0, 0, 0], async () => {});
  return { ...r, calls: n };
};
(async () => {
  let r = await run(closed(ol), [null, 200]);
  assert.deepStrictEqual([r.bad, r.warnings, r.calls], [[], [], 2], 'a retry that serves the image clears it');
  r = await run(closed(ol), [null]);
  assert.deepStrictEqual([r.bad.length, r.warnings.length, r.calls], [0, 1, 3], 'still unreachable: warned, never silent');
  r = await run(closed(ol), [null, 404]);
  assert.deepStrictEqual([r.bad.map(b => b.status), r.warnings.length], [[404], 0], 'a real 404 behind a dropped connection stays broken');
  r = await run(closed(ol), [503]);
  assert.deepStrictEqual([r.bad.map(b => b.status), r.calls], [[503], 3], 'a server error that persists stays broken');
  const real = [{ kind: 'image', url: ol, status: 404 }];
  r = await run(real, [200]);
  assert.deepStrictEqual([r.bad, r.calls], [real, 0], 'a 404 seen by the page is never retried away');
  r = await run(closed(yt), [200]);
  assert.deepStrictEqual([r.bad.length, r.calls], [2, 0], 'other hosts are not transient');
  console.log('ok   link-transient: 6 cases');
})().catch(e => { console.error('FAIL ' + e.message); process.exit(1); });
