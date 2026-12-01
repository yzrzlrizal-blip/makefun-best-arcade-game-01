// VOID HARVEST — the entry point the browser loads. One job: wire the
// canvas, the input, the sound and the world together, run the frame loop,
// and answer the state machine's keys. With ?shot=<name> in the URL it
// stages one deterministic picture instead and renders it once.
import { VIEW_H, VIEW_W } from './config.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { World } from './world.js';
import { render } from './render.js';
import { liveRng } from './random.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;

if (shotName) {
  // Staged screenshot: one fixed frame, no loop, no sound, no input.
  const world = stageShot(shotName, shotSeed);
  render(ctx, world, world.time);
} else {
  const input = new Input(canvas);
  const sfx = new Sfx();
  const world = new World(liveRng, sfx);

  // A handle for play-testing: window.VOID_HARVEST exposes the live world.
  window.VOID_HARVEST = { world, input, sfx };

  // Clicking the title or the game-over screen starts a run, too.
  canvas.addEventListener('mousedown', () => {
    sfx.ensure();
    if (world.state === 'title') world.startGame();
    else if (world.state === 'over' && world.gameOverT > 0.8) world.startGame();
  });

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (input.wasPressed('Enter', ' ')) {
      sfx.ensure();
      if (world.state === 'title') {
        sfx.click();
        world.startGame();
      } else if (world.state === 'over' && world.gameOverT > 0.8) {
        sfx.click();
        world.startGame();
      }
    }
    if (input.wasPressed('p', 'P')) {
      sfx.ensure();
      world.togglePause();
    }
    if (input.wasPressed('m', 'M')) {
      sfx.toggleMute();
    }
    if (input.wasPressed('r', 'R')) {
      if (world.state === 'playing' || world.state === 'paused' || world.state === 'over') {
        sfx.ensure();
        world.startGame();
      }
    }
    if (input.mouse.down) sfx.ensure();

    world.update(dt, input);
    render(ctx, world, world.time);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
