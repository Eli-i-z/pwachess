// Promise API for the engine. Uses a module worker, or the main thread where workers fail.
// Each client has its own worker, so analysis (eval bar, review) never waits behind a bot's move.
function createEngine() {
  let worker = null; // null = not tried, false = unavailable
  let local = null;
  let seq = 0;
  const pending = new Map();

  function startWorker() {
    if (worker !== null) return worker;
    try {
      if (typeof Worker === 'undefined') throw new Error('no workers');
      worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = (e) => {
        const p = pending.get(e.data.id);
        if (!p) return;
        pending.delete(e.data.id);
        if (e.data.error) p.reject(new Error(e.data.error)); else p.resolve(e.data.result);
      };
      worker.onerror = () => {
        // Module workers are missing on some older browsers: redo the work on the main thread.
        worker?.terminate?.();
        worker = false;
        const waiting = [...pending.values()];
        pending.clear();
        for (const p of waiting) runLocal(p.msg).then(p.resolve, p.reject);
      };
    } catch {
      worker = false;
    }
    return worker;
  }

  async function runLocal({ type, fen, moves, opts }) {
    if (!local) {
      const { Engine } = await import('./engine.js');
      local = new Engine();
    }
    await new Promise((r) => setTimeout(r, 0)); // let the screen update first
    local.setPosition(fen, moves || []);
    if (type === 'best') return local.bestMove(opts);
    if (type === 'scores') return local.scoreMoves(opts);
    if (type === 'newGame') local.newGame();
    return null;
  }

  function ask(type, fen, moves, opts) {
    const msg = { id: ++seq, type, fen, moves, opts };
    const w = startWorker();
    if (!w) return runLocal(msg);
    return new Promise((resolve, reject) => {
      pending.set(msg.id, { resolve, reject, msg });
      w.postMessage(msg);
    });
  }

  return {
    best: (fen, opts = {}, moves = []) => ask('best', fen, moves, opts),
    scores: (fen, opts = {}, moves = []) => ask('scores', fen, moves, opts),
    newGame: () => ask('newGame', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'),
    // Stop whatever is running (e.g. leaving a game while the bot thinks).
    cancel() {
      if (worker) {
        worker.terminate();
        worker = null;
        for (const p of pending.values()) p.reject(new Error('cancelled'));
        pending.clear();
      }
    },
  };
}

export const engine = createEngine();
// A second engine for analysis: the live eval bar, game review and teaching hints.
export const analyst = createEngine();
export { createEngine };
