import './style.css';
import { OrbitSlingshotGame } from './game';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
if (!canvas) {
  throw new Error('Missing #game-canvas element');
}

new OrbitSlingshotGame(canvas);
