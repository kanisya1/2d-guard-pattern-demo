/**
 * Centralized keyboard and pointer input manager.
 */
export function createInputManager(canvas, logicalSize, callbacks = {}) {
  const pressedKeys = new Set();

  function onKeyDown(event) {
    const code = event.code;

    if (code === 'Space' || code.startsWith('Arrow')) {
      event.preventDefault();
    }

    if (!pressedKeys.has(code)) {
      pressedKeys.add(code);

      if (code === 'Space' && typeof callbacks.onTogglePause === 'function') {
        callbacks.onTogglePause();
      } else if (code === 'KeyR' && typeof callbacks.onReset === 'function') {
        callbacks.onReset();
      } else if (code === 'Escape' && typeof callbacks.onEscape === 'function') {
        callbacks.onEscape();
      } else if (code === 'KeyE' && typeof callbacks.onSmoke === 'function') {
        callbacks.onSmoke();
      } else if (code === 'KeyQ' && typeof callbacks.onBoost === 'function') {
        callbacks.onBoost();
      }
    }
  }

  function onKeyUp(event) {
    pressedKeys.delete(event.code);
  }

  function toLogicalCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = logicalSize.width / (rect.width || 1);
    const scaleY = logicalSize.height / (rect.height || 1);

    return {
      x: Math.round((clientX - rect.left) * scaleX),
      y: Math.round((clientY - rect.top) * scaleY),
    };
  }

  function onPointerMove(event) {
    if (typeof callbacks.onPointerMove !== 'function') return;
    const coords = toLogicalCoords(event.clientX, event.clientY);
    callbacks.onPointerMove(coords.x, coords.y, true);
  }

  function onPointerLeave() {
    if (typeof callbacks.onPointerMove !== 'function') return;
    callbacks.onPointerMove(0, 0, false);
  }

  function attach() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
  }

  function detach() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerleave', onPointerLeave);
    pressedKeys.clear();
  }

  function isDown(code) {
    return pressedKeys.has(code);
  }

  return {
    attach,
    detach,
    isDown,
  };
}
