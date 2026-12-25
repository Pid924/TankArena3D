// Player and enemy tank, built entirely from primitive meshes.
import * as THREE from "three";

export const DIRS = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1)];
export const RADIUS = 0.42;
const GRAVITY = 22;

/** Colour from sRGB 0..1 components (what the old Godot version used). */
export function col(r, g, b) {
  return new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
}

export const KIND_COLORS = {
  player1: [0.22, 0.78, 0.56],
  player2: [0.35, 0.55, 1.0],
  basic: [0.78, 0.74, 0.68],
  fast: [0.96, 0.55, 0.16],
  heavy: [0.5, 0.36, 0.68],
  artillery: [0.62, 0.48, 0.26],
  stealth: [0.18, 0.24, 0.4],
  hover: [0.2, 0.75, 0.8],
  miner: [0.45, 0.5, 0.2],
  thief: [0.95, 0.35, 0.7],
  flamer: [0.85, 0.22, 0.12],
  twin: [0.55, 0.62, 0.7],
};
export const KIND_HP = { basic: 1, fast: 1, heavy: 4, artillery: 2, stealth: 1, hover: 2, miner: 2, thief: 1, flamer: 2, twin: 2 };
const KIND_SPEED = { basic: 3.0, fast: 5.3, heavy: 2.0, artillery: 1.8, stealth: 3.6, hover: 3.4, miner: 2.8, thief: 4.2, flamer: 2.8, twin: 2.6 };
const KIND_SCORE = { basic: 100, fast: 200, heavy: 400, artillery: 300, stealth: 300, hover: 250, miner: 250, thief: 300, flamer: 350, twin: 300 };

const rand = (a, b) => a + Math.random() * (b - a);
const fmod = (a, b) => ((a % b) + b) % b;
const boxGeoCache = new Map();
function boxGeo(x, y, z) {
  const k = `${x},${y},${z}`;
  if (!boxGeoCache.has(k)) boxGeoCache.set(k, new THREE.BoxGeometry(x, y, z));
  return boxGeoCache.get(k);
}

export class Tank {
  constructor(main, isPlayer, kind, idx = 0) {
    this.main = main;
    this.isPlayer = isPlayer;
    this.isBot = false; // player tank driven by the computer
    this.playerIdx = idx;
    this.kind = kind;
    this.hp = 1;
    this.maxHp = 1;
    this.speed = 3;
    this.bulletSpeed = 11;
    this.facing = new THREE.Vector3(0, 0, 1);
    this.vel = new THREE.Vector3();
    this.realVel = new THREE.Vector3();
    this.onFloor = true;
    this.carrier = false;
    this.invuln = 0;
    this.shield = 0;
    this.fireCd = 0;
    this.weapon = 0;
    this.myBullets = [];
    this.dead = false;
    this.waterPass = false;
    // enemy AI state
    this.aiDir = new THREE.Vector3(0, 0, 1);
    this.aiTimer = 0;
    this.aiFire = 1.5;
    this.stuckT = 0;
    this.artTimer = 2.5;
    this.artPause = 0;
    this.mineTimer = 2.5;
    this.revealT = 0;
    this.flashT = 0;
    this.alpha = 1;
    this.scoreValue = 100;
    this.flameOwn = false;
    this.flameCycle = 2;
    this.flameTick = 0;
    // bot state (player tanks driven by the computer)
    this.botPath = [];
    this.botT = 0;
    this.botStuck = 0;
    this.botJiggle = 0;
    this.botJdir = new THREE.Vector2();
    this.botTarget = null;

    if (isPlayer) {
      this.hp = 3;
      this.speed = 4.6;
      this.baseColor = KIND_COLORS["player" + (idx + 1)];
      this.facing.set(0, 0, -1);
    } else {
      this.hp = KIND_HP[kind];
      this.speed = KIND_SPEED[kind];
      this.baseColor = KIND_COLORS[kind];
      this.scoreValue = KIND_SCORE[kind];
      if (kind === "fast") this.bulletSpeed = 14;
    }
    this.maxHp = this.hp;
    this.obj = new THREE.Group();
    this.pos = this.obj.position;
    this.mats = [];
    this.buildVisual();
  }

