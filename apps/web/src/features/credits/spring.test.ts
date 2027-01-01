import { test } from 'bun:test';
import assert from 'node:assert/strict';

import { advance, spring } from './spring';

// Reference values from DinoWiki-Credits.html tick(), in seconds.
test('keeps position and momentum when the user reverses a moving sheet', () => {
  const lift = spring();
  lift.goal = 1;
  for (const step of [0.016, 0.032, 0.05]) advance(lift, step);
  assert.ok(Math.abs(lift.position - 0.6246645618290857) < 1e-10);
  lift.goal = 0;
  advance(lift, 0.016);
  assert.ok(Math.abs(lift.position - 0.6698383976965936) < 1e-10);
  assert.ok(Math.abs(lift.velocity - 0.17415024506141724) < 1e-10);
  assert.equal(advance(lift, 0.55), false);
  assert.deepEqual(lift, spring());
});
test('matches the short press impulse across frame rates', () => {
  for (const steps of [[0.016], [0.008, 0.008]]) {
    const pressure = spring();
    pressure.velocity = 32;
    for (const step of steps) advance(pressure, step);
    assert.ok(Math.abs(pressure.position - 0.38374334001568056) < 1e-10);
    assert.ok(Math.abs(pressure.velocity - 16.982887406057372) < 1e-10);
  }
});
