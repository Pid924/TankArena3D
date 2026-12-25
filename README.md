# Tank Arena 3D

An original top-down 3D tank shooter made with **three.js** (plain JavaScript modules, no build step). It runs in the browser (GitHub Pages), no install needed.
Everything (tanks, walls, effects, textures, icons, sounds) is generated in code from primitive meshes, so the project has no external assets apart from the Noto Sans Thai font and a vendored copy of three.js.

## How to play

Ten levels, 20 enemy tanks each. New enemy types are introduced gradually: tough tanks from level 1, hovercraft from level 5, twin guns from level 6, flamers from level 7 and item thieves only from level 8. Each player can take **3 hits**. Before every level a briefing screen shows which enemies are coming and what they do.
The menu has 1-player and 2-player modes, a start-level picker and four languages (Thai, English, German, Dutch) picked with flag buttons.

| | Player 1 | Player 2 |
|---|---|---|
| Move | WASD | Arrow keys |
| Fire | Space / J | Enter / Right Ctrl / Numpad 0 |
| Gamepad | first pad | second pad |

In 1-player mode both key sets control the same tank, and on touch screens you drag on the left half to move and hold the right half to fire.
Every item affects both players.

### Terrain
| Tile | Effect |
|---|---|
| Brick | Breaks after 2 hits (1 hit at weapon level 3) |
| Steel | Only breakable at weapon level 3 |
| Water | Blocks tanks (bullets fly over). With the amphibious item you can escape across it |
| Bush | Hides you: enemies cannot target you |
| Ice | Slippery, hard to stop |
| High ground + ramps | Bullets from below hit the cliff; you can shoot down from above |

### Enemies
| Enemy | Ability |
|---|---|
| Scout (grey) | Drives around and shoots |
| Racer (orange) | Very fast, fast bullets |
| Bulwark (purple) | Slow, 4 HP |
| Mortar (brown) | Lobs shells over walls at your position (red circle) |
| Ghost (dark blue) | Nearly invisible and hidden from the minimap; shows up when close or when it fires |
| Hovercraft (teal) | Crosses water |
| Mine Layer (olive) | Drops visible landmines that last 8 s; driving over one costs 1 HP |
| Twin Gun (steel blue) | Fires forward and backward at the same time |
| Flamer (red) | Switches a flamethrower on and off at random; the fireball one cell in front hurts you |
| Thief (pink) | Drives to items and steals them; a stolen item has the opposite effect on you |

Tanks #3, 7, 11, 15 and 19 flash red and drop an item when hit. Later tanks in each wave have more HP (+1 from #8, +2 from #15, +1 more from level 5 and +2 from level 9).

### Items
| Icon | Item | If a thief steals it |
|---|---|---|
| Gold star | Weapon upgrade: Lv1 faster shots, Lv2 two shots, Lv3 breaks steel | Weapon level -1 |
| Blue shield | Shield 10 s | Enemies shielded 8 s |
| Red heart | +1 HP (max 5) | Every enemy +1 HP |
| Snowflake | Enemies frozen 8 s | You are frozen 3 s |
| Bomb | Destroys all enemies on the field | The blast hits you |
| Tank on waves | Drive across water 15 s | Enemies cross water 12 s |
| Flame | Flamethrower 7 s: a fireball one cell in front burns enemies (you can still shoot) | All enemies get flamethrowers 7 s |
| Lightning | Speed boost 10 s | Enemies faster 10 s |
| Hourglass | Enemies slowed 10 s | You are slowed 6 s |

## Human or CPU players

On the title screen, **Player 1** can be HUMAN or CPU and **Player 2** can be OFF,
HUMAN or CPU (the choice is remembered). A CPU tank finds a path to the nearest
enemy or item, shoots through brick walls, fires at enemies lined up on its row or
column, and shoots down enemy bullets flying at it. When only one human plays,
both key sets and touch control that human's tank. With no human players the game
runs as a demo: press any key or click to go back to the menu.
Headless check: `node tests/run.cjs demo <level index> <seconds>`.

## Bullets

A player bullet and an enemy bullet that meet cancel each other out, so you can
shoot back at incoming fire.

## Sound

All sound effects and jingles are synthesized in code at startup (`scripts/sfx.gd`), so there are no audio files. Press **M** (or the speaker button on the title screen) to turn sound on or off; the choice is remembered.

## Development

```
python3 -m http.server 8000      # then open http://localhost:8000
npm install && npx playwright install chromium
npm test                         # gameplay smoke test in headless Chromium
node tests/run.cjs demo 0 90     # let the CPU play level 1 for 90 s
```

| File | What it does |
|---|---|
| `js/main.js` | Game manager: levels, physics, items, menus, HUD, minimap, camera |
| `js/tank.js` | Player/enemy tanks, enemy AI and the CPU player |
| `js/levels.js` | The 10 maps and enemy lists |
| `js/i18n.js` | All text in Thai, English, German and Dutch |
| `js/icons.js`, `js/sfx.js` | Procedural item icons/flags and synthesized sounds |
| `vendor/three.module.min.js` | three.js r170 |

## Versions

The version shown at the bottom of the title screen comes from `js/version.js`
(bump `VERSION` for each release); the deploy adds the commit id, e.g. `v2.1.0 (a1b2c3d)`.
1.x were the Godot builds, 2.0 the move to three.js, 2.1 adds the version number and the island fix.

## Deployment

`.github/workflows/deploy.yml` runs the smoke test on every push to `main` and publishes
the static files to GitHub Pages. Repository Settings → Pages → Source should be "GitHub Actions".