  setBonusHp(bonus) {
    this.hp += bonus;
    this.maxHp = this.hp;
  }

  mkMat(c) {
    const m = new THREE.MeshStandardMaterial({ color: col(...c), roughness: 0.55 });
    if (this.kind === "stealth") m.transparent = true;
    this.mats.push(m);
    return m;
  }

  addBox(size, p, m, rot = [0, 0, 0]) {
    const mesh = new THREE.Mesh(boxGeo(...size), m);
    mesh.position.set(...p);
    mesh.rotation.set(...rot);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.visual.add(mesh);
    return mesh;
  }

  buildVisual() {
    const c = this.baseColor;
    this.visual = new THREE.Group();
    this.obj.add(this.visual);
    this.hullMat = this.mkMat(c);
    const track = this.mkMat(c.map((v) => v * 0.35));
    const top = this.mkMat(c.map((v) => v + (1 - v) * 0.18));
    const dark = this.mkMat([0.12, 0.12, 0.14]);
    const hull = this.hullMat;
    const b = (s, p, m, r) => this.addBox(s, p, m, r);
    const std = () => {
      b([0.2, 0.28, 0.95], [-0.34, 0.15, 0], track);
      b([0.2, 0.28, 0.95], [0.34, 0.15, 0], track);
      b([0.5, 0.25, 0.86], [0, 0.3, 0], hull);
    };
    const D = Math.PI / 4;
    switch (this.kind) {
      case "heavy":
        b([0.22, 0.32, 1.0], [-0.37, 0.17, 0], track);
        b([0.22, 0.32, 1.0], [0.37, 0.17, 0], track);
        b([0.58, 0.3, 0.92], [0, 0.32, 0], hull);
        b([0.5, 0.24, 0.5], [0, 0.58, 0.06], top);
        b([0.08, 0.08, 0.5], [-0.08, 0.58, -0.38], dark);
        b([0.08, 0.08, 0.5], [0.08, 0.58, -0.38], dark);
        break;
      case "fast":
        b([0.16, 0.22, 0.9], [-0.32, 0.13, 0], track);
        b([0.16, 0.22, 0.9], [0.32, 0.13, 0], track);
        b([0.48, 0.18, 0.86], [0, 0.24, 0], hull);
        b([0.32, 0.14, 0.36], [0, 0.4, 0.08], top);
        b([0.06, 0.06, 0.48], [0, 0.4, -0.3], dark);
        b([0.5, 0.04, 0.12], [0, 0.42, 0.42], dark);
        break;
      case "artillery":
        b([0.2, 0.26, 0.95], [-0.35, 0.15, 0], track);
        b([0.2, 0.26, 0.95], [0.35, 0.15, 0], track);
        b([0.52, 0.24, 0.9], [0, 0.28, 0], hull);
        b([0.36, 0.16, 0.36], [0, 0.46, 0.15], top);
        b([0.2, 0.2, 0.55], [0, 0.62, -0.05], dark, [D, 0, 0]);
        break;
      case "stealth":
        b([0.18, 0.2, 0.9], [-0.34, 0.12, 0], track);
        b([0.18, 0.2, 0.9], [0.34, 0.12, 0], track);
        b([0.52, 0.16, 0.9], [0, 0.22, 0], hull);
        b([0.36, 0.12, 0.44], [0, 0.36, 0.05], top, [0, D, 0]);
        b([0.06, 0.06, 0.5], [0, 0.36, -0.32], dark);
        break;
      case "hover": // inflatable skirt instead of tracks, fan at the back
        b([0.84, 0.16, 0.95], [0, 0.1, 0], track);
        b([0.6, 0.2, 0.8], [0, 0.27, 0], hull);
        b([0.36, 0.16, 0.34], [0, 0.45, 0], top);
        b([0.08, 0.08, 0.45], [0, 0.45, -0.32], dark);
        b([0.5, 0.36, 0.06], [0, 0.45, 0.42], dark);
        break;
      case "miner": {
        b([0.2, 0.28, 0.95], [-0.34, 0.15, 0], track);
        b([0.2, 0.28, 0.95], [0.34, 0.15, 0], track);
        b([0.5, 0.28, 0.86], [0, 0.3, 0], hull);
        b([0.36, 0.18, 0.3], [0, 0.52, -0.1], top);
        b([0.08, 0.08, 0.4], [0, 0.52, -0.38], dark);
        const red = this.mkMat([0.9, 0.2, 0.15]); // mine rack at the back
        for (let i = 0; i < 3; i++) b([0.14, 0.1, 0.14], [-0.17 + i * 0.17, 0.5, 0.3], red);
        break;
      }
      case "thief":
        b([0.16, 0.22, 0.85], [-0.32, 0.13, 0], track);
        b([0.16, 0.22, 0.85], [0.32, 0.13, 0], track);
        b([0.46, 0.2, 0.8], [0, 0.25, 0], hull);
        b([0.3, 0.16, 0.3], [0, 0.42, 0.08], top);
        b([0.06, 0.06, 0.36], [0, 0.42, -0.24], dark);
        b([0.05, 0.05, 0.3], [-0.15, 0.25, -0.5], dark); // grabber claw
        b([0.05, 0.05, 0.3], [0.15, 0.25, -0.5], dark);
        break;
      case "flamer": {
        std();
        const fuel = this.mkMat([0.95, 0.8, 0.2]); // fuel tanks and a wide nozzle
        b([0.16, 0.24, 0.4], [-0.12, 0.54, 0.18], fuel);
        b([0.16, 0.24, 0.4], [0.12, 0.54, 0.18], fuel);
        b([0.18, 0.14, 0.45], [0, 0.46, -0.32], dark);
        break;
      }
      case "twin":
        std();
        b([0.42, 0.2, 0.42], [0, 0.52, 0], top);
        b([0.1, 0.1, 0.45], [0, 0.52, -0.38], dark);
        b([0.1, 0.1, 0.45], [0, 0.52, 0.38], dark);
        break;
      default:
        std();
        b([0.42, 0.2, 0.42], [0, 0.52, 0.05], top);
        b([0.1, 0.1, 0.5], [0, 0.52, -0.36], dark);
        if (this.isPlayer) b([0.2, 0.05, 0.2], [0, 0.64, 0.05], this.mkMat(this.playerIdx === 0 ? [1, 0.85, 0.2] : [1, 1, 1]));
    }
    const shm = new THREE.MeshBasicMaterial({
      color: this.isPlayer ? col(0.4, 0.85, 1) : col(1, 0.35, 0.35),
      transparent: true,
      opacity: this.isPlayer ? 0.28 : 0.3,
      depthWrite: false,
    });
    this.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 10), shm);
    this.shieldMesh.position.y = 0.4;
    this.shieldMesh.visible = false;
    this.obj.add(this.shieldMesh);
    this.visual.rotation.y = Math.atan2(-this.facing.x, -this.facing.z);
    // float ring shown while a tank drives on water
    const flm = new THREE.MeshStandardMaterial({ color: col(1, 0.55, 0.15), emissive: col(0.35, 0.15, 0) });
    this.floater = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.12, 20), flm);
    this.floater.position.y = 0.12;
    this.floater.visible = false;
    this.obj.add(this.floater);
    // flamethrower fireball, one cell in front of the barrel
    this.flame = new THREE.Group();
    this.flame.position.set(0, 0.42, -1);
    const fcols = [[1, 0.25, 0.05, 0.55], [1, 0.55, 0.1, 0.75], [1, 0.95, 0.5, 0.95]];
    for (let i = 0; i < 3; i++) {
      const fm = new THREE.MeshBasicMaterial({ color: col(...fcols[i]), transparent: true, opacity: fcols[i][3], depthWrite: false });
      this.flame.add(new THREE.Mesh(new THREE.SphereGeometry(0.46 - i * 0.11, 10, 6), fm));
    }
    const stream = new THREE.Mesh(boxGeo(0.14, 0.14, 0.6), new THREE.MeshBasicMaterial({ color: col(1, 0.6, 0.15) }));
    stream.position.z = 0.45;
    this.flame.add(stream);
    this.flame.visible = false;
    this.visual.add(this.flame);
  }

  // ------------------------------------------------------------ per-frame update

  update(dt) {
    const m = this.main;
    if (this.dead || m.state !== "playing") return;
    this.invuln = Math.max(0, this.invuln - dt);
    this.shield = Math.max(0, this.shield - dt);
    this.fireCd = Math.max(0, this.fireCd - dt);
    this.revealT = Math.max(0, this.revealT - dt);
    this.flashT = Math.max(0, this.flashT - dt);
    this.myBullets = this.myBullets.filter((b) => !b.dead);
    this.updateWaterPass();
    if (this.isPlayer) this.playerUpdate(dt);
    else this.enemyUpdate(dt);
    if (this.dead) return;
    const ox = this.pos.x, oz = this.pos.z;
    m.moveTank(this, dt);
    this.realVel.set((this.pos.x - ox) / dt, 0, (this.pos.z - oz) / dt);
    if (!this.isPlayer && m.freezeT <= 0 && this.artPause <= 0) {
      if (Math.hypot(this.realVel.x, this.realVel.z) < this.speed * m.enemySpeedMult() * 0.3) {
        this.stuckT += dt;
        if (this.stuckT > 0.3) {
          this.stuckT = 0;
          if (Math.random() < 0.5 && this.kind !== "artillery") this.tryFire();
          this.chooseDir(true);
        }
      } else this.stuckT = 0;
    }
    this.updateFlame(dt);
    this.updateVisual(dt);
  }

  hasFlame() {
    const m = this.main;
    if (this.isPlayer) return m.flameT > 0;
    if (m.freezeT > 0) return false;
    return m.enemyFlameT > 0 || (this.kind === "flamer" && this.flameOwn);
  }

  updateFlame(dt) {
    const m = this.main;
    if (this.kind === "flamer" && m.freezeT <= 0) {
      this.flameCycle -= dt;
      if (this.flameCycle <= 0) {
        this.flameOwn = !this.flameOwn;
        this.flameCycle = this.flameOwn ? rand(2, 3.5) : rand(1.5, 3.5);
      }
    }
    const on = this.hasFlame();
    this.flame.visible = on;
    if (!on) return;
    const k = rand(0.85, 1.15);
    this.flame.scale.set(k, rand(0.85, 1.15), k);
    this.flameTick -= dt;
    if (this.flameTick > 0) return;
    this.flameTick = 0.35;
    m.sfx.play("flame", this.isPlayer ? -6 : -12, 0.15);
    const cx = this.pos.x + this.facing.x, cz = this.pos.z + this.facing.z;
    const targets = this.isPlayer ? m.enemies.slice() : m.alivePlayers();
    for (const t of targets) {
      if (t.dead || t === this) continue;
      if (Math.hypot(t.pos.x - cx, t.pos.z - cz) < 0.75 && Math.abs(t.pos.y - this.pos.y) < 0.8) t.takeHit(1);
    }
  }

  groundType() {
    return this.main.cellAt(this.pos.x, this.pos.z);
  }

  touchingWater() {
    for (const [dx, dz] of [[0.43, 0.43], [-0.43, 0.43], [0.43, -0.43], [-0.43, -0.43]]) {
      if (this.main.cellAt(this.pos.x + dx, this.pos.z + dz) === "W") return true;
    }
    return false;
  }

  updateWaterPass() {
    // Can this tank drive on water right now? Never switch it off while still touching water...
    const m = this.main;
    if (m.canPassWater(this)) this.waterPass = true;
    // ...and never on an island: keep floating until back on land that joins the mainland
    else if (this.waterPass && !this.touchingWater() && !m.isStranded(this.pos.x, this.pos.z)) this.waterPass = false;
    this.floater.visible =
      this.waterPass && this.kind !== "hover" && (!this.isPlayer || m.amphibiousT > 3 || m.amphibiousT <= 0 || fmod(m.amphibiousT, 0.3) < 0.18);
  }

  playerUpdate(dt) {
    const m = this.main;
    let mv;
    let wantFire;
    if (this.isBot) [mv, wantFire] = this.botControl(dt);
    else [mv, wantFire] = m.input.read(this.playerIdx, m.humanCount() === 1);
    if (m.playerFreezeT > 0) mv = new THREE.Vector2();
    if (mv.length() > 0.15) this.facing.set(mv.x, 0, mv.y).normalize();
    const acc = this.groundType() === "I" ? 1.6 : 16;
    const spd = this.speed * m.playerSpeedMult();
    const k = Math.min(1, acc * dt);
    this.vel.x += (mv.x * spd - this.vel.x) * k;
    this.vel.z += (mv.y * spd - this.vel.z) * k;
    if (wantFire && m.playerFreezeT <= 0) this.tryFire();
  }

  // ------------------------------------------------------------ bot (computer-driven player)

  /** Cost of driving into a cell, or -1 when the bot cannot get through it. */
  botCost(x, y) {
    const m = this.main;
    const t = m.cell(x, y);
    let cost = 1;
    if (t === "B") cost = 4;
    else if (t === "S") {
      if (this.weapon < 3) return -1;
      cost = 6;
    } else if (t === "W") {
      if (m.amphibiousT < 2 && !this.waterPass) return -1;
    } else if (!".GIH><^v".includes(t)) return -1;
    for (const mi of m.mines) if (mi.cx === x && mi.cy === y) cost += 25;
    return cost;
  }

  /** Can a tank drive from cell a into the neighbouring cell b? Driving down is fine, up is not. */
  botStepOk(ax, ay, bx, by) {
    const dx = bx - ax, dz = by - ay;
    const ex = ax + 0.5 + dx * 0.5, ez = ay + 0.5 + dz * 0.5;
    const ha = this.main.groundHeight(ex - dx * 0.05, ez - dz * 0.05);
    const hb = this.main.groundHeight(ex + dx * 0.05, ez + dz * 0.05);
    return hb <= ha + 0.1;
  }

  botPlan() {
    const m = this.main;
    const key = (x, y) => y * 64 + x;
    const sx = Math.floor(this.pos.x), sy = Math.floor(this.pos.z);
    const dist = new Map([[key(sx, sy), 0]]);
    const prev = new Map();
    const buckets = new Map([[0, [[sx, sy]]]]);
    let cur = 0;
    let left = 1;
    while (left > 0 && cur < 3000) {
      const list = buckets.get(cur);
      if (list) {
        buckets.delete(cur);
        for (const [cx, cy] of list) {
          left--;
          if (dist.get(key(cx, cy)) !== cur) continue;
          for (const d of DIRS) {
            const nx = cx + d.x, ny = cy + d.z;
            const k = this.botCost(nx, ny);
            if (k < 0 || !this.botStepOk(cx, cy, nx, ny)) continue;
            const nd = cur + k;
            if (nd < (dist.get(key(nx, ny)) ?? Infinity)) {
              dist.set(key(nx, ny), nd);
              prev.set(key(nx, ny), [cx, cy]);
              if (!buckets.has(nd)) buckets.set(nd, []);
              buckets.get(nd).push([nx, ny]);
              left++;
            }
          }
        }
      }
      cur++;
    }
    // pick a goal: items are worth a detour, enemies are the main target
    let goal = null;
    let best = Infinity;
    let other = null;
    for (const p of m.alivePlayers()) if (p !== this) other = p.botTarget;
    for (const it of m.items) {
      const c = [Math.floor(it.node.position.x), Math.floor(it.node.position.z)];
      const d = dist.get(key(...c));
      if (d !== undefined && d - 8 < best) {
        best = d - 8;
        goal = c;
        this.botTarget = null;
      }
    }
    for (const e of m.enemies) {
      if (e.dead) continue;
      const c = [Math.floor(e.pos.x), Math.floor(e.pos.z)];
      const d = dist.get(key(...c));
      if (d === undefined) continue;
      const v = d + (e === other ? 6 : 0);
      if (v < best) {
        best = v;
        goal = c;
        this.botTarget = e;
      }
    }
    if (!goal) {
      this.botTarget = null;
      for (const [ex, ey] of m.enemySpawns) {
        const d = dist.get(key(ex, ey + 2));
        if (d !== undefined && d < best) {
          best = d;
          goal = [ex, ey + 2];
        }
      }
    }
    this.botPath = [];
    if (!goal) return;
    let c = goal;
    while (!(c[0] === sx && c[1] === sy) && prev.has(key(...c))) {
      this.botPath.unshift(c);
      c = prev.get(key(...c));
    }
  }

  /** Direction to an enemy lined up on a row or column (and not behind steel we cannot break), or null. */
  botAim() {
    const m = this.main;
    let best = null;
    let bd = 13;
    for (const e of m.enemies) {
      if (e.dead) continue;
      const tx = e.pos.x - this.pos.x, tz = e.pos.z - this.pos.z;
      let d;
      if (Math.abs(tx) < 0.5 && Math.abs(tz) < bd) d = new THREE.Vector3(0, 0, Math.sign(tz));
      else if (Math.abs(tz) < 0.5 && Math.abs(tx) < bd) d = new THREE.Vector3(Math.sign(tx), 0, 0);
      else continue;
      const steps = Math.floor(Math.abs(tx) + Math.abs(tz));
      let cx = Math.floor(this.pos.x), cy = Math.floor(this.pos.z);
      let blocked = false;
      for (let i = 0; i < steps; i++) {
        cx += d.x;
        cy += d.z;
        const t = m.cell(cx, cy);
        if ((t === "S" && this.weapon < 3) || t === "H") {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        bd = Math.abs(tx) + Math.abs(tz);
        best = d;
      }
    }
    // shoot down enemy bullets flying at us along our row or column
    for (const o of m.bullets) {
      if (o.dead || o.fromPlayer) continue;
      const tx = o.pos.x - this.pos.x, tz = o.pos.z - this.pos.z;
      if (tx * o.dir.x + tz * o.dir.z >= 0 || Math.abs(tx) + Math.abs(tz) > Math.min(bd, 8)) continue;
      if (Math.abs(tx) < 0.4) {
        best = new THREE.Vector3(0, 0, Math.sign(tz));
        bd = Math.abs(tz);
      } else if (Math.abs(tz) < 0.4) {
        best = new THREE.Vector3(Math.sign(tx), 0, 0);
        bd = Math.abs(tx);
      }
    }
    return best;
  }

  botControl(dt) {
    const m = this.main;
    this.botT -= dt;
    if (this.botT <= 0 || this.botPath.length === 0) {
      this.botT = 0.4;
      this.botPlan();
    }
    let mv = new THREE.Vector2();
    let fire = false;
    const hx = Math.floor(this.pos.x), hy = Math.floor(this.pos.z);
    while (this.botPath.length && this.botPath[0][0] === hx && this.botPath[0][1] === hy) this.botPath.shift();
    if (this.botPath.length) {
      const [nx, ny] = this.botPath[0];
      const t = m.cell(nx, ny);
      if (t === "B" || t === "S") {
        // wall in the way: square up to it and shoot it down
        const dx = nx - hx, dz = ny - hy;
        const lx = hx + 0.5 - this.pos.x, lz = hy + 0.5 - this.pos.z;
        const along = lx * dx + lz * dz;
        mv.set(dx * 0.25 + (lx - dx * along) * 2, dz * 0.25 + (lz - dz * along) * 2);
        if (this.facing.x * dx + this.facing.z * dz > 0.9) fire = true;
      } else {
        mv.set(nx + 0.5 - this.pos.x, ny + 0.5 - this.pos.z).normalize();
      }
    }
    const aim = this.botAim();
    if (aim) {
      if (this.facing.dot(aim) > 0.9) fire = true;
      else if (m.flameT <= 0) mv.set(aim.x * 0.2, aim.z * 0.2);
    }
    // unstick: if we want to move but are not moving, wiggle sideways briefly
    if (this.botJiggle > 0) {
      this.botJiggle -= dt;
      mv.copy(this.botJdir);
      fire = true;
    } else if (mv.length() > 0.5 && Math.hypot(this.realVel.x, this.realVel.z) < 0.4) {
      this.botStuck += dt;
      if (this.botStuck > 0.6) {
        this.botStuck = 0;
        this.botJiggle = 0.35;
        const d = DIRS[Math.floor(Math.random() * 4)];
        this.botJdir.set(d.x, d.z);
        this.botT = 0;
      }
    } else this.botStuck = 0;
    if (mv.length() > 1) mv.normalize();
    return [mv, fire];
  }

  // ------------------------------------------------------------ combat

  tryFire() {
    if (this.fireCd > 0) return;
    let maxB = 1;
    let spd = this.bulletSpeed;
    let power = 1;
    if (this.isPlayer) {
      spd = this.weapon >= 1 ? 17 : 12;
      maxB = this.weapon >= 2 ? 2 : 1;
      power = this.weapon >= 3 ? 2 : 1;
    }
    if (this.kind === "twin") maxB = 2;
    if (this.myBullets.length >= maxB) return;
    this.fireCd = this.isPlayer ? 0.2 : 0.5;
    const m = this.main;
    m.sfx.play(this.isPlayer ? "shoot_p" : "shoot_e", this.isPlayer ? -4 : -11);
    this.myBullets.push(m.spawnBullet(this, this.facing, spd, power));
    if (this.kind === "twin") this.myBullets.push(m.spawnBullet(this, this.facing.clone().negate(), spd, power));
    this.revealT = 0.8;
  }

  enemyUpdate(dt) {
    const m = this.main;
    if (m.freezeT > 0) {
      this.vel.x = 0;
      this.vel.z = 0;
      return;
    }
    const pl = m.nearestVisiblePlayer(this.pos);
    if (this.kind === "artillery") {
      this.artTimer -= dt;
      if (this.artPause > 0) {
        this.artPause -= dt;
        this.vel.x = 0;
        this.vel.z = 0;
        return;
      }
      if (this.artTimer <= 0 && pl) {
        const d = pl.pos.distanceTo(this.pos);
        this.artTimer = rand(3.5, 5);
        if (d < 14 && d > 2) {
          this.artPause = 0.9;
          this.facing.set(pl.pos.x - this.pos.x, 0, pl.pos.z - this.pos.z).normalize();
          const target = new THREE.Vector3(
            pl.pos.x + pl.vel.x * 0.6 + rand(-0.6, 0.6),
            0,
            pl.pos.z + pl.vel.z * 0.6 + rand(-0.6, 0.6),
          );
          m.spawnShell(this, target);
          return;
        }
      }
    }
    if (this.kind === "miner") {
      this.mineTimer -= dt;
      if (this.mineTimer <= 0) {
        this.mineTimer = rand(2.5, 4);
        m.spawnMine(this.pos.x - this.facing.x * 0.7, this.pos.z - this.facing.z * 0.7);
      }
    }
    this.aiTimer -= dt;
    if (this.kind === "thief" && m.items.length && this.aiTimer > 0.6) this.aiTimer = 0.6;
    if (this.aiTimer <= 0) this.chooseDir(false);
    this.facing.copy(this.aiDir);
    const spd = this.speed * m.enemySpeedMult();
    const acc = this.groundType() === "I" ? 2 : 20;
    const k = Math.min(1, acc * dt);
    this.vel.x += (this.aiDir.x * spd - this.vel.x) * k;
    this.vel.z += (this.aiDir.z * spd - this.vel.z) * k;
    // keep enemies centred in their lane so they fit 1-cell corridors
    const ccx = Math.floor(this.pos.x) + 0.5, ccz = Math.floor(this.pos.z) + 0.5;
    if (Math.abs(this.aiDir.x) > 0.5) this.vel.z = (ccz - this.pos.z) * 5;
    else this.vel.x = (ccx - this.pos.x) * 5;
    if (this.kind !== "artillery") {
      this.aiFire -= dt;
      if (pl) {
        const tx = pl.pos.x - this.pos.x, tz = pl.pos.z - this.pos.z;
        const along = tx * this.facing.x + tz * this.facing.z;
        const lat = Math.hypot(tx - this.facing.x * along, tz - this.facing.z * along);
        if (along > 0 && lat < 0.6 && along < 15) this.aiFire = Math.min(this.aiFire, 0.15);
      }
      if (this.aiFire <= 0) {
        this.tryFire();
        this.aiFire = this.kind === "fast" ? rand(0.7, 1.8) : rand(1, 2.5);
        if (this.kind === "thief") this.aiFire += 1.5;
      }
    }
  }

  toward(tx, tz) {
    let useX = Math.abs(tx) > Math.abs(tz);
    if (Math.random() < 0.3) useX = !useX;
    if (useX && Math.abs(tx) > 0.3) return new THREE.Vector3(Math.sign(tx), 0, 0);
    if (Math.abs(tz) > 0.3) return new THREE.Vector3(0, 0, Math.sign(tz));
    if (Math.abs(tx) > 0.3) return new THREE.Vector3(Math.sign(tx), 0, 0);
    return DIRS[Math.floor(Math.random() * 4)].clone();
  }

  chooseDir(stuck) {
    const m = this.main;
    const pl = m.nearestVisiblePlayer(this.pos);
    let choice = DIRS[Math.floor(Math.random() * 4)].clone();
    const item = this.kind === "thief" ? m.nearestItem(this.pos) : null;
    if (item && Math.random() < 0.85) choice = this.toward(item.position.x - this.pos.x, item.position.z - this.pos.z);
    else if (pl && Math.random() < 0.5) choice = this.toward(pl.pos.x - this.pos.x, pl.pos.z - this.pos.z);
    else if (Math.random() < 0.3) choice = new THREE.Vector3(0, 0, 1);
    if (stuck && choice.equals(this.aiDir)) choice = DIRS[Math.floor(Math.random() * 4)].clone();
    this.aiDir.copy(choice);
    this.aiTimer = rand(1, 3);
  }

  takeHit(power) {
    if (this.dead) return;
    const m = this.main;
    if (this.isPlayer) {
      if (this.invuln > 0 || this.shield > 0) return;
      this.hp -= 1;
      this.invuln = 1.6;
      m.onPlayerHit(this);
      if (this.hp <= 0) this.die();
      return;
    }
    this.revealT = 1;
    if (m.enemyShieldT > 0) {
      this.flashT = 0.05;
      return;
    }
    this.flashT = 0.12;
    if (this.hp - power > 0) m.sfx.play("clank", -6);
    if (this.carrier) {
      this.carrier = false;
      m.spawnItemRandom();
    }
    this.hp -= power;
    if (this.hp <= 0) this.die();
    else if (this.kind === "heavy") {
      const k = 1 - this.hp / this.maxHp;
      this.hullMat.color.copy(col(...this.baseColor)).lerp(col(0.95, 0.3, 0.3), k);
    }
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    this.main.onTankDestroyed(this);
    this.obj.removeFromParent();
  }

  updateVisual(dt) {
    const m = this.main;
    const target = Math.atan2(-this.facing.x, -this.facing.z);
    let diff = fmod(target - this.visual.rotation.y + Math.PI, Math.PI * 2) - Math.PI;
    this.visual.rotation.y += diff * Math.min(1, 14 * dt);
    const now = m.time;
    if (this.kind === "hover") this.visual.position.y = 0.04 + Math.sin(now * 6.67) * 0.03;
    this.shieldMesh.visible = this.shield > 0 || (!this.isPlayer && m.enemyShieldT > 0);
    if (this.isPlayer) this.visual.visible = this.invuln <= 0 || fmod(this.invuln, 0.2) < 0.12;
    let em = [0, 0, 0];
    if (this.flashT > 0) em = [1, 1, 1];
    else if (this.carrier) em = fmod(now, 0.3) < 0.15 ? [1, 0.15, 0.15] : em;
    else if (m.freezeT > 0 && !this.isPlayer) em = [0.35, 0.55, 0.8];
    else if (this.isPlayer && m.playerFreezeT > 0) em = [0.35, 0.55, 0.8];
    this.hullMat.emissive.copy(col(...em));
    if (this.kind === "stealth") {
      let want = 0.07;
      if (this.revealT > 0 || m.nearestPlayerDist(this.pos) < 2.5) want = 1;
      this.alpha += (want - this.alpha) * Math.min(1, 6 * dt);
      for (const mt of this.mats) mt.opacity = this.alpha;
    }
  }

  /** Physics step called by the game: gravity, floor snapping. */
  applyGravity(dt, ground) {
    if (this.pos.y > ground + 0.001) {
      if (this.onFloor && this.pos.y - ground < 0.3) {
        this.pos.y = ground; // snap down slopes
      } else {
        this.onFloor = false;
        this.vel.y -= GRAVITY * dt;
        this.pos.y += this.vel.y * dt;
        if (this.pos.y <= ground) {
          this.pos.y = ground;
          this.vel.y = 0;
          this.onFloor = true;
        }
      }
    } else {
      this.pos.y = ground;
      this.vel.y = 0;
      this.onFloor = true;
    }
  }
}
