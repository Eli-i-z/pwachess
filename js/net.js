// WebRTC data channel between the two iPads, found by the 4-digit code.
import { PEER_OPTIONS, ID_PREFIX } from './config.js';

const BEAT = 1500;
const DEAD = 6000;

// Wraps a DataConnection with a heartbeat, since iPadOS can drop it silently.
function link(conn, { onMessage, onClose }) {
  let lastSeen = Date.now();
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    conn.close();
    onClose(lastSeen);
  };
  const send = (msg) => { if (!closed && conn.open) conn.send(msg); };
  const timer = setInterval(() => {
    if (Date.now() - lastSeen > DEAD) close();
    else send({ t: 'ping' });
  }, BEAT);
  conn.on('data', (msg) => {
    lastSeen = Date.now();
    if (msg && msg.t !== 'ping') onMessage(msg);
  });
  conn.on('close', close);
  conn.on('error', close);
  return { send, close };
}

const newPeer = (id) => (id ? new window.Peer(id, PEER_OPTIONS) : new window.Peer(PEER_OPTIONS));

// Host: claim the code and wait. `accept(token)` decides who may take the other seat.
export function host(code, { onReady, onGuest, onMessage, onClose, onError, accept }) {
  let guest = null;
  let stopped = false;
  let retry = null;
  const peer = newPeer(ID_PREFIX + code);

  peer.on('open', onReady);
  peer.on('connection', (conn) => {
    conn.on('open', () => {
      if (!accept(conn.metadata?.token)) {
        // Answer the guest's hello, so the reply can't arrive before it is listening.
        conn.on('data', () => conn.send({ t: 'full' }));
        setTimeout(() => conn.close(), 5000);
        return;
      }
      guest?.close();
      const l = link(conn, {
        onMessage,
        onClose: (seen) => { if (guest === l) { guest = null; onClose(seen); } },
      });
      guest = l;
      onGuest();
    });
  });
  peer.on('disconnected', () => {
    clearTimeout(retry);
    retry = setTimeout(() => { if (!stopped && !peer.destroyed) peer.reconnect(); }, 2000);
  });
  peer.on('error', (e) => onError(e.type));

  return {
    send: (m) => guest?.send(m),
    stop() { stopped = true; clearTimeout(retry); guest = null; peer.destroy(); },
  };
}

// Guest: connect to the code, and keep retrying after drops until stopped.
export function join(code, token, { onStage, onOpen, onMessage, onClose, onError }) {
  let peer = null;
  let conn = null;
  let stopped = false;
  let everConnected = false;
  let timer = null;

  const retry = (reason) => {
    if (stopped) return;
    clearTimeout(timer);
    conn = null;
    peer?.destroy();
    peer = null;
    if (!everConnected) { stopped = true; onError(reason); return; }
    timer = setTimeout(attempt, 2000);
  };

  function attempt() {
    const p = (peer = newPeer());
    timer = setTimeout(() => retry('timeout'), 12000);
    p.on('open', () => {
      onStage?.('service');
      const c = p.connect(ID_PREFIX + code, { reliable: true, metadata: { token } });
      c.on('open', () => {
        clearTimeout(timer);
        everConnected = true;
        conn = link(c, {
          onMessage,
          onClose: () => { if (!stopped && peer === p) { onClose(); retry(); } },
        });
        onOpen();
      });
    });
    p.on('error', (e) => { if (peer === p) { if (conn) conn.close(); else retry(e.type); } });
  }

  attempt();
  return {
    send: (m) => conn?.send(m),
    stop() { stopped = true; clearTimeout(timer); conn?.close(); peer?.destroy(); },
  };
}
