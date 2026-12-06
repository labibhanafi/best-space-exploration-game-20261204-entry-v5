// Keyboard + mouse input state. Held keys count as input (so the autopilot
// never re-engages mid-thrust), and clicks set a course the autopilot flies.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    mouseDown: false,
    anyHeld: false,
    pressed: new Set(),
  };
  const code = (e) => e.code;
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!input.keys.has(e.code)) input.pressed.add(e.code);
    input.keys.add(e.code);
    input.anyHeld = true;
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    input.anyHeld = input.keys.size > 0;
  });
  window.addEventListener('blur', () => { input.keys.clear(); input.anyHeld = false; });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - r.left;
    input.mouse.y = e.clientY - r.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - r.left;
    input.mouse.y = e.clientY - r.top;
    input.mouseDown = true;
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.clickX = e.clientX - r.left;
    input.mouse.clickY = e.clientY - r.top;
    input.mouse.clicked = true;
  });
  input.consumeClick = () => {
    const c = input.mouse.clicked;
    input.mouse.clicked = false;
    return c ? { x: input.mouse.clickX, y: input.mouse.clickY } : null;
  };
  input.consumePressed = (c) => {
    const had = input.pressed.has(c);
    input.pressed.delete(c);
    return had;
  };
  input.endFrame = () => { input.pressed.clear(); };
  return input;
}
