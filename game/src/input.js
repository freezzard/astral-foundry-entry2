// Astral Foundry — forge input: keyboard plus mouse, read every frame as a plain
// snapshot. Movement keys, firing, bombs and pause live here; the game loop only
// ever reads the snapshot, never the raw events.
export class FoundryInput {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.keysDown = new Set();
    this.mouseX = 640;
    this.mouseY = 360;
    this.mouseDown = false;
    this.mouseSeen = false;
    this.pausePressed = false;
    this.bombPressed = false;
    this.mutePressed = false;
    this.anyPressed = false;
    this.attachListeners(canvasElement);
  }

  attachListeners(canvasElement) {
    const keyHandler = (event) => {
      const named = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
      const scrollKey = named.includes(event.key);
      if (scrollKey) {
        event.preventDefault();
      }
      const repeat = event.repeat;
      if (repeat) {
        return;
      }
      this.keysDown.add(event.key.toLowerCase());
      this.anyPressed = true;
      const pauseKey = event.key === 'p' || event.key === 'P' || event.key === 'Escape';
      if (pauseKey) {
        this.pausePressed = true;
      }
      const bombKey = event.key === 'b' || event.key === 'B' || event.key === 'Shift';
      if (bombKey) {
        this.bombPressed = true;
      }
      const muteKey = event.key === 'm' || event.key === 'M';
      if (muteKey) {
        this.mutePressed = true;
      }
    };
    const keyUpHandler = (event) => {
      this.keysDown.delete(event.key.toLowerCase());
    };
    const mouseMoveHandler = (event) => {
      const rect = canvasElement.getBoundingClientRect();
      const scaledX = (event.clientX - rect.left) * (1280 / rect.width);
      const scaledY = (event.clientY - rect.top) * (720 / rect.height);
      this.mouseX = scaledX;
      this.mouseY = scaledY;
      this.mouseSeen = true;
    };
    const mouseDownHandler = (event) => {
      const primary = event.button === 0;
      if (primary) {
        this.mouseDown = true;
        this.anyPressed = true;
      }
      const secondary = event.button === 2;
      if (secondary) {
        this.bombPressed = true;
      }
      mouseMoveHandler(event);
    };
    const mouseUpHandler = (event) => {
      const primary = event.button === 0;
      if (primary) {
        this.mouseDown = false;
      }
    };
    const blurHandler = () => {
      this.keysDown.clear();
      this.mouseDown = false;
    };
    window.addEventListener('keydown', keyHandler);
    window.addEventListener('keyup', keyUpHandler);
    canvasElement.addEventListener('mousemove', mouseMoveHandler);
    canvasElement.addEventListener('mousedown', mouseDownHandler);
    window.addEventListener('mouseup', mouseUpHandler);
    window.addEventListener('blur', blurHandler);
    canvasElement.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  keyIsDown(keyName) {
    const held = this.keysDown.has(keyName.toLowerCase());
    return held;
  }

  moveVector() {
    let moveX = 0;
    let moveY = 0;
    const leftHeld = this.keyIsDown('a') || this.keyIsDown('arrowleft');
    const rightHeld = this.keyIsDown('d') || this.keyIsDown('arrowright');
    const upHeld = this.keyIsDown('w') || this.keyIsDown('arrowup');
    const downHeld = this.keyIsDown('s') || this.keyIsDown('arrowdown');
    if (leftHeld) {
      moveX -= 1;
    }
    if (rightHeld) {
      moveX += 1;
    }
    if (upHeld) {
      moveY -= 1;
    }
    if (downHeld) {
      moveY += 1;
    }
    const diagonal = moveX !== 0 && moveY !== 0;
    const normalized = diagonal ? Math.SQRT1_2 : 1;
    const vector = { x: moveX * normalized, y: moveY * normalized };
    return vector;
  }

  firingHeld() {
    const spaceHeld = this.keyIsDown(' ');
    const zHeld = this.keyIsDown('z');
    const jHeld = this.keyIsDown('j');
    const firing = spaceHeld || zHeld || jHeld || this.mouseDown;
    return firing;
  }

  consumePause() {
    const pressed = this.pausePressed;
    this.pausePressed = false;
    return pressed;
  }

  consumeBomb() {
    const pressed = this.bombPressed;
    this.bombPressed = false;
    return pressed;
  }

  consumeMute() {
    const pressed = this.mutePressed;
    this.mutePressed = false;
    return pressed;
  }

  consumeAny() {
    const pressed = this.anyPressed;
    this.anyPressed = false;
    return pressed;
  }

  aimPoint() {
    const point = { x: this.mouseX, y: this.mouseY };
    return point;
  }
}
