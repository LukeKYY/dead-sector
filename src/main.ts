import './style.css';
import { Input } from './core/input';
import { World } from './game/world';
import { Renderer } from './render/renderer';

const canvas = document.getElementById('game') as HTMLCanvasElement | null;
if (!canvas) throw new Error('找不到 #game 画布');

const renderer = new Renderer(canvas);
const input = new Input(canvas);
const world = new World();

let last = performance.now();

function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  renderer.resize();
  world.setViewport(renderer.width, renderer.height);
  world.update(dt, input);
  renderer.render(world, input);
  input.endFrame();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

const boot = document.getElementById('boot');
if (boot) {
  boot.classList.add('hidden');
  window.setTimeout(() => boot.remove(), 500);
}
