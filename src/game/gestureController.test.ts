import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTION_DOUBLE_JUMP,
  ACTION_DUCK,
  ACTION_JUMP,
  ACTION_PAUSE,
  ACTION_RESUME,
  ACTION_RUN,
  GESTURE_CLASS_NAMES,
  PAUSE_HOLD_SECONDS,
  RESUME_HOLD_SECONDS,
  UnifiedInputController,
} from './gestureController';

test('V2 6-class GestureBrain mapping: run, 1-finger jump, 2-finger double_jump, open-palm duck', () => {
  assert.equal(GESTURE_CLASS_NAMES.length, 6);
  const ctrl = new UnifiedInputController({ continuousJumpHold: false });

  // 0: Tay thả lỏng / nắm tay -> run
  ctrl.applyGestureAction(ACTION_RUN);
  let cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.jumpPressed, false);
  assert.equal(cmd.doubleJumpPressed, false);
  assert.equal(cmd.duckHeld, false);
  assert.equal(cmd.activeGestureName, 'run');

  // 1: 1 ngón -> one-shot jumpPressed
  ctrl.applyGestureAction(ACTION_JUMP);
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.jumpPressed, true);
  assert.equal(cmd.doubleJumpPressed, false);
  assert.equal(cmd.duckHeld, false);
  assert.equal(cmd.activeGestureName, 'jump');

  // Holding 1 finger on subsequent frames does NOT spam jumpPressed in default edge mode
  ctrl.applyGestureAction(ACTION_JUMP);
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.jumpPressed, false);
  assert.equal(cmd.jumpHeld, false);

  // 2: 2 ngón -> one-shot doubleJumpPressed
  ctrl.applyGestureAction(ACTION_DOUBLE_JUMP);
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.jumpPressed, false);
  assert.equal(cmd.doubleJumpPressed, true);
  assert.equal(cmd.duckHeld, false);
  assert.equal(cmd.activeGestureName, 'double_jump');

  // Holding 2 fingers does not re-trigger doubleJumpPressed
  ctrl.applyGestureAction(ACTION_DOUBLE_JUMP);
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.doubleJumpPressed, false);

  // 3: Xòe cả bàn tay -> duckHeld stays true continuously while held
  ctrl.applyGestureAction(ACTION_DUCK);
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.duckHeld, true);
  assert.equal(cmd.jumpPressed, false);
  assert.equal(cmd.doubleJumpPressed, false);
  assert.equal(cmd.activeGestureName, 'duck');

  ctrl.applyGestureAction(ACTION_DUCK);
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.duckHeld, true);

  // Returning to run releases duck
  ctrl.applyGestureAction(ACTION_RUN);
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.duckHeld, false);
});

test('Thumbs-down (ACTION_PAUSE = 4) requires holding ~1 second while playing', () => {
  const ctrl = new UnifiedInputController();

  ctrl.applyGestureAction(ACTION_PAUSE);

  // Holding 0.5s should NOT trigger pause yet, but show ~50% hold progress
  let sig = ctrl.stepSystemGestures(0.5, 'playing');
  assert.equal(sig.triggerPause, false);
  assert.ok(sig.pauseHoldProgress >= 0.49 && sig.pauseHoldProgress <= 0.51);

  // Holding another 0.5s reaches PAUSE_HOLD_SECONDS (1.0s) and triggers once
  sig = ctrl.stepSystemGestures(PAUSE_HOLD_SECONDS - 0.5, 'playing');
  assert.equal(sig.triggerPause, true);

  // Staying latched while still holding thumbs-down must NOT re-trigger
  sig = ctrl.stepSystemGestures(1.2, 'playing');
  assert.equal(sig.triggerPause, false);

  // Releasing thumbs-down resets the latch
  ctrl.applyGestureAction(ACTION_RUN);
  sig = ctrl.stepSystemGestures(0.1, 'playing');
  assert.equal(sig.triggerPause, false);
  assert.equal(sig.pauseHoldProgress, 0);
});

