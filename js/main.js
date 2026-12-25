// Tank Arena 3D: game manager. Builds levels procedurally from text maps,
// spawns enemies, handles items, menus, HUD, camera and local 2-player input.
import * as THREE from "three";
import { LEVELS } from "./levels.js";
import { LANGS, LANG_NAMES, t as translate } from "./i18n.js";
import { itemIcon, flagIcon, speakerIcon } from "./icons.js";
import { Sfx } from "./sfx.js";
import { VERSION, BUILD } from "./version.js";
import { Input } from "./input.js";
import { Tank, KIND_COLORS, KIND_HP, RADIUS, col } from "./tank.js";

const ITEM_TYPES = ["star", "shield", "heart", "freeze", "bomb", "amphibious", "flame", "speed", "slow"];
const ITEM_WEIGHTS = { star: 3, shield: 2, heart: 2, freeze: 2, bomb: 1, amphibious: 3, flame: 2, speed: 2, slow: 2 };
const ITEM_COLORS = {
  star: [1.0, 0.85, 0.2],
  shield: [0.3, 0.8, 1.0],
  heart: [1.0, 0.3, 0.4],
  freeze: [0.7, 0.95, 1.0],
  bomb: [1.0, 0.45, 0.1],
  amphibious: [0.3, 0.7, 1.0],
  flame: [1.0, 0.4, 0.1],
  speed: [1.0, 0.6, 0.1],
  slow: [0.75, 0.55, 1.0],
};
const ENEMY_KINDS = { b: "basic", f: "fast", h: "heavy", a: "artillery", s: "stealth", o: "hover", m: "miner", t: "thief", r: "flamer", w: "twin" };
const KIND_ORDER = ["basic", "fast", "heavy", "artillery", "stealth", "hover", "miner", "twin", "flamer", "thief"];
const CARRIER_SLOTS = [2, 6, 10, 14, 18];
const MAX_ON_FIELD = 4;
const MAX_HP = 5;
const SETTINGS_KEY = "tankarena3d.settings";
const STEP = 1 / 60;
const MAP_CS = 8; // minimap cell size in px

const rand = (a, b) => a + Math.random() * (b - a);
const fmod = (a, b) => ((a % b) + b) % b;
const css = (c, a = 1) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;
const lighten = (c, k) => c.map((v) => v + (1 - v) * k);
const versionText = () => "v" + VERSION + (BUILD.startsWith("__") ? " (dev)" : ` (${BUILD})`);
const backOut = (k) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2;

class Game {
  constructor(testMode) {
    this.testMode = testMode;
    this.time = 0;
    this.W = 0;
    this.H = 0;
    this.grid = [];
    this.blocks = new Map();
    this.enemySpawns = [];
    this.playerSpawn = [10, 15];
    this.players = [];
    this.enemies = [];
    this.bullets = [];
    this.shells = [];
    this.items = [];
    this.mines = [];
    this.fx = [];
    this.spawnList = "";
    this.spawnIndex = 0;
    this.spawnTimer = 1;
    this.spawnRr = 0;
    this.kills = 0;
    this.total = 20;
    this.score = 0;
    this.levelIdx = 0;
    this.startLevel = 0;
    this.numPlayers = 1;
    this.demo = false; // no human players: the computer drives every tank, any key exits
    this.pMode = ["human", "off"]; // per player: "human", "cpu" or "off" (P2 only)
    this.carryHp = [3, 3];
    this.carryWeapon = 0;
    this.state = "title";
    this.stateT = 0;
    this.lang = "th";
    this.soundOn = true;
    this.shake = 0;
    this.msgT = 0;
    this.resetTimers();
    this.loadSettings();
    this.sfx = new Sfx();
    this.sfx.setMuted(!this.soundOn);
    this.input = new Input();
    this.setupRenderer();
    this.makeMaterials();
    this.setupUi();
    this.loadLevel(0);
    this.showTitle();
  }

  resetTimers() {
    // timed effects (players' items)
    this.freezeT = 0;
    this.flameT = 0;
    this.amphibiousT = 0;
    this.speedT = 0;
    this.slowT = 0;
    // timed effects (items stolen by thieves)
    this.enemyShieldT = 0;
    this.enemyFastT = 0;
    this.enemyAmphT = 0;
    this.playerSlowT = 0;
    this.playerFreezeT = 0;
    this.enemyFlameT = 0;
  }

  tr(key, ...args) {
    return translate(key, this.lang, ...args);
  }

  loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
      if (LANGS.includes(s.lang)) this.lang = s.lang;
      if (typeof s.sound === "boolean") this.soundOn = s.sound;
      if (["human", "cpu"].includes(s.p1)) this.pMode[0] = s.p1;
      if (["human", "cpu", "off"].includes(s.p2)) this.pMode[1] = s.p2;
    } catch {
      /* private mode or blocked storage: keep defaults */
    }
  }

  saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ lang: this.lang, sound: this.soundOn, p1: this.pMode[0], p2: this.pMode[1] }));
    } catch {
      /* ignore */
    }
  }

  // ------------------------------------------------------------ setup

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: this.testMode });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    document.getElementById("stage").appendChild(this.renderer.domElement);
    this.scene = new THREE.Scene();
    this.scene.background = col(0.16, 0.2, 0.24);
    this.scene.add(new THREE.HemisphereLight(col(0.85, 0.9, 1.0), col(0.35, 0.33, 0.3), 1.6));
    this.sun = new THREE.DirectionalLight(0xffffff, 2.4);
    // same direction as the old Godot sun (pitch -55°, yaw -30°)
    this.sunDir = new THREE.Vector3(-0.287, 0.819, 0.497).normalize();
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -16;
    sc.right = 16;
    sc.top = 16;
    sc.bottom = -16;
    sc.near = 1;
    sc.far = 60;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 200);
    this.camFocus = new THREE.Vector3();
    this.camera.position.set(10, 17, 20);
    addEventListener("resize", () => this.resize());
    this.resize();
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (!this.overlay) return;
    const dpr = Math.min(devicePixelRatio, 2);
    this.overlay.width = w * dpr;
    this.overlay.height = h * dpr;
    this.overlay.style.width = w + "px";
    this.overlay.style.height = h + "px";
    this.octx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  makeTex(w, h, fn, nearest = true) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const [r, g, b] = fn(x, y);
        const i = (y * w + x) * 4;
        img.data.set([r * 255, g * 255, b * 255, 255], i);
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    if (nearest) {
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestMipmapLinearFilter;
    }
    return tex;
  }

  stdMat(c, opts = {}) {
    return new THREE.MeshStandardMaterial({ color: col(...c), roughness: 0.7, ...opts });
  }

  basicMat(c, opacity) {
    return new THREE.MeshBasicMaterial({ color: col(...c), transparent: true, opacity, depthWrite: false });
  }

  makeMaterials() {
    const brickTex = this.makeTex(16, 16, (x, y) => {
      const row = Math.floor(y / 4);
      const off = row % 2 === 1 ? 4 : 0;
      if (y % 4 === 3 || (x + off) % 8 === 7) return [0.82, 0.76, 0.66];
      const v = 0.9 + 0.1 * Math.sin(x * 7 + y * 13 + row * 5);
      return [0.78 * v, 0.33 * v, 0.2 * v];
    });
    const steelTex = this.makeTex(16, 16, (x, y) => {
      if (x === 0 || y === 0) return [0.95, 0.96, 1.0];
      if (x === 15 || y === 15) return [0.42, 0.44, 0.5];
      if ((x === 3 || x === 12) && (y === 3 || y === 12)) return [0.5, 0.52, 0.58];
      if (x > 4 && x < 11 && y > 4 && y < 11) return [0.86, 0.88, 0.93];
      return [0.72, 0.74, 0.8];
    });
    this.waterTex = this.makeTex(16, 16, (x, y) => {
      const v = 0.5 + 0.5 * Math.sin(x * 0.8 + Math.sin(y * 0.6) * 2);
      return [0.15, 0.4 + v * 0.12, 0.8 + v * 0.15];
    });
    const iceTex = this.makeTex(16, 16, (x, y) => ((x + y) % 9 === 0 || (x - y + 32) % 13 === 0 ? [0.95, 1, 1] : [0.72, 0.9, 0.98]));
    const grassTex = this.makeTex(8, 8, (x, y) => {
      const v = 0.92 + 0.08 * Math.sin(x * 2.3 + y * 1.7);
      return [0.48 * v, 0.6 * v, 0.34 * v];
    });
    const W = [1, 1, 1];
    this.mats = {
      brick: this.stdMat(W, { map: brickTex }),
      brickDmg: this.stdMat([0.65, 0.6, 0.6], { map: brickTex }),
      steel: this.stdMat(W, { map: steelTex, metalness: 0.4, roughness: 0.35 }),
      water: this.stdMat(W, { map: this.waterTex, roughness: 0.1 }),
      ice: this.stdMat([0.82, 0.9, 1], { map: iceTex, roughness: 0.35 }),
      plateau: this.stdMat([0.75, 0.68, 0.5], { map: grassTex }),
      ramp: this.stdMat([0.66, 0.58, 0.42], { side: THREE.DoubleSide }),
      bush: this.stdMat([0.2, 0.55, 0.22]),
      bush2: this.stdMat([0.28, 0.66, 0.26]),
      border: this.stdMat([0.4, 0.42, 0.46], { map: steelTex }),
      outer: this.stdMat([0.2, 0.26, 0.2]),
      pad: this.basicMat([0.85, 0.25, 0.25], 0.5),
      bulletP: this.stdMat([1, 0.95, 0.5], { emissive: col(1, 0.85, 0.3) }),
      bulletE: this.stdMat([1, 0.4, 0.3], { emissive: col(1, 0.3, 0.2) }),
      shell: this.stdMat([0.15, 0.15, 0.15]),
      marker: this.basicMat([1, 0.2, 0.15], 0.45),
      debris: this.stdMat([0.75, 0.35, 0.22]),
      mine: this.stdMat([0.25, 0.25, 0.25]),
      mineLight: this.stdMat([1, 0.15, 0.1], { emissive: col(1, 0.1, 0.05) }),
    };
    this.geo = {
      bulletS: new THREE.SphereGeometry(0.09, 8, 4),
      bulletL: new THREE.SphereGeometry(0.13, 8, 4),
      shell: new THREE.SphereGeometry(0.16, 10, 6),
      marker: new THREE.CylinderGeometry(1, 1, 0.02, 24),
      pad: new THREE.CylinderGeometry(0.45, 0.45, 0.02, 20),
      ring: new THREE.CylinderGeometry(0.42, 0.42, 0.02, 20),
      mine: new THREE.CylinderGeometry(0.2, 0.26, 0.08, 14),
      mineLight: new THREE.SphereGeometry(0.07, 8, 4),
      fx: new THREE.SphereGeometry(0.5, 10, 6),
      debris: new THREE.BoxGeometry(0.2, 0.2, 0.2),
      bush: new THREE.SphereGeometry(1, 10, 6),
      ramp: this.rampGeometry(),
    };
    this.boxCache = new Map();
    this.itemCanvas = {};
    this.itemTex = {};
    for (const t of ITEM_TYPES) {
      this.itemCanvas[t] = itemIcon(t, ITEM_COLORS[t]);
      const tex = new THREE.CanvasTexture(this.itemCanvas[t]);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.itemTex[t] = tex;
    }
  }

  /** Box whose UVs are in world units, so textures tile like the old triplanar materials. */
  box(w, h, d) {
    const k = `${w},${h},${d}`;
    if (!this.boxCache.has(k)) {
      const g = new THREE.BoxGeometry(w, h, d);
      const uv = g.attributes.uv;
      const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) {
        for (let i = 0; i < 4; i++) {
          const j = f * 4 + i;
          uv.setXY(j, uv.getX(j) * dims[f][0], uv.getY(j) * dims[f][1]);
        }
      }
      this.boxCache.set(k, g);
    }
    return this.boxCache.get(k);
  }

  /** Wedge 1 x 0.6 x 1, rising toward +x, centred on its bounding box. */
  rampGeometry() {
    const A = [-0.5, -0.3, -0.5], B = [-0.5, -0.3, 0.5], C = [0.5, 0.3, 0.5], D = [0.5, 0.3, -0.5];
    const E = [0.5, -0.3, -0.5], F = [0.5, -0.3, 0.5];
    const tris = [A, B, C, A, C, D, E, D, C, E, C, F, B, F, C, A, D, E];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(tris.flat(), 3));
    g.computeVertexNormals();
    return g;
  }

  addMesh(geo, mat, x, y, z, parent = this.levelRoot) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = !mat.transparent;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // ------------------------------------------------------------ UI

  setupUi() {
    this.menuRoot = document.getElementById("menu");
    this.menuBox = document.getElementById("menu-box");
    this.hud = document.getElementById("hud");
    this.msg = document.getElementById("msg");
    this.overlay = document.getElementById("overlay");
    this.octx = this.overlay.getContext("2d");
    this.resize();
    this.input.attachTouch(this.renderer.domElement);
    const unlock = () => this.sfx.unlock();
    addEventListener("pointerdown", unlock);
    addEventListener("keydown", unlock);
    addEventListener("touchstart", unlock);
    addEventListener("keydown", (e) => this.onKey(e));
    addEventListener("pointerdown", () => this.maybeQuitDemo());
  }

  onKey(e) {
    if (e.repeat) return;
    if (e.code === "KeyM") {
      this.toggleSound();
      if (this.state === "title") this.showTitle(this.focusedIndex());
      else if (this.state === "playing") this.showMsg(this.tr(this.soundOn ? "sound_on" : "sound_off"), 0.8);
      return;
    }
    if (this.maybeQuitDemo()) {
      e.preventDefault();
      return;
    }
    // menu navigation with arrows / WASD (Enter and Space press the focused button)
    if (this.menuRoot.hidden) return;
    const btns = [...this.menuBox.querySelectorAll("button")];
    if (!btns.length) return;
    const step = { ArrowDown: 1, KeyS: 1, ArrowRight: 1, KeyD: 1, ArrowUp: -1, KeyW: -1, ArrowLeft: -1, KeyA: -1 }[e.code];
    if (step) {
      e.preventDefault();
      const i = btns.indexOf(document.activeElement);
      btns[(i + step + btns.length) % btns.length].focus();
    }
  }

  /** In demo mode any key (except M), click, touch or pad button goes back to the title. */
  maybeQuitDemo() {
    if (!this.demo || this.state === "title") return false;
    this.endDemo();
    return true;
  }

  focusedIndex() {
    return Math.max(0, [...this.menuBox.querySelectorAll("button")].indexOf(document.activeElement));
  }

  clearMenu() {
    this.menuBox.replaceChildren();
  }

  hideMenu() {
    this.clearMenu();
    this.menuRoot.hidden = true;
  }

  showMenu() {
    this.clearMenu();
    this.menuRoot.hidden = false;
    this.menuRoot.scrollTop = 0;
  }

  menuText(text, size, color = "#fff", parent = this.menuBox) {
    const d = document.createElement("div");
    d.className = "mtext";
    d.textContent = text;
    d.style.fontSize = size + "px";
    d.style.color = color;
    parent.appendChild(d);
    return d;
  }

  menuButton(text, cb) {
    const b = document.createElement("button");
    b.className = "mbtn";
    b.textContent = text;
    b.addEventListener("click", () => {
      this.sfx.unlock();
      this.sfx.play("click", -4);
      cb();
    });
    this.menuBox.appendChild(b);
    return b;
  }

  focusButton(idx) {
    const btns = [...this.menuBox.querySelectorAll("button")];
    if (btns.length) btns[Math.min(idx, btns.length - 1)].focus({ preventScroll: true });
  }

  humanCount() {
    let n = 0;
    for (let i = 0; i < this.numPlayers; i++) if (this.pMode[i] === "human") n++;
    return n;
  }

  showTitle(focusIdx = 0) {
    this.state = "title";
    this.input.touchEnabled = false;
    this.showMenu();
    this.menuText("TANK ARENA 3D", 44, css([0.5, 1, 0.75])).classList.add("title");
    this.menuText(this.tr("title_tag"), 20);
    this.menuButton(this.tr("btn_play"), () => this.startGame());
    this.menuButton(this.tr("p_slot", 1, this.tr("mode_" + this.pMode[0])), () => {
      this.pMode[0] = this.pMode[0] === "human" ? "cpu" : "human";
      this.saveSettings();
      this.showTitle(1);
    });
    this.menuButton(this.tr("p_slot", 2, this.tr("mode_" + this.pMode[1])), () => {
      this.pMode[1] = { off: "human", human: "cpu", cpu: "off" }[this.pMode[1]];
      this.saveSettings();
      this.showTitle(2);
    });
    this.menuButton(this.tr("btn_level", this.startLevel + 1), () => {
      this.startLevel = (this.startLevel + 1) % LEVELS.length;
      this.showTitle(3);
    });
    // language picker: one flag button per language, then sound on/off
    const row = document.createElement("div");
    row.className = "flags";
    LANGS.forEach((code, i) => {
      const fb = document.createElement("button");
      fb.className = "flag" + (code === this.lang ? " on" : "");
      fb.title = LANG_NAMES[code];
      fb.setAttribute("aria-label", LANG_NAMES[code]);
      fb.appendChild(flagIcon(code));
      fb.addEventListener("click", () => {
        this.sfx.unlock();
        this.sfx.play("click", -4);
        this.lang = code;
        document.documentElement.lang = code;
        this.saveSettings();
        this.showTitle(4 + i);
      });
      row.appendChild(fb);
    });
    const snd = document.createElement("button");
    snd.className = "flag speaker";
    snd.setAttribute("aria-label", this.tr(this.soundOn ? "sound_on" : "sound_off"));
    snd.appendChild(speakerIcon(this.soundOn));
    snd.addEventListener("click", () => {
      this.sfx.unlock();
      this.toggleSound();
      this.showTitle(8);
    });
    row.appendChild(snd);
    this.menuBox.appendChild(row);
    this.menuText(this.tr("controls_1p") + "\n" + this.tr("controls_2p") + "\n" + this.tr("controls_mute"), 15, css([0.8, 0.85, 0.9]));
    this.menuText(versionText(), 13, css([0.55, 0.62, 0.68])).classList.add("version");
    this.focusButton(focusIdx);
  }

  /** n/watch are shortcuts used by tests; the menu uses the P1/P2 settings. */
  startGame(n = 0, watch = false) {
    if (n === 1) this.pMode = ["human", "off"];
    else if (n === 2) this.pMode = watch ? ["cpu", "cpu"] : ["human", "human"];
    this.numPlayers = this.pMode[1] === "off" ? 1 : 2;
    this.demo = this.humanCount() === 0;
    this.score = 0;
    this.carryHp = [3, 3];
    this.carryWeapon = 0;
    this.showBriefing(this.startLevel);
  }

  showBriefing(idx) {
    this.loadLevel(idx);
    this.state = "brief";
    this.input.touchEnabled = false;
    this.showMenu();
    this.menuText(this.tr("brief_title", idx + 1, this.tr("lv_" + idx)), 34, css([0.5, 1, 0.75]));
    this.menuText(this.tr("brief_enemies"), 20, css([1, 0.85, 0.4]));
    const counts = {};
    const maxHp = {};
    for (let i = 0; i < this.spawnList.length; i++) {
      const k = ENEMY_KINDS[this.spawnList[i]] ?? "basic";
      counts[k] = (counts[k] ?? 0) + 1;
      maxHp[k] = Math.max(maxHp[k] ?? 0, KIND_HP[k] + this.hpBonus(i));
    }
    const grid = document.createElement("div");
    grid.className = "brief-grid";
    for (const k of KIND_ORDER) {
      if (!counts[k]) continue;
      const cell = document.createElement("div");
      cell.className = "brief-cell";
      const sw = document.createElement("span");
      sw.className = "swatch";
      sw.style.background = css(KIND_COLORS[k]);
      cell.appendChild(sw);
      const base = KIND_HP[k];
      const hpTxt = base === maxHp[k] ? String(base) : `${base}-${maxHp[k]}`;
      const l = document.createElement("div");
      l.innerHTML = "";
      const head = document.createElement("b");
      head.textContent = `${this.tr("name_" + k)}  ${this.tr("brief_count", counts[k])}  ${this.tr("brief_hp", hpTxt)}`;
      l.appendChild(head);
      l.appendChild(document.createElement("br"));
      l.appendChild(document.createTextNode(this.tr("desc_" + k)));
      cell.appendChild(l);
      grid.appendChild(cell);
    }
    this.menuBox.appendChild(grid);
    let notes = this.tr("brief_carrier") + "\n" + this.tr("brief_tough");
    if (this.numPlayers === 2) notes += "\n" + this.tr("brief_shared");
    this.menuText(notes, 15, css([1, 0.75, 0.75]));
    if (this.demo) {
      this.menuText(this.tr("demo_exit"), 16, css([0.6, 0.9, 1]));
      this.stateT = 4;
    } else {
      this.menuButton(this.tr("btn_start"), () => this.beginLevel());
    }
    this.focusButton(0);
  }

  toggleSound() {
    this.soundOn = !this.soundOn;
    this.sfx.setMuted(!this.soundOn);
    this.saveSettings();
    this.sfx.play("click");
  }

  beginLevel() {
    this.sfx.play("level_start");
    this.hideMenu();
    this.spawnPlayers();
    this.state = "playing";
    this.input.touchEnabled = true;
    this.showMsg(this.tr("brief_title", this.levelIdx + 1, this.tr("lv_" + this.levelIdx)), 2);
    this.renderer.domElement.focus();
  }

  showGameOver() {
    this.sfx.play("game_over");
    this.state = "gameover";
    this.input.touchEnabled = false;
    this.showMenu();
    this.menuText(this.tr("gameover"), 44, css([1, 0.4, 0.4]));
    this.menuText(this.tr("score", this.score), 22);
    if (this.demo) {
      this.stateT = 5;
      this.menuButton(this.tr("btn_menu"), () => this.endDemo());
      this.focusButton(0);
      return;
    }
    this.menuButton(this.tr("btn_retry"), () => {
      this.carryHp = [3, 3];
      this.carryWeapon = 0;
      this.showBriefing(this.levelIdx);
    });
    this.menuButton(this.tr("btn_menu"), () => {
      this.loadLevel(0);
      this.showTitle();
    });
    this.focusButton(0);
  }

  endDemo() {
    this.demo = false;
    this.loadLevel(0);
    this.showTitle();
  }

  showVictory() {
    this.sfx.play("victory");
    this.state = "victory";
    this.input.touchEnabled = false;
    this.showMenu();
    this.menuText(this.tr("victory"), 44, css([1, 0.85, 0.3]));
    this.menuText(this.tr("victory_body", this.score), 22);
    this.stateT = 5;
    this.menuButton(this.tr("btn_menu"), () => {
      this.loadLevel(0);
      this.showTitle();
    });
    this.focusButton(0);
  }

  showMsg(text, dur = 1.6) {
    this.msg.textContent = text;
    this.msgT = dur;
  }

  // ------------------------------------------------------------ grid helpers

  cell(x, y) {
    return this.grid[y]?.[x] ?? "#";
  }

  cellAt(x, z) {
    return this.cell(Math.floor(x), Math.floor(z));
  }

  setCell(x, y, ch) {
    this.grid[y][x] = ch;
  }

  /** Height of the ground at a point: plateaus are 0.6 high, ramps slope between. */
  groundHeight(x, z) {
    const cx = Math.floor(x), cz = Math.floor(z);
    switch (this.cell(cx, cz)) {
      case "H": return 0.6;
      case ">": return 0.6 * (x - cx);
      case "<": return 0.6 * (1 - (x - cx));
      case "^": return 0.6 * (1 - (z - cz));
      case "v": return 0.6 * (z - cz);
    }
    return 0;
  }

  alivePlayers() {
    return this.players.filter((p) => !p.dead);
  }

  isHidden(p) {
    return this.cellAt(p.pos.x, p.pos.z) === "G";
  }

  nearestVisiblePlayer(pos) {
    let best = null;
    let bd = Infinity;
    for (const p of this.alivePlayers()) {
      if (this.isHidden(p)) continue;
      const d = p.pos.distanceTo(pos);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    return best;
  }

  nearestPlayerDist(pos) {
    let bd = Infinity;
    for (const p of this.alivePlayers()) bd = Math.min(bd, p.pos.distanceTo(pos));
    return bd;
  }

  nearestItem(pos) {
    let best = null;
    let bd = Infinity;
    for (const it of this.items) {
      const d = it.node.position.distanceTo(pos);
      if (d < bd) {
        bd = d;
        best = it.node;
      }
    }
    return best;
  }

  /** Is this land cut off by water (an island), so a tank there could never drive out? */
  isStranded(x, z) {
    const sx = Math.floor(x), sz = Math.floor(z);
    const goals = new Set([this.playerSpawn, ...this.enemySpawns].map(([gx, gz]) => gz * 64 + gx));
    const seen = new Set([sz * 64 + sx]);
    const queue = [[sx, sz]];
    while (queue.length) {
      const [cx, cz] = queue.pop();
      if (goals.has(cz * 64 + cx)) return false;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, nz = cz + dz, k = nz * 64 + nx;
        if (seen.has(k) || "W#S".includes(this.cell(nx, nz))) continue;
        seen.add(k);
        queue.push([nx, nz]);
      }
    }
    return true;
  }

  canPassWater(t) {
    if (t.isPlayer) return this.amphibiousT > 0;
    return t.kind === "hover" || this.enemyAmphT > 0;
  }

  enemySpeedMult() {
    let m = 1;
    if (this.slowT > 0) m *= 0.45;
    if (this.enemyFastT > 0) m *= 1.5;
    return m;
  }

  playerSpeedMult() {
    let m = 1;
    if (this.speedT > 0) m *= 1.6;
    if (this.playerSlowT > 0) m *= 0.6;
    return m;
  }

  hpBonus(i) {
    // later tanks in a wave are tougher; the last levels add a bit more
    return Math.floor(i / 7) + Math.floor(this.levelIdx / 4);
  }

  // ------------------------------------------------------------ level building

  loadLevel(idx) {
    if (this.levelRoot) this.scene.remove(this.levelRoot);
    this.levelRoot = new THREE.Group();
    this.scene.add(this.levelRoot);
    this.blocks.clear();
    this.enemies = [];
    this.items = [];
    this.mines = [];
    this.bullets = [];
    this.shells = [];
    this.fx = [];
    this.enemySpawns = [];
    this.players = [];
    this.levelIdx = idx;
    const L = LEVELS[idx];
    this.H = L.map.length;
    this.W = 21;
    this.grid = L.map.map((row) => Array.from({ length: this.W }, (_, x) => row[x] ?? "."));
    for (let z = 0; z < this.H; z++) for (let x = 0; x < this.W; x++) this.buildCell(x, z, this.grid[z][x]);
    this.buildFloor();
    this.spawnList = L.enemies;
    this.total = this.spawnList.length;
    this.spawnIndex = 0;
    this.spawnRr = 0;
    this.kills = 0;
    this.spawnTimer = 1.5;
    this.resetTimers();
    this.camFocus.set(this.playerSpawn[0] + 0.5, 0, this.playerSpawn[1] + 0.5);
  }

  buildFloor() {
    const { W, H } = this;
    const tex = this.makeTex(W, H, (x, y) => {
      const v = (x + y) % 2 === 0 ? 0 : 0.035;
      return [0.46 - v, 0.5 - v, 0.36 - v];
    });
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.flipY = false;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, H), this.stdMat([1, 1, 1], { map: tex }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(W / 2, 0, H / 2);
    floor.receiveShadow = true;
    this.levelRoot.add(floor);
    // outer frame (blocks tanks and bullets; handled by cell() returning "#")
    const frames = [
      [[W + 2, 1, 1], [W / 2, 0.5, -0.5]],
      [[W + 2, 1, 1], [W / 2, 0.5, H + 0.5]],
      [[1, 1, H], [-0.5, 0.5, H / 2]],
      [[1, 1, H], [W + 0.5, 0.5, H / 2]],
    ];
    for (const [s, p] of frames) this.addMesh(this.box(...s), this.mats.border, ...p);
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(W + 40, H + 40), this.mats.outer);
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(W / 2, -0.02, H / 2);
    outer.receiveShadow = true;
    this.levelRoot.add(outer);
  }

  buildCell(x, z, ch) {
    const px = x + 0.5, pz = z + 0.5;
    switch (ch) {
      case "B":
      case "S":
        this.makeBlock(x, z, ch);
        break;
      case "W":
        this.addMesh(this.box(1, 0.06, 1), this.mats.water, px, 0, pz).castShadow = false;
        break;
      case "G":
        for (let i = 0; i < 3; i++) {
          const r = rand(0.32, 0.42);
          const m = this.addMesh(this.geo.bush, i % 2 === 0 ? this.mats.bush : this.mats.bush2, px + rand(-0.22, 0.22), r * 0.7 + i * 0.1, pz + rand(-0.22, 0.22));
          m.scale.set(r, r * 0.85, r);
        }
        break;
      case "I":
        this.addMesh(this.box(1, 0.02, 1), this.mats.ice, px, 0.01, pz).castShadow = false;
        break;
      case "H":
        this.addMesh(this.box(1, 0.6, 1), this.mats.plateau, px, 0.3, pz);
        break;
      case ">":
      case "<":
      case "^":
      case "v": {
        const m = this.addMesh(this.geo.ramp, this.mats.ramp, px, 0.3, pz);
        m.rotation.y = { ">": 0, "<": Math.PI, "^": Math.PI / 2, v: -Math.PI / 2 }[ch];
        break;
      }
      case "P":
        this.playerSpawn = [x, z];
        this.setCell(x, z, ".");
        break;
      case "E":
        this.enemySpawns.push([x, z]);
        this.setCell(x, z, ".");
        this.addMesh(this.geo.pad, this.mats.pad, px, 0.02, pz);
        break;
    }
  }

  makeBlock(x, z, type) {
    const h = type === "B" ? 0.8 : 0.9;
    const mesh = this.addMesh(this.box(0.98, h, 0.98), type === "B" ? this.mats.brick : this.mats.steel, x + 0.5, h / 2, z + 0.5);
    this.blocks.set(`${x},${z}`, { mesh, hp: 2 });
    this.setCell(x, z, type);
  }

  removeBlock(x, z) {
    const k = `${x},${z}`;
    const b = this.blocks.get(k);
    if (b) {
      this.debrisFx(b.mesh.position.x, 0.4, b.mesh.position.z, this.cell(x, z) === "B" ? this.mats.debris : this.mats.steel);
      b.mesh.removeFromParent();
      this.blocks.delete(k);
    }
    this.setCell(x, z, ".");
  }

  // ------------------------------------------------------------ tank physics

  /** Does cell (x, y) stop tank t at the nearest point (px, pz)? */
  cellBlocks(t, x, y, px, pz) {
    const ch = this.cell(x, y);
    if (ch === "#" || ch === "B" || ch === "S") return true;
    if (ch === "W") return !t.waterPass;
    // cliffs and the high sides of ramps: too steep to climb
    return this.groundHeight(px, pz) > t.pos.y + 0.3;
  }

  moveTank(t, dt) {
    const p = t.pos;
    p.x += t.vel.x * dt;
    this.resolveTank(t);
    p.z += t.vel.z * dt;
    this.resolveTank(t);
    t.applyGravity(dt, this.groundHeight(p.x, p.z));
  }

  resolveTank(t) {
    const p = t.pos;
    const cx = Math.floor(p.x), cz = Math.floor(p.z);
    for (let y = cz - 1; y <= cz + 1; y++) {
      for (let x = cx - 1; x <= cx + 1; x++) {
        const nx = Math.min(Math.max(p.x, x), x + 1);
        const nz = Math.min(Math.max(p.z, y), y + 1);
        let dx = p.x - nx, dz = p.z - nz;
        const d = Math.hypot(dx, dz);
        if (d >= RADIUS) continue;
        // sample the height slightly inside the cell
        const sx = Math.min(Math.max(nx, x + 0.02), x + 0.98), sz = Math.min(Math.max(nz, y + 0.02), y + 0.98);
        if (!this.cellBlocks(t, x, y, sx, sz)) continue;
        if (d < 1e-6) {
          // centre inside the cell: push out along the shortest axis
          const ex = [x - p.x, x + 1 - p.x], ez = [y - p.z, y + 1 - p.z];
          const bx = Math.abs(ex[0]) < Math.abs(ex[1]) ? ex[0] : ex[1];
          const bz = Math.abs(ez[0]) < Math.abs(ez[1]) ? ez[0] : ez[1];
          if (Math.abs(bx) < Math.abs(bz)) p.x += bx - Math.sign(bx) * RADIUS;
          else p.z += bz - Math.sign(bz) * RADIUS;
          continue;
        }
        dx /= d;
        dz /= d;
        p.x += dx * (RADIUS - d);
        p.z += dz * (RADIUS - d);
      }
    }
    for (const o of this.players.concat(this.enemies)) {
      if (o === t || o.dead || Math.abs(o.pos.y - p.y) > 0.6) continue;
      const dx = p.x - o.pos.x, dz = p.z - o.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < RADIUS * 2 && d > 1e-6) {
        p.x += (dx / d) * (RADIUS * 2 - d);
        p.z += (dz / d) * (RADIUS * 2 - d);
      }
    }
  }

  // ------------------------------------------------------------ spawning

  freeCellNear([cx, cy]) {
    for (let r = 1; r < 4; r++) {
      for (const [dx, dy] of [[r, 0], [-r, 0], [0, -r], [r, -1], [-r, -1]]) {
        const n = [cx + dx, cy + dy];
        if (this.cell(...n) === "." && !this.enemySpawns.some((s) => s[0] === n[0] && s[1] === n[1])) return n;
      }
    }
    return [cx, cy];
  }

  spawnPlayers() {
    this.players = [];
    const [sx, sy] = this.playerSpawn;
    let spots = [this.playerSpawn];
    if (this.numPlayers === 2) {
      const left = [sx - 2, sy], right = [sx + 2, sy];
      spots = [this.cell(...left) === "." ? left : this.playerSpawn, this.cell(...right) === "." ? right : this.freeCellNear(this.playerSpawn)];
    }
    for (let i = 0; i < this.numPlayers; i++) {
      const p = new Tank(this, true, "player", i);
      p.isBot = this.pMode[i] === "cpu";
      p.pos.set(spots[i][0] + 0.5, 0, spots[i][1] + 0.5);
      p.hp = this.carryHp[i];
      p.maxHp = MAX_HP;
      p.weapon = this.carryWeapon;
      p.shield = 3;
      this.levelRoot.add(p.obj);
      this.players.push(p);
    }
  }

  updateSpawning(dt) {
    if (this.spawnIndex >= this.spawnList.length || !this.enemySpawns.length) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0 || this.enemies.length >= MAX_ON_FIELD) return;
    const sp = this.enemySpawns[this.spawnRr % this.enemySpawns.length];
    this.spawnRr++;
    const pos = new THREE.Vector3(sp[0] + 0.5, 0, sp[1] + 0.5);
    for (const t of this.enemies.concat(this.alivePlayers())) {
      if (t.pos.distanceTo(pos) < 1.1) {
        this.spawnTimer = 0.3;
        return;
      }
    }
    const e = new Tank(this, false, ENEMY_KINDS[this.spawnList[this.spawnIndex]] ?? "basic");
    e.setBonusHp(this.hpBonus(this.spawnIndex));
    e.carrier = CARRIER_SLOTS.includes(this.spawnIndex);
    e.pos.copy(pos);
    e.aiDir.set(0, 0, 1);
    e.facing.copy(e.aiDir);
    e.visual.rotation.y = Math.PI;
    e.aiTimer = rand(0.8, 2);
    e.obj.scale.setScalar(0.1);
    this.tween(0.4, (k) => e.obj.scale.setScalar(0.1 + 0.9 * backOut(k)));
    this.levelRoot.add(e.obj);
    this.enemies.push(e);
    this.spawnIndex++;
    this.spawnTimer = 2.2;
    this.explodeFx(pos.x, 0.3, pos.z, 1.2, [1, 1, 1], 0.6);
    this.sfx.play("spawn", -10);
  }

  spawnBullet(shooter, dir, spd, power) {
    const mesh = new THREE.Mesh(power < 2 ? this.geo.bulletS : this.geo.bulletL, shooter.isPlayer ? this.mats.bulletP : this.mats.bulletE);
    mesh.position.set(shooter.pos.x, shooter.pos.y + 0.42, shooter.pos.z);
    this.levelRoot.add(mesh);
    const b = {
      mesh,
      pos: mesh.position,
      dir: new THREE.Vector3(dir.x, 0, dir.z).normalize(),
      speed: spd,
      power,
      fromPlayer: shooter.isPlayer,
      shooter,
      life: 2.5,
      dead: false,
    };
    this.bullets.push(b);
    return b;
  }

  killBullet(b) {
    b.dead = true;
    b.mesh.removeFromParent();
  }

  /** Moves a bullet along its swept segment so it never tunnels through anything. */
  updateBullet(b, dt) {
    b.life -= dt;
    if (b.life <= 0) return this.killBullet(b);
    const from = b.pos.clone();
    const to = from.clone().addScaledVector(b.dir, b.speed * dt);
    // follow the terrain height (plateaus, ramps): bullets fired from high ground arc down
    const gh = this.groundHeight(to.x, to.z) + 0.4;
    const maxDy = b.speed * dt * 1.2;
    to.y = from.y + Math.max(-maxDy, Math.min(maxDy, gh - from.y));
    // bullets from opposite sides that meet cancel each other out
    const sx = to.x - from.x, sz = to.z - from.z;
    const sl = Math.max(sx * sx + sz * sz, 1e-4);
    for (const o of this.bullets) {
      if (o === b || o.dead || o.fromPlayer === b.fromPlayer || Math.abs(o.pos.y - from.y) > 0.6) continue;
      const rx = o.pos.x - from.x, rz = o.pos.z - from.z;
      const k = Math.min(1, Math.max(0, (rx * sx + rz * sz) / sl));
      if (Math.hypot(rx - sx * k, rz - sz * k) < 0.4) return this.bulletsClash(b, o);
    }
    const len = from.distanceTo(to);
    const steps = Math.max(1, Math.ceil(len / 0.05));
    const p = new THREE.Vector3();
    for (let i = 1; i <= steps; i++) {
      p.lerpVectors(from, to, i / steps);
      for (const t of this.players.concat(this.enemies)) {
        if (t.dead || t === b.shooter) continue;
        const dy = p.y - (t.pos.y + 0.42);
        if ((p.x - t.pos.x) ** 2 + dy * dy + (p.z - t.pos.z) ** 2 < RADIUS * RADIUS) {
          this.killBullet(b);
          return this.bulletHit(b, { tank: t }, p);
        }
      }
      const cx = Math.floor(p.x), cz = Math.floor(p.z);
      const ch = this.cell(cx, cz);
      const top = { "#": 1.0, B: 0.8, S: 0.9, H: 0.6 }[ch];
      if (top !== undefined && p.y < top) {
        this.killBullet(b);
        return this.bulletHit(b, ch === "B" || ch === "S" ? { block: [cx, cz] } : {}, p);
      }
    }
    b.pos.copy(to);
  }

  spawnShell(shooter, target) {
    target.x = Math.min(Math.max(target.x, 0.3), this.W - 0.3);
    target.z = Math.min(Math.max(target.z, 0.3), this.H - 0.3);
    target.y = this.groundHeight(target.x, target.z);
    const start = shooter.pos.clone().add(new THREE.Vector3(0, 0.7, 0));
    const mesh = this.addMesh(this.geo.shell, this.mats.shell, start.x, start.y, start.z);
    const marker = this.addMesh(this.geo.marker, this.mats.marker, target.x, target.y + 0.05, target.z);
    this.shells.push({ mesh, marker, start, target, t: 0, dur: 1.4, dead: false });
    this.sfx.play("whistle", -6);
  }

  updateShell(s, dt) {
    s.t += dt;
    const k = Math.min(s.t / s.dur, 1);
    s.mesh.position.lerpVectors(s.start, s.target, k);
    s.mesh.position.y += Math.sin(Math.PI * k) * 4;
    s.marker.scale.setScalar(1.4 - 0.5 * k);
    if (k >= 1) {
      s.dead = true;
      s.mesh.removeFromParent();
      s.marker.removeFromParent();
      this.artilleryImpact(s.target);
    }
  }

  spawnMine(x, z) {
    const cx = Math.floor(x), cy = Math.floor(z);
    const t = this.cell(cx, cy);
    if (t !== "." && t !== "I") return;
    if (this.mines.some((m) => m.cx === cx && m.cy === cy)) return;
    const node = new THREE.Group();
    node.position.set(x, 0, z);
    this.levelRoot.add(node);
    this.addMesh(this.geo.mine, this.mats.mine, 0, 0.04, 0, node);
    const light = this.addMesh(this.geo.mineLight, this.mats.mineLight, 0, 0.1, 0, node);
    this.mines.push({ node, light, cx, cy, t: 8 });
    this.sfx.play("mine", -8);
  }

  updateMines(dt) {
    for (const m of this.mines.slice()) {
      m.t -= dt;
      const np = m.node.position;
      m.light.visible = m.t > 2 ? fmod(m.t, 0.5) < 0.3 : fmod(m.t, 0.2) < 0.1;
      let hit = null;
      for (const p of this.alivePlayers()) {
        if (Math.hypot(p.pos.x - np.x, p.pos.z - np.z) < 0.5 && Math.abs(p.pos.y - np.y) < 0.4) hit = p;
      }
      if (hit) {
        this.explodeFx(np.x, 0.2, np.z, 1.4, [1, 0.5, 0.15]);
        this.shake = 0.3;
        this.showMsg(this.tr("msg_mine"), 1);
        this.sfx.play("boom", -2);
        hit.takeHit(1);
      }
      if (hit || m.t <= 0) {
        m.node.removeFromParent();
        this.mines.splice(this.mines.indexOf(m), 1);
      }
    }
  }

  // ------------------------------------------------------------ combat

  /** A player bullet and an enemy bullet that meet cancel each other out. */
  bulletsClash(a, b) {
    this.explodeFx((a.pos.x + b.pos.x) / 2, (a.pos.y + b.pos.y) / 2, (a.pos.z + b.pos.z) / 2, 0.6, [1, 1, 0.8]);
    this.sfx.play("hit", -6);
    this.killBullet(a);
    this.killBullet(b);
  }

  bulletHit(b, what, pos) {
    this.explodeFx(pos.x, pos.y, pos.z, 0.45, [1, 0.9, 0.5]);
    if (what.tank) {
      if (what.tank.isPlayer !== b.fromPlayer) what.tank.takeHit(b.power);
    } else if (what.block) {
      this.damageBlock(...what.block, b.power);
    } else {
      this.sfx.play("hit", -10);
    }
  }

  damageBlock(x, z, power) {
    const t = this.cell(x, z);
    const blk = this.blocks.get(`${x},${z}`);
    if (t === "B") {
      const hp = blk.hp - (power >= 2 ? 2 : 1);
      this.sfx.play("brick", hp > 0 ? -6 : -2);
      if (hp <= 0) this.removeBlock(x, z);
      else {
        blk.hp = hp;
        blk.mesh.material = this.mats.brickDmg;
        blk.mesh.scale.y = 0.75;
        blk.mesh.position.y = 0.3;
      }
    } else if (t === "S" && power >= 2) {
      this.sfx.play("brick", -2);
      this.removeBlock(x, z);
    } else if (t === "S") {
      this.sfx.play("steel", -8);
    }
  }

  artilleryImpact(pos) {
    this.explodeFx(pos.x, pos.y + 0.3, pos.z, 2.2, [1, 0.5, 0.15]);
    this.sfx.play("boom", -4);
    this.shake = 0.25;
    for (const p of this.alivePlayers()) {
      if (Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) < 1.1 && Math.abs(p.pos.y - pos.y) < 1) p.takeHit(1);
    }
    const pcx = Math.floor(pos.x), pcz = Math.floor(pos.z);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const x = pcx + dx, z = pcz + dz;
        if (this.cell(x, z) === "B" && Math.hypot(x + 0.5 - pos.x, z + 0.5 - pos.z) < 1.2) this.removeBlock(x, z);
      }
    }
  }

  onPlayerHit(p) {
    this.shake = 0.35;
    this.sfx.play("player_hit");
    this.showMsg(this.tr("msg_hit", p.playerIdx + 1, p.hp), 1);
  }

  onTankDestroyed(t) {
    this.explodeFx(t.pos.x, t.pos.y + 0.4, t.pos.z, 1.8, [1, 0.6, 0.2]);
    this.sfx.play("explode", t.isPlayer ? 0 : -3);
    if (t.isPlayer) {
      this.shake = 0.6;
      if (this.numPlayers === 2) this.showMsg(this.tr("msg_dead", t.playerIdx + 1), 2);
      if (!this.alivePlayers().length) {
        this.state = "dying";
        this.stateT = 1.5;
      }
      return;
    }
    this.enemies.splice(this.enemies.indexOf(t), 1);
    this.kills++;
    this.score += t.scoreValue;
    if (this.kills >= this.total && this.state === "playing") {
      this.state = "clear";
      this.stateT = 3.5;
      this.carryHp = [3, 3];
      for (const p of this.alivePlayers()) {
        this.carryHp[p.playerIdx] = p.hp;
        this.carryWeapon = p.weapon;
      }
      this.showMsg(this.tr("msg_clear"), 3.5);
      this.sfx.play("level_clear");
    }
  }

  // ------------------------------------------------------------ items

  pickItemType() {
    const total = ITEM_TYPES.reduce((s, t) => s + ITEM_WEIGHTS[t], 0);
    let r = Math.floor(Math.random() * total);
    for (const t of ITEM_TYPES) {
      r -= ITEM_WEIGHTS[t];
      if (r < 0) return t;
    }
    return "star";
  }

  spawnItemRandom(forceType = "") {
    const free = [];
    for (let z = 0; z < this.H; z++) {
      for (let x = 0; x < this.W; x++) {
        const t = this.grid[z][x];
        if ((t === "." || t === "I") && !this.enemySpawns.some((s) => s[0] === x && s[1] === z)) free.push([x, z]);
      }
    }
    if (!free.length) return;
    const [cx, cz] = free[Math.floor(Math.random() * free.length)];
    const type = forceType || this.pickItemType();
    const c = ITEM_COLORS[type];
    const node = new THREE.Group();
    node.position.set(cx + 0.5, 0.45, cz + 0.5);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.itemTex[type], alphaTest: 0.5 }));
    spr.scale.setScalar(0.85);
    spr.position.y = 0.15;
    node.add(spr);
    this.levelRoot.add(node);
    const ring = this.addMesh(this.geo.ring, this.basicMat(c, 0.45), cx + 0.5, 0.02, cz + 0.5);
    this.items.push({ node, ring, type, t: 0, color: c });
    this.showMsg(this.tr("msg_drop"), 1.2);
    this.sfx.play("item_drop", -3);
  }

  removeItem(it) {
    it.ring.removeFromParent();
    it.node.removeFromParent();
    this.items.splice(this.items.indexOf(it), 1);
  }

  updateItems(dt) {
    for (const it of this.items.slice()) {
      const n = it.node;
      it.t += dt;
      n.position.y = 0.45 + Math.sin(it.t * 3) * 0.08;
      n.visible = it.t < 11 || fmod(it.t, 0.3) < 0.18;
      it.ring.visible = n.visible;
      if (it.t > 15) {
        this.removeItem(it);
        continue;
      }
      const near = (t) => Math.hypot(t.pos.x - n.position.x, t.pos.z - n.position.z) < 0.75;
      const taker = this.alivePlayers().find(near);
      if (taker) {
        this.applyItem(it.type);
        this.explodeFx(n.position.x, n.position.y, n.position.z, 1, it.color);
        this.removeItem(it);
        continue;
      }
      const thief = this.enemies.find((e) => e.kind === "thief" && near(e));
      if (thief) {
        this.stealItem(it.type);
        this.explodeFx(n.position.x, n.position.y, n.position.z, 1, [0.9, 0.2, 0.6]);
        this.removeItem(it);
      }
    }
  }

  applyItem(type) {
    this.showMsg(type !== "star" ? this.tr("item_" + type) : "", 1.8);
    this.score += 50;
    this.sfx.play("pickup");
    if (type === "freeze") this.sfx.play("freeze", -2);
    else if (type === "bomb") this.sfx.play("boom");
    const alive = this.alivePlayers();
    switch (type) {
      case "star": {
        let lv = 0;
        for (const p of alive) {
          p.weapon = Math.min(3, p.weapon + 1);
          lv = p.weapon;
        }
        this.showMsg(lv >= 3 ? this.tr("item_star_max") : this.tr("item_star", lv), 1.8);
        break;
      }
      case "shield":
        for (const p of alive) p.shield = 10;
        break;
      case "heart":
        for (const p of alive) p.hp = Math.min(MAX_HP, p.hp + 1);
        break;
      case "freeze":
        this.freezeT = 8;
        break;
      case "bomb":
        this.shake = 0.5;
        for (const e of this.enemies.slice()) e.die();
        break;
      case "amphibious":
        this.amphibiousT = 15;
        break;
      case "flame":
        this.flameT = 7;
        break;
      case "speed":
        this.speedT = 10;
        this.playerSlowT = 0;
        break;
      case "slow":
        this.slowT = 10;
        this.enemyFastT = 0;
        break;
    }
  }

  stealItem(type) {
    // A thief picked up the item: the effect turns against the players.
    this.showMsg(this.tr("steal_" + type), 2.2);
    this.sfx.play("steal");
    this.shake = 0.2;
    switch (type) {
      case "star":
        for (const p of this.alivePlayers()) p.weapon = Math.max(0, p.weapon - 1);
        break;
      case "shield":
        this.enemyShieldT = 8;
        break;
      case "heart":
        for (const e of this.enemies) {
          e.hp += 1;
          e.maxHp = Math.max(e.maxHp, e.hp);
        }
        break;
      case "freeze":
        this.playerFreezeT = 3;
        break;
      case "bomb":
        for (const p of this.alivePlayers()) {
          this.explodeFx(p.pos.x, p.pos.y + 0.4, p.pos.z, 1.6, [1, 0.45, 0.1]);
          p.takeHit(1);
        }
        break;
      case "amphibious":
        this.enemyAmphT = 12;
        break;
      case "flame":
        this.enemyFlameT = 7;
        break;
      case "speed":
        this.enemyFastT = 10;
        this.slowT = 0;
        break;
      case "slow":
        this.playerSlowT = 6;
        this.speedT = 0;
        break;
    }
  }

  updateTimers(dt) {
    for (const k of ["freezeT", "flameT", "amphibiousT", "speedT", "slowT", "enemyShieldT", "enemyFastT", "enemyAmphT", "playerSlowT", "playerFreezeT", "enemyFlameT"]) {
      this[k] = Math.max(0, this[k] - dt);
    }
  }

  // ------------------------------------------------------------ effects

  tween(dur, fn, done) {
    this.fx.push({ t: 0, dur, fn, done });
  }

  explodeFx(x, y, z, size, c, alpha = 1) {
    if (!this.levelRoot) return;
    const mat = this.basicMat(c, alpha);
    const m = new THREE.Mesh(this.geo.fx, mat);
    m.position.set(x, y, z);
    m.scale.setScalar(0.2);
    this.levelRoot.add(m);
    this.tween(0.4, (k) => {
      const ks = Math.min(1, k / 0.875);
      m.scale.setScalar(0.2 + (size - 0.2) * (1 - (1 - ks) ** 2));
      mat.opacity = alpha * (1 - k);
    }, () => {
      m.removeFromParent();
      mat.dispose();
    });
  }

  debrisFx(x, y, z, mat) {
    for (let i = 0; i < 5; i++) {
      const m = this.addMesh(this.geo.debris, mat, x, y, z);
      const dest = new THREE.Vector3(x + rand(-0.8, 0.8), y + rand(-0.3, 0.5), z + rand(-0.8, 0.8));
      const start = m.position.clone();
      const rx = Math.random() * 6, ry = Math.random() * 6;
      this.tween(0.45, (k) => {
        const e = 1 - (1 - k) ** 2;
        m.position.lerpVectors(start, dest, e);
        m.scale.setScalar(1 - 0.75 * k);
        m.rotation.set(rx * k, ry * k, 0);
      }, () => m.removeFromParent());
    }
  }

  updateFx(dt) {
    for (const f of this.fx.slice()) {
      f.t += dt;
      const k = Math.min(1, f.t / f.dur);
      f.fn(k);
      if (k >= 1) {
        this.fx.splice(this.fx.indexOf(f), 1);
        f.done?.();
      }
    }
  }

  // ------------------------------------------------------------ main loop

  tick(dt) {
    this.time += dt;
    if (this.state === "playing") {
      for (const t of this.players.concat(this.enemies)) t.update(dt);
      for (const b of this.bullets) if (!b.dead) this.updateBullet(b, dt);
      this.bullets = this.bullets.filter((b) => !b.dead);
      for (const s of this.shells) this.updateShell(s, dt);
      this.shells = this.shells.filter((s) => !s.dead);
      this.updateTimers(dt);
      this.updateSpawning(dt);
      this.updateItems(dt);
      this.updateMines(dt);
    } else if (this.state === "dying") {
      this.stateT -= dt;
      if (this.stateT <= 0) this.showGameOver();
    } else if (this.state === "clear") {
      this.stateT -= dt;
      if (this.stateT <= 0) {
        if (this.levelIdx + 1 < LEVELS.length) this.showBriefing(this.levelIdx + 1);
        else this.showVictory();
      }
    } else if (this.demo && ["brief", "gameover", "victory"].includes(this.state)) {
      this.stateT -= dt;
      if (this.stateT <= 0) {
        if (this.state === "brief") this.beginLevel();
        else this.endDemo();
      }
    }
    if (this.demo && this.state !== "title" && navigator.getGamepads) {
      for (const pad of navigator.getGamepads()) if (pad?.buttons.some((b) => b.pressed)) this.maybeQuitDemo();
    }
    this.waterTex.offset.x = (this.time * 0.04) % 1;
    this.updateFx(dt);
    this.updateCamera(dt);
    this.updateHud(dt);
  }

  updateCamera(dt) {
    const target = new THREE.Vector3(this.W / 2, 0, this.H / 2);
    let spread = 0;
    const alive = this.alivePlayers();
    if (["playing", "clear", "dying"].includes(this.state) && alive.length) {
      target.set(0, 0, 0);
      for (const p of alive) target.add(p.pos);
      target.divideScalar(alive.length);
      if (alive.length === 2) spread = alive[0].pos.distanceTo(alive[1].pos);
      target.x = Math.min(Math.max(target.x, 6), this.W - 6);
      target.z = Math.min(Math.max(target.z, 3), this.H - (this.camera.aspect < 1 ? 7 : 4.5));
    }
    target.y = 0;
    this.camFocus.lerp(target, Math.min(1, 4 * dt));
    let dist = 17;
    if (this.state !== "title" && this.state !== "brief") dist = 13 + Math.min(Math.max((spread - 6) * 0.6, 0), 6);
    // portrait screens see less sideways: back the camera off
    if (this.camera.aspect < 1.3) dist *= Math.min(1.9, 1.3 / this.camera.aspect);
    const want = this.camFocus.clone().add(new THREE.Vector3(0, dist, dist * 0.62));
    this.camera.position.lerp(want, Math.min(1, 6 * dt));
    this.camera.lookAt(this.camFocus);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt);
      this.camera.position.x += rand(-1, 1) * this.shake * 0.5;
      this.camera.position.z += rand(-1, 1) * this.shake * 0.5;
    }
    this.sun.target.position.copy(this.camFocus);
    this.sun.position.copy(this.camFocus).addScaledVector(this.sunDir, 25);
  }

  updateHud(dt) {
    this.msgT = Math.max(0, this.msgT - dt);
    const inMenu = this.state === "title" || this.state === "brief";
    this.msg.hidden = !(this.msgT > 0 && !inMenu && this.msg.textContent);
    if (inMenu) {
      this.hud.textContent = "";
      return;
    }
    const lines = [
      this.tr("hud_level", this.levelIdx + 1, this.tr("lv_" + this.levelIdx)),
      this.tr("hud_left", this.total - this.kills),
      this.tr("hud_score", this.score),
    ];
    const alive = this.alivePlayers();
    if (alive.length) {
      lines.push(this.tr("hud_weapon", alive[0].weapon));
      if (alive[0].shield > 0) lines.push(this.tr("hud_shield", Math.ceil(alive[0].shield)));
      for (const p of alive) if (this.isHidden(p)) lines.push((this.numPlayers === 2 ? `P${p.playerIdx + 1} ` : "") + this.tr("hud_hidden"));
    }
    const timers = [
      ["freezeT", "hud_freeze"], ["slowT", "hud_slow"], ["speedT", "hud_speed"], ["amphibiousT", "hud_amph"],
      ["flameT", "hud_flame"], ["enemyFlameT", "hud_eflame"], ["enemyShieldT", "hud_eshield"], ["enemyFastT", "hud_efast"],
      ["enemyAmphT", "hud_eamph"], ["playerSlowT", "hud_pslow"], ["playerFreezeT", "hud_pfrozen"],
    ];
    for (const [k, key] of timers) if (this[k] > 0) lines.push(this.tr(key, Math.ceil(this[k])));
    if (this.demo) lines.push(this.tr("demo_exit"));
    this.hud.style.top = (this.numPlayers === 1 ? 40 : 66) + "px";
    const text = lines.join("\n");
    if (this.hud.textContent !== text) this.hud.textContent = text;
  }

  /** Corner minimap (live from the level grid), HP pips and enemy HP bars. */
  drawOverlay() {
    const g = this.octx;
    const vw = innerWidth, vh = innerHeight;
    g.clearRect(0, 0, vw, vh);
    if (!this.W || this.state === "title" || this.state === "brief") return;
    const tm = this.time;
    const playing = ["playing", "clear", "dying"].includes(this.state);
    // enemy HP bars (only for tanks with more than 1 HP)
    const v = new THREE.Vector3();
    for (const e of this.enemies) {
      if (e.maxHp <= 1 || (e.kind === "stealth" && e.alpha < 0.5)) continue;
      v.set(e.pos.x, e.pos.y + 1.05, e.pos.z).project(this.camera);
      if (v.z > 1) continue;
      const sx = ((v.x + 1) / 2) * vw, sy = ((1 - v.y) / 2) * vh;
      const w = 34;
      g.fillStyle = "rgba(0,0,0,0.7)";
      g.fillRect(sx - w / 2 - 1, sy - 1, w + 2, 7);
      g.fillStyle = this.enemyShieldT <= 0 ? css([1, 0.3, 0.3]) : css([0.5, 0.8, 1]);
      g.fillRect(sx - w / 2, sy, (w * e.hp) / e.maxHp, 5);
    }
    // minimap (smaller on phones)
    const cs = vw < 600 ? 5 : MAP_CS;
    const mw = this.W * cs, mh = this.H * cs;
    const ox = vw - mw - 16, oy = 16;
    g.fillStyle = "rgba(0,0,0,0.6)";
    g.fillRect(ox - 5, oy - 5, mw + 10, mh + 10);
    g.fillStyle = css([0.3, 0.36, 0.24], 0.85);
    g.fillRect(ox, oy, mw, mh);
    const MC = { B: [0.8, 0.38, 0.22], S: [0.72, 0.74, 0.8], W: [0.2, 0.45, 0.9], G: [0.12, 0.6, 0.22], I: [0.75, 0.92, 1], H: [0.58, 0.52, 0.3] };
    for (let z = 0; z < this.H; z++) {
      for (let x = 0; x < this.W; x++) {
        const t = this.grid[z][x];
        const c = MC[t] ?? ("><^v".includes(t) ? [0.48, 0.42, 0.28] : null);
        if (!c) continue;
        g.fillStyle = css(c);
        g.fillRect(ox + x * cs, oy + z * cs, cs, cs);
      }
    }
    g.strokeStyle = "rgba(255,77,77,0.35)";
    g.lineWidth = 1;
    for (const [x, z] of this.enemySpawns) g.strokeRect(ox + x * cs + 0.5, oy + z * cs + 0.5, cs - 1, cs - 1);
    const dot = (x, z, r, c) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(ox + x * cs, oy + z * cs, r, 0, Math.PI * 2);
      g.fill();
    };
    for (const m of this.mines) dot(m.node.position.x, m.node.position.z, 2, css([1, 0.6, 0.1]));
    if (fmod(tm, 0.5) < 0.32) {
      for (const it of this.items) g.drawImage(this.itemCanvas[it.type], ox + it.node.position.x * cs - 7, oy + it.node.position.z * cs - 7, 14, 14);
    }
    for (const e of this.enemies) {
      if (e.kind === "stealth") continue;
      let c = e.kind === "thief" ? [1, 0.45, 0.8] : [1, 0.22, 0.22];
      if (e.carrier && fmod(tm, 0.3) < 0.15) c = [1, 1, 1];
      dot(e.pos.x, e.pos.z, cs * 0.44, css(c));
    }
    for (const p of this.alivePlayers()) {
      const px = ox + p.pos.x * cs, pz = oy + p.pos.z * cs;
      const f = new THREE.Vector2(p.facing.x, p.facing.z).normalize();
      const s = cs / 8;
      g.fillStyle = css(lighten(p.baseColor, 0.3));
      g.beginPath();
      g.moveTo(px + f.x * 6 * s, pz + f.y * 6 * s);
      g.lineTo(px - f.x * 4 * s - f.y * 4 * s, pz - f.y * 4 * s + f.x * 4 * s);
      g.lineTo(px - f.x * 4 * s + f.y * 4 * s, pz - f.y * 4 * s - f.x * 4 * s);
      g.fill();
    }
    if (!playing) return;
    // HP pips per player
    g.font = "16px 'Noto Sans Thai UI', sans-serif";
    g.textBaseline = "middle";
    for (const p of this.players) {
      const y = 24 + p.playerIdx * 26;
      let x0 = 28;
      if (this.numPlayers === 2) {
        g.fillStyle = css(lighten(p.baseColor, 0.3));
        g.fillText(`P${p.playerIdx + 1}`, 10, y);
        x0 = 52;
      }
      const n = Math.max(p.hp, 3);
      for (let i = 0; i < n; i++) {
        const filled = i < p.hp && !p.dead;
        g.fillStyle = "rgba(0,0,0,0.6)";
        g.beginPath();
        g.arc(x0 + i * 24, y, 10, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = filled ? css([1, 0.28, 0.35]) : css([0.3, 0.3, 0.3]);
        g.beginPath();
        g.arc(x0 + i * 24, y, 8, 0, Math.PI * 2);
        g.fill();
      }
      if (p.isBot) {
        g.font = "15px 'Noto Sans Thai UI', sans-serif";
        g.fillStyle = css([0.6, 0.9, 1]);
        g.fillText("CPU", x0 + n * 24 - 4, y);
        g.font = "16px 'Noto Sans Thai UI', sans-serif";
      }
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
    this.drawOverlay();
  }

  run() {
    let last = performance.now();
    let acc = 0;
    const frame = (now) => {
      acc += Math.min(0.1, (now - last) / 1000);
      last = now;
      let n = 0;
      while (acc >= STEP && n < 6) {
        this.tick(STEP);
        acc -= STEP;
        n++;
      }
      if (n === 6) acc = 0;
      this.render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}

const testMode = new URLSearchParams(location.search).has("test");
document.fonts.load("20px 'Noto Sans Thai UI'").finally(() => {
  const game = new Game(testMode);
  window.game = game;
  if (testMode) game.render();
  else game.run();
});
