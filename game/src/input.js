// Farlight Charter — keyboard and mouse input. One job: turn device events into game input.
export function createInput() {
  return {
    keys: new Set(),
    thrust: false,
    turn: 0,
    brake: false,
    scanQueued: false,
    rescueQueued: false,
    click: null, // { x, y } in canvas coordinates, consumed by main
    hover: { x: 0, y: 0 },
  };
}

const KEYMAP = {
  KeyW: 'thrust', ArrowUp: 'thrust',
  KeyS: 'brake', ArrowDown: 'brake',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

export function attachInput(input, canvas, onAction) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const action = KEYMAP[event.code];
    if (action) {
      input.keys.add(action);
      event.preventDefault();
    }
    if (event.code === 'KeyE') input.scanQueued = true;
    if (event.code === 'KeyR') input.rescueQueued = true;
    if (event.code === 'Enter' || event.code === 'Space') onAction('confirm');
    if (event.code === 'Escape') onAction('escape');
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) input.keys.delete(action);
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.hover.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    input.hover.y = (event.clientY - rect.top) * (canvas.height / rect.height);
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
}

/** Fold the held keys into this frame's steering values. */
export function pollInput(input) {
  input.thrust = input.keys.has('thrust');
  input.brake = input.keys.has('brake');
  input.turn = (input.keys.has('right') ? 1 : 0) - (input.keys.has('left') ? 1 : 0);
  const scan = input.scanQueued;
  const rescue = input.rescueQueued;
  input.scanQueued = false;
  input.rescueQueued = false;
  return { thrust: input.thrust, turn: input.turn, brake: input.brake, scan, rescue };
}
