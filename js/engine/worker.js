// Runs the engine off the main thread so the board stays responsive.
import { Engine } from './engine.js';

const engine = new Engine();
self.onmessage = (e) => {
  const { id, type, fen, moves, opts } = e.data;
  try {
    engine.setPosition(fen, moves || []);
    let result = null;
    if (type === 'best') result = engine.bestMove(opts);
    else if (type === 'scores') result = engine.scoreMoves(opts);
    else if (type === 'newGame') engine.newGame();
    self.postMessage({ id, result });
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) });
  }
};