test('Thumbs-up (ACTION_RESUME = 5) requires ~1s hold and works on title, paused, gameover, and victory (ignored during playing)', () => {
  assert.equal(RESUME_HOLD_SECONDS, 1.0);
  const ctrl = new UnifiedInputController();

  ctrl.applyGestureAction(ACTION_RESUME);

  // Strictly ignored during active gameplay ('playing')
  let sig = ctrl.stepSystemGestures(1.2, 'playing');
  assert.equal(sig.triggerResume, false);
  assert.equal(sig.resumeHoldProgress, 0);

  // Holding 0.5s on title screen ('title') fills progress to ~50% without triggering early
  sig = ctrl.stepSystemGestures(0.5, 'title');
  assert.equal(sig.triggerResume, false);
  assert.ok(sig.resumeHoldProgress >= 0.49 && sig.resumeHoldProgress <= 0.51);

  // Holding remaining 0.5s reaches 1.0s and triggers start once, latched until released
  sig = ctrl.stepSystemGestures(RESUME_HOLD_SECONDS - 0.5, 'title');
  assert.equal(sig.triggerResume, true);
  sig = ctrl.stepSystemGestures(1.0, 'title');
  assert.equal(sig.triggerResume, false);

  // Release before testing 'paused'
  ctrl.applyGestureAction(ACTION_RUN);
  ctrl.stepSystemGestures(0.5, 'paused');
  ctrl.applyGestureAction(ACTION_RESUME);

  // Holding 0.5s during 'paused' fills progress to ~50% without triggering early
  sig = ctrl.stepSystemGestures(0.5, 'paused');
  assert.equal(sig.triggerResume, false);
  assert.ok(sig.resumeHoldProgress >= 0.49 && sig.resumeHoldProgress <= 0.51);

  // Holding remaining 0.5s reaches 1.0s and triggers resume once
  sig = ctrl.stepSystemGestures(RESUME_HOLD_SECONDS - 0.5, 'paused');
  assert.equal(sig.triggerResume, true);

  // Latched until released
  sig = ctrl.stepSystemGestures(1.0, 'paused');
  assert.equal(sig.triggerResume, false);

  // Release then hold 1s during 'gameover' -> triggers restart!
  ctrl.applyGestureAction(ACTION_RUN);
  ctrl.stepSystemGestures(0.5, 'gameover');
  ctrl.applyGestureAction(ACTION_RESUME);
  sig = ctrl.stepSystemGestures(0.5, 'gameover');
  assert.equal(sig.triggerResume, false);
  assert.ok(sig.resumeHoldProgress >= 0.49 && sig.resumeHoldProgress <= 0.51);
  sig = ctrl.stepSystemGestures(0.5, 'gameover');
  assert.equal(sig.triggerResume, true);

  // Release then hold 1s during 'victory' -> triggers Next Level / Play Again!
  ctrl.applyGestureAction(ACTION_RUN);
  ctrl.stepSystemGestures(0.5, 'victory');
  ctrl.applyGestureAction(ACTION_RESUME);
  sig = ctrl.stepSystemGestures(0.5, 'victory');
  assert.equal(sig.triggerResume, false);
  assert.ok(sig.resumeHoldProgress >= 0.49 && sig.resumeHoldProgress <= 0.51);
  sig = ctrl.stepSystemGestures(0.5, 'victory');
  assert.equal(sig.triggerResume, true);
});

test('continuousJumpHold option enables held 1-finger ground hops while keeping double_jump edge-triggered', () => {
  const ctrl = new UnifiedInputController({ continuousJumpHold: true });

  ctrl.applyGestureAction(ACTION_JUMP);
  let cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.jumpPressed, true);
  assert.equal(cmd.jumpHeld, true);

  ctrl.applyGestureAction(ACTION_JUMP);
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.jumpPressed, false);
  assert.equal(cmd.jumpHeld, true);

  ctrl.applyGestureAction(ACTION_RUN);
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.jumpHeld, false);
});

test('keyboard input handles Jump, Double Jump, Duck (ArrowDown/KeyS), ignores repeat, and clears cleanly', () => {
  const ctrl = new UnifiedInputController();

  ctrl.onKeyDown('Space', false);
  let cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.jumpPressed, true);

  // Key repeat while held must not re-fire
  ctrl.onKeyDown('Space', true);
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.jumpPressed, false);

  // W triggers double jump
  ctrl.onKeyDown('KeyW', false);
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.doubleJumpPressed, true);

  // ArrowDown / KeyS holds duck
  ctrl.onKeyDown('ArrowDown', false);
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.duckHeld, true);
  ctrl.onKeyUp('ArrowDown');
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.duckHeld, false);

  // clearAll resets pending edges and held state
  ctrl.onKeyDown('KeyS', false);
  ctrl.onKeyDown('ArrowUp', false);
  ctrl.clearAll();
  cmd = ctrl.consumeFrameCommand();
  assert.equal(cmd.jumpPressed, false);
  assert.equal(cmd.doubleJumpPressed, false);
  assert.equal(cmd.duckHeld, false);
  assert.equal(cmd.firePressed, false);
});

