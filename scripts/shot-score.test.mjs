// Run with Node 24+ using node --test scripts/shot-score.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreShot } from '../src/shot-score.ts';

const shot = { moment: { elbow: 160, knee: 175, time: 1 }, stance: { knee: 160 }, holdSeconds: 0.29999999999 };
const motion = { lift: { to: 1, pauses: 0, reversals: 0 } };

test('includes the thresholds and rounds timing to the sampling interval', () => {
  assert.equal(scoreShot(shot, motion).percent, 100);
  assert.equal(scoreShot(shot, { lift: { ...motion.lift, pauses: 1 } }).percent, 75);
});
test('a cut-off ending is unknown, a visible short finish counts', () => {
  const short = { ...shot, holdSeconds: 0.1 };
  assert.equal(scoreShot(short, motion).percent, 75);
  const limited = scoreShot({ ...short, holdLimited: true }, motion);
  assert.equal(limited.measured, 3);
  assert.equal(limited.percent, 100);
});
test('requires the elbow, preparation and at least three measurements', () => {
  assert.equal(scoreShot(undefined, {}).percent, undefined);
  assert.equal(scoreShot({ ...shot, moment: { knee: 175, time: 1 } }, motion).percent, undefined);
  assert.equal(scoreShot({ ...shot, stance: undefined }, {}).percent, undefined);
  assert.equal(scoreShot({ ...shot, holdSeconds: 0, holdLimited: true }, { lift: { ...motion.lift, to: 5 } }).percent, undefined);
});
