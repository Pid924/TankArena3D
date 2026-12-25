// In-page test helpers, loaded by tests/run.cjs. The game runs with ?test, so
// nothing moves until these helpers call game.tick().
import * as THREE from "three";
import { Tank } from "../js/tank.js";

const DT = 1 / 60;

export function runSmoke(g) {
  const errors = [];
  const check = (cond, msg) => {
    console.log((cond ? "ok: " : "FAIL: ") + msg);
    if (!cond) errors.push(msg);
  };
  const godMode = () => g.alivePlayers().forEach((p) => (p.shield = 9999));
  const step = (n) => {
    for (let i = 0; i < n; i++) g.tick(DT);
  };

  check(g.state === "title", "starts on title screen");
  check(/^v\d+\.\d+\.\d+/.test(document.querySelector("#menu-box .version")?.textContent ?? ""), "title shows the version number");
  check(document.querySelectorAll("#menu-box .flag").length === 5, "title has 4 flag buttons and a speaker button");
  g.startGame(2);
  check(g.state === "brief", "briefing screen before the level");
  check(document.querySelectorAll(".brief-cell").length >= 3, "briefing lists the enemy types");
  g.beginLevel();
  check(g.players.length === 2, "two players spawned");
  const [p1, p2] = g.players;
  godMode();
  step(95);

  // a player bullet and an enemy bullet flying at each other cancel out
  const a = g.spawnBullet(p1, new THREE.Vector3(1, 0, 0), 12, 1);
  a.shooter = null;
  a.pos.set(9, 0.4, 8.5);
  const b = g.spawnBullet(p1, new THREE.Vector3(-1, 0, 0), 12, 1);
  b.shooter = null;
  b.fromPlayer = false;
  b.pos.set(12, 0.4, 8.5);
  step(15);
  check(a.dead && b.dead, "player and enemy bullets cancel each other");
  step(85);

  check(g.enemies.length > 0, "enemies spawned");
  for (const t of ["star", "shield", "heart", "freeze", "bomb", "amphibious", "flame", "speed", "slow"]) g.applyItem(t);
  check(p1.weapon === 1 && p2.weapon === 1, "star upgrades both players");
  check(g.speedT > 0 && g.slowT > 0, "speed + slow items active");
  check(g.playerSpeedMult() > 1.5 && g.enemySpeedMult() < 0.5, "speed multipliers applied");
  check(g.kills > 0, "bomb killed enemies");
  g.spawnItemRandom("star");
  check(g.items.length === 1, "item spawned");
  step(60);
  p2.pos.set(g.items[0].node.position.x, 0, g.items[0].node.position.z);
  step(20);
  check(g.items.length === 0 && p1.weapon === 2, "player 2 pickup upgrades player 1 too");
  g.stealItem("star");
  check(p1.weapon === 1, "stolen star downgrades weapon");
  g.stealItem("flame");
  check(g.enemyFlameT > 0, "stolen flamethrower arms the enemies");
  g.enemyFlameT = 0;
  g.spawnMine(15.5, 16.5);
  check(g.mines.length === 1, "mine placed");
  step(20);

  // amphibious: player 1 drives north from land into the river at row 5
  g.applyItem("amphibious");
  p1.pos.set(1.5, 0, 6.5);
  p1.vel.set(0, 0, 0);
  g.input.down.add("KeyW");
  step(17);
  g.input.down.delete("KeyW");
  check(g.cellAt(p1.pos.x, p1.pos.z) === "W", `amphibious tank drives onto water (z=${p1.pos.z.toFixed(2)})`);
  g.amphibiousT = 0;
  step(12);
  check(p1.waterPass, "amphibious stays on while still on water");
  // without the item, water blocks: a tank on land cannot drive in
  p2.pos.set(1.5, 0, 6.5);
  p2.vel.set(0, 0, 0);
  p2.waterPass = false;
  g.input.down.add("ArrowUp");
  step(30);
  g.input.down.delete("ArrowUp");
  check(g.cellAt(p2.pos.x, p2.pos.z) !== "W", "water blocks tanks without the item");
  // the item runs out while on a small island: the tank must still be able to drive off it
  p1.pos.set(1.5, 0, 14.5); // level 1: bush island "WGW"
  p1.vel.set(0, 0, 0);
  p1.waterPass = true;
  g.amphibiousT = 0;
  step(5);
  check(p1.waterPass, "tank on an island keeps floating after the item ends");
  g.input.down.add("KeyW");
  step(60);
  g.input.down.delete("KeyW");
  step(5);
  check(p1.pos.z < 13 && !p1.waterPass, `tank drives off the island back to land (z=${p1.pos.z.toFixed(2)})`);
  // step on the mine with full shield: mine is used up, no damage
  p2.pos.set(15.5, 0, 16.5);
  step(10);
  check(g.mines.length === 0, "mine triggers when driven over");

  g.freezeT = 0;
  g.spawnItemRandom("speed");
  const th = new Tank(g, false, "thief");
  th.pos.set(g.items[0].node.position.x, 0, g.items[0].node.position.z);
  g.levelRoot.add(th.obj);
  g.enemies.push(th);
  step(20);
  check(g.enemyFastT > 0, "thief steals speed item: enemies get faster");

  g.applyItem("flame");
  g.freezeT = 5; // keep the victim still so the check is deterministic
  p2.facing.set(0, 0, -1);
  const vic = new Tank(g, false, "basic");
  vic.pos.set(p2.pos.x, 0, p2.pos.z - 1);
  g.levelRoot.add(vic.obj);
  g.enemies.push(vic);
  step(35);
  check(vic.dead, "player flamethrower burns the enemy in front");

  // bricks break after two normal hits
  const brick = [...g.blocks.keys()].find((k) => g.cell(...k.split(",").map(Number)) === "B");
  const [bx, bz] = brick.split(",").map(Number);
  g.damageBlock(bx, bz, 1);
  check(g.cell(bx, bz) === "B", "brick survives one hit");
  g.damageBlock(bx, bz, 1);
  check(g.cell(bx, bz) === ".", "brick breaks after two hits");

  // clear levels with bombs until level 3
  let frames = 0;
  while (!(g.levelIdx === 2 && g.state === "playing" && g.kills === 0) && frames < 9000) {
    if (g.state === "playing" && frames % 30 === 0) {
      g.applyItem("bomb");
      godMode();
    }
    if (g.state === "brief") {
      g.beginLevel();
      godMode();
    }
    g.tick(DT);
    frames++;
  }
  check(g.levelIdx === 2 && g.state === "playing", `advanced to level 3 (level=${g.levelIdx + 1} state=${g.state})`);

  // ramp: level 3 has a ramp at (8, 11) rising north onto the plateau
  const q1 = g.players[0];
  godMode();
  q1.pos.set(8.5, 0.2, 11.8);
  q1.vel.set(0, 0, 0);
  g.input.down.add("KeyW");
  step(30);
  g.input.down.delete("KeyW");
  check(q1.pos.y > 0.5 && q1.onFloor, `player climbed ramp to high ground (y=${q1.pos.y.toFixed(2)})`);
  // cliffs block: from the low ground beside the plateau you cannot drive up
  q1.pos.set(10.5, 0, 11.5);
  q1.vel.set(0, 0, 0);
  g.input.down.add("KeyW");
  step(30);
  g.input.down.delete("KeyW");
  check(q1.pos.y < 0.1 && q1.pos.z > 10.9, `plateau edge blocks from below (y=${q1.pos.y.toFixed(2)} z=${q1.pos.z.toFixed(2)})`);

  // CPU player drives and fights on its own
  g.loadLevel(0);
  g.startLevel = 0;
  g.startGame(2, true);
  check(g.demo && g.state === "brief", "CPU demo starts with a briefing");
  step(260);
  check(g.state === "playing" && g.players.every((p) => p.isBot), "CPU demo begins the level by itself");
  const start = g.players.map((p) => p.pos.clone());
  step(600);
  check(g.players.some((p, i) => p.dead || p.pos.distanceTo(start[i]) > 1.5), "CPU tanks move");
  g.endDemo();
  check(g.state === "title" && !g.demo, "demo returns to the title");

  for (const l of ["th", "en", "de", "nl"]) {
    g.lang = l;
    check(g.tr("btn_start") !== "btn_start", "translation exists for " + l);
  }
  g.lang = "th";
  return errors;
}

export function runDemo(g, lvl, secs) {
  g.startLevel = lvl;
  g.startGame(2, true);
  for (let f = 1; f <= secs * 60; f++) {
    g.tick(DT);
    if (f % 600 === 0) {
      const hp = g.alivePlayers().map((p) => p.hp);
      console.log(`t=${f / 60}s state=${g.state} level=${g.levelIdx + 1} kills=${g.kills}/${g.total} hp=[${hp}] score=${g.score}`);
    }
    if (g.state === "title") break;
  }
  console.log(`END state=${g.state} level=${g.levelIdx + 1} kills=${g.kills}`);
}

/** Puts the game in a mid-level moment for screenshots. */
export function stageScene(g) {
  g.startLevel = 0;
  g.startGame(2);
  g.beginLevel();
  for (let i = 0; i < 400; i++) g.tick(DT);
  g.spawnItemRandom("star");
  g.applyItem("flame");
  g.spawnMine(12.5, 13.5);
  for (let i = 0; i < 30; i++) g.tick(DT);
  g.render();
}