test('Kamehameha fire triggers via F/K/ArrowRight, triggerFire, and thumbs-up without misfiring after resume', () => {
  const ctrl = new UnifiedInputController();

  for (const key of ['KeyF', 'KeyK', 'KeyD', 'ArrowRight']) {
    ctrl.onKeyDown(key, false);
    const cmd = ctrl.consumeFrameCommand();
    assert.equal(cmd.firePressed, true, `${key} should trigger firePressed`);
    ctrl.onKeyDown(key, true);
    assert.equal(ctrl.consumeFrameCommand().firePressed, false, 'Key repeat must not re-fire');
    ctrl.onKeyUp(key);
  }

  ctrl.triggerFire();
  assert.equal(ctrl.consumeFrameCommand().firePressed, true);
  assert.equal(ctrl.consumeFrameCommand().firePressed, false);

  // Thumbs-up held to resume from pause must NOT accidentally fire once gameplay resumes
  ctrl.applyGestureAction(ACTION_RESUME);
  const sig = ctrl.stepSystemGestures(RESUME_HOLD_SECONDS, 'paused');
  assert.equal(sig.triggerResume, true);
  ctrl.clearAll(); // mimics handleResume()
  ctrl.applyGestureAction(ACTION_RESUME); // user still holding thumb up on first playing frame
  assert.equal(ctrl.consumeFrameCommand().firePressed, false, 'Held resume thumb must not misfire Kamehameha');

  // After lowering thumb and flashing thumbs-up intentionally during play -> fires!
  ctrl.applyGestureAction(ACTION_RUN);
  ctrl.consumeFrameCommand();
  ctrl.applyGestureAction(ACTION_RESUME);
  assert.equal(ctrl.consumeFrameCommand().firePressed, true, 'Fresh thumbs-up during play fires Kamehameha');
});

test('Hollow Purple triggers via KeyQ or HUD button only: edge-triggered, clears on clearAll, and never activated by gestures 0..5', () => {
  const ctrl = new UnifiedInputController();

  // No gesture (0..5) ever activates hollowPurplePressed
  for (const action of [
    ACTION_RUN,
    ACTION_JUMP,
    ACTION_DOUBLE_JUMP,
    ACTION_DUCK,
    ACTION_PAUSE,
    ACTION_RESUME,
  ] as const) {
    ctrl.applyGestureAction(action);
    const cmd = ctrl.consumeFrameCommand();
    assert.equal(cmd.hollowPurplePressed, false, `Gesture ${action} must NOT trigger Hollow Purple`);
  }

  // KeyQ triggers Hollow Purple once, ignores key repeat & held state, and does not trigger Kamehameha
  ctrl.onKeyDown('KeyQ', false);
  const qCmd = ctrl.consumeFrameCommand();
  assert.equal(qCmd.hollowPurplePressed, true, 'KeyQ should trigger hollowPurplePressed');
  assert.equal(qCmd.firePressed, false, 'KeyQ must NOT trigger Kamehameha firePressed');
  ctrl.onKeyDown('KeyQ', true);
  assert.equal(ctrl.consumeFrameCommand().hollowPurplePressed, false, 'KeyQ repeat must not re-fire');
  ctrl.onKeyDown('KeyQ', false);
  assert.equal(ctrl.consumeFrameCommand().hollowPurplePressed, false, 'Held KeyQ must not re-fire before keyup');
  ctrl.onKeyUp('KeyQ');

  // Triggering via HUD button sets hollowPurplePressed once and auto-clears
  ctrl.triggerHollowPurple();
  assert.equal(ctrl.consumeFrameCommand().hollowPurplePressed, true);
  assert.equal(ctrl.consumeFrameCommand().hollowPurplePressed, false);

  // clearAll cancels pending KeyQ / button press
  ctrl.onKeyDown('KeyQ', false);
  ctrl.clearAll();
  assert.equal(ctrl.consumeFrameCommand().hollowPurplePressed, false);
});

test('Invincibility triggers via KeyB or triggerInvincible HUD button, edge-triggered, ignores repeat, and clears on clearAll; legacy KeyU is unbound', () => {
  const ctrl = new UnifiedInputController();

  // Legacy KeyU (removed Bom Vĩ Thú) must not trigger any skill
  ctrl.onKeyDown('KeyU', false);
  const uCmd = ctrl.consumeFrameCommand();
  assert.equal(uCmd.firePressed, false);
  assert.equal(uCmd.hollowPurplePressed, false);
  assert.equal(uCmd.invinciblePressed, false);
  ctrl.onKeyUp('KeyU');

  ctrl.onKeyDown('KeyB', false);
  const bCmd = ctrl.consumeFrameCommand();
  assert.equal(bCmd.invinciblePressed, true, 'KeyB should trigger invinciblePressed');
  assert.equal(bCmd.firePressed, false);
  assert.equal(bCmd.hollowPurplePressed, false);

  ctrl.onKeyDown('KeyB', true);
  assert.equal(ctrl.consumeFrameCommand().invinciblePressed, false, 'KeyB repeat must not re-fire');
  ctrl.onKeyUp('KeyB');

  ctrl.triggerInvincible();
  assert.equal(ctrl.consumeFrameCommand().invinciblePressed, true);
  assert.equal(ctrl.consumeFrameCommand().invinciblePressed, false);

  ctrl.onKeyDown('KeyB', false);
  ctrl.clearAll();
  assert.equal(ctrl.consumeFrameCommand().invinciblePressed, false);
});

