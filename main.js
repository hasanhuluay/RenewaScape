import { Game } from './core/Game.js';

const game = new Game();
game.start();

// Expose game to window for debugging
window.game = game;
