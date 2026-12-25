// Keyboard, gamepad and touch input for up to two local players.
import * as THREE from "three";

const KEYS = [
  { up: ["KeyW"], down: ["KeyS"], left: ["KeyA"], right: ["KeyD"], fire: ["Space", "KeyJ"] },
  { up: ["ArrowUp"], down: ["ArrowDown"], left: ["ArrowLeft"], right: ["ArrowRight"], fire: ["Enter", "NumpadEnter", "ControlRight", "Numpad0"] },
];
const GAME_KEYS = new Set(KEYS.flatMap((k) => Object.values(k).flat()));

export class Input {
  constructor() {
    this.down = new Set();
    this.touchVec = new THREE.Vector2();
    this.touchFire = false;
    this.touchId = null;
    this.fireId = null;
    this.touchOrigin = { x: 0, y: 0 };
    this.touchEnabled = false; // only while a level is being played
    addEventListener("keydown", (e) => {
      this.down.add(e.code);
      // keep arrows/space from scrolling the page while playing
      if (this.touchEnabled && GAME_KEYS.has(e.code)) e.preventDefault();
    });
    addEventListener("keyup", (e) => this.down.delete(e.code));
    addEventListener("blur", () => this.down.clear());
  }

  attachTouch(el) {
    const opts = { passive: false };
    el.addEventListener("touchstart", (e) => {
      if (!this.touchEnabled) return;
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.clientX < innerWidth * 0.5) {
          this.touchId = t.identifier;
          this.touchOrigin = { x: t.clientX, y: t.clientY };
          this.touchVec.set(0, 0);
        } else {
          this.fireId = t.identifier;
          this.touchFire = true;
        }
      }
    }, opts);
    el.addEventListener("touchmove", (e) => {
      if (!this.touchEnabled) return;
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === this.touchId) {
          this.touchVec.set((t.clientX - this.touchOrigin.x) / 60, (t.clientY - this.touchOrigin.y) / 60);
          if (this.touchVec.length() > 1) this.touchVec.normalize();
        }
      }
    }, opts);
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.touchId) {
          this.touchId = null;
          this.touchVec.set(0, 0);
        }
        if (t.identifier === this.fireId) {
          this.fireId = null;
          this.touchFire = false;
        }
      }
    };
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
  }

  resetTouch() {
    this.touchId = null;
    this.fireId = null;
    this.touchVec.set(0, 0);
    this.touchFire = false;
  }

  keysFor(i) {
    const k = KEYS[i];
    const has = (list) => list.some((c) => this.down.has(c));
    const v = new THREE.Vector2((has(k.right) ? 1 : 0) - (has(k.left) ? 1 : 0), (has(k.down) ? 1 : 0) - (has(k.up) ? 1 : 0));
    let fire = has(k.fire);
    const pad = navigator.getGamepads ? navigator.getGamepads()[i] : null;
    if (pad) {
      const ax = pad.axes[0] ?? 0, ay = pad.axes[1] ?? 0;
      if (Math.hypot(ax, ay) > 0.3) v.add(new THREE.Vector2(ax, ay));
      const b = (n) => pad.buttons[n]?.pressed;
      v.x += (b(15) ? 1 : 0) - (b(14) ? 1 : 0); // d-pad
      v.y += (b(13) ? 1 : 0) - (b(12) ? 1 : 0);
      fire = fire || b(0) || b(7);
    }
    return [v, fire];
  }

  /** Movement vector (length <= 1) and fire flag for a player. A lone human also gets the other key set and touch. */
  read(i, lone) {
    let [v, fire] = this.keysFor(i);
    if (lone) {
      const [v2, f2] = this.keysFor(1 - i);
      v.add(v2);
      fire = fire || f2 || this.touchFire;
      if (this.touchVec.length() > 0.2) v.copy(this.touchVec);
    }
    if (v.length() > 1) v.normalize();
    return [v, fire];
  }
}
