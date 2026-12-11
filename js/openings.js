// Common openings as move lists. `side` is the side you practise in the trainer.
export const OPENINGS = [
  { id: 'italian', name: 'Italian Game', side: 'w', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O', idea: 'Develop fast, aim the bishop at f7 and build slowly with c3 and d3.' },
  { id: 'ruy', name: 'Ruy Lopez', side: 'w', moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O', idea: 'Pressure the knight that defends e5, then prepare d4.' },
  { id: 'scotch', name: 'Scotch Game', side: 'w', moves: 'e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5 Qe7 Qe2 Nd5 c4', idea: 'Open the centre straight away with d4.' },
  { id: 'fried', name: 'Fried Liver Attack', side: 'w', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+ Ke6 Nc3', idea: 'Sacrifice a knight on f7 to drag the black king into the open.' },
  { id: 'evans', name: 'Evans Gambit', side: 'w', moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4', idea: 'Give a pawn to win time and build a big centre.' },
  { id: 'fourknights', name: 'Four Knights Game', side: 'w', moves: 'e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O d3 d6', idea: 'Simple, solid development: knights before bishops.' },
  { id: 'kingsgambit', name: "King's Gambit", side: 'w', moves: 'e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5', idea: 'Offer the f-pawn to open the f-file and attack.' },
  { id: 'vienna', name: 'Vienna Game', side: 'w', moves: 'e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4 Nf3', idea: 'Knight to c3 first, then strike with f4.' },
  { id: 'danish', name: 'Danish Gambit', side: 'w', moves: 'e4 e5 d4 exd4 c3 dxc3 Bc4 cxb2 Bxb2', idea: 'Give two pawns for two bishops raking the black king.' },
  { id: 'morra', name: 'Smith-Morra Gambit', side: 'w', moves: 'e4 c5 d4 cxd4 c3 dxc3 Nxc3 Nc6 Nf3 d6 Bc4', idea: 'A pawn for quick development against the Sicilian.' },
  { id: 'closedsicilian', name: 'Closed Sicilian', side: 'w', moves: 'e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6', idea: 'Keep the centre closed and attack on the king side later.' },
  { id: 'qgd', name: "Queen's Gambit Declined", side: 'w', moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6', idea: 'Challenge d5 with c4 and pin the knight with Bg5.' },
  { id: 'qga', name: "Queen's Gambit Accepted", side: 'w', moves: 'd4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5 O-O a6', idea: 'Win the pawn back with the bishop and keep a strong centre.' },
  { id: 'london', name: 'London System', side: 'w', moves: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O', idea: 'The same easy setup against almost anything: d4, Bf4, e3, c3.' },
  { id: 'catalan', name: 'Catalan Opening', side: 'w', moves: 'd4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O dxc4', idea: 'Put the bishop on g2 to press on the long diagonal.' },
  { id: 'trompowsky', name: 'Trompowsky Attack', side: 'w', moves: 'd4 Nf6 Bg5 Ne4 Bf4 c5 f3 Qa5+ c3 Nf6', idea: 'Hit the f6 knight right away and avoid main lines.' },
  { id: 'english', name: 'English Opening', side: 'w', moves: 'c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nb6 Nf3 Nc6', idea: 'A reversed Sicilian: control d5 from the side.' },
  { id: 'reti', name: 'Réti Opening', side: 'w', moves: 'Nf3 d5 c4 e6 g3 Nf6 Bg2 Be7 O-O O-O', idea: 'Attack the centre from a distance instead of occupying it.' },
  { id: 'bird', name: "Bird's Opening", side: 'w', moves: 'f4 d5 Nf3 Nf6 e3 g6 Be2 Bg7 O-O O-O', idea: 'Control e5 with the f-pawn.' },
  { id: 'larsen', name: 'Nimzo-Larsen Attack', side: 'w', moves: 'b3 e5 Bb2 Nc6 e3 d5 Bb5', idea: 'Fianchetto the queen side bishop to hit e5.' },
  { id: 'najdorf', name: 'Sicilian Najdorf', side: 'b', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7 Qd2 O-O', idea: '...a6 keeps pieces off b5 and prepares ...e5 or ...b5.' },
  { id: 'dragon', name: 'Sicilian Dragon', side: 'b', moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O', idea: 'The bishop on g7 breathes fire down the long diagonal.' },
  { id: 'taimanov', name: 'Sicilian Taimanov', side: 'b', moves: 'e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7', idea: 'Flexible development with ...e6, ...Nc6 and ...Qc7.' },
  { id: 'alapin', name: 'Sicilian vs the Alapin', side: 'b', moves: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6', idea: 'Hit e4 with the knight before White builds the centre.' },
  { id: 'frenchadvance', name: 'French Defence: Advance', side: 'b', moves: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6', idea: 'Attack the base of the pawn chain at d4.' },
  { id: 'winawer', name: 'French Defence: Winawer', side: 'b', moves: 'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7', idea: 'Pin the c3 knight and damage White’s pawns.' },
  { id: 'carokann', name: 'Caro-Kann: Classical', side: 'b', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7', idea: 'Get the light bishop out before playing ...e6.' },
  { id: 'carokannadv', name: 'Caro-Kann: Advance', side: 'b', moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5', idea: 'Bishop out first, then break with ...c5.' },
  { id: 'scandi', name: 'Scandinavian Defence', side: 'b', moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6 Bc4 Bf5', idea: 'Take on d5 at once and park the queen safely on a5.' },
  { id: 'pirc', name: 'Pirc Defence', side: 'b', moves: 'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O O-O', idea: 'Let White take the centre, then hit it from the flanks.' },
  { id: 'modern', name: 'Modern Defence', side: 'b', moves: 'e4 g6 d4 Bg7 Nc3 d6', idea: 'Bishop to g7 first, very flexible.' },
  { id: 'alekhine', name: "Alekhine's Defence", side: 'b', moves: 'e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4 Be2 e6', idea: 'Tempt White’s pawns forward, then attack them.' },
  { id: 'petrov', name: "Petrov's Defence", side: 'b', moves: 'e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3', idea: 'Counterattack e4 instead of defending e5. Watch out: 3...Nxe4? loses to Qe2.' },
  { id: 'twoknights', name: 'Two Knights Defence', side: 'b', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6 dxc6 bxc6', idea: 'Against Ng5, play ...d5 and ...Na5 rather than ...Nxd5.' },
  { id: 'philidor', name: 'Philidor Defence', side: 'b', moves: 'e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7 Bc4 Be7', idea: 'Hold e5 with pawns and pieces.' },
  { id: 'kid', name: "King's Indian Defence", side: 'b', moves: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6', idea: 'Castle quickly, then strike back with ...e5.' },
  { id: 'nimzo', name: 'Nimzo-Indian Defence', side: 'b', moves: 'd4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5', idea: 'Pin the knight on c3 so White can’t play e4.' },
  { id: 'qid', name: "Queen's Indian Defence", side: 'b', moves: 'd4 Nf6 c4 e6 Nf3 b6 g3 Ba6 b3 Bb4+ Bd2 Be7', idea: 'Control e4 with the bishop from b7 or a6.' },
  { id: 'grunfeld', name: 'Grünfeld Defence', side: 'b', moves: 'd4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7', idea: 'Let White build a centre, then knock it down.' },
  { id: 'slav', name: 'Slav Defence', side: 'b', moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5', idea: 'Support d5 with ...c6 and keep the bishop free.' },
  { id: 'dutch', name: 'Dutch Defence', side: 'b', moves: 'd4 f5 g3 Nf6 Bg2 e6 Nf3 Be7 O-O O-O c4 d6', idea: 'Grab e4 with the f-pawn and attack on the king side.' },
  { id: 'benoni', name: 'Modern Benoni', side: 'b', moves: 'd4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6 e4 g6', idea: 'Unbalance the pawns and play on the queen side.' },
  { id: 'budapest', name: 'Budapest Gambit', side: 'b', moves: 'd4 Nf6 c4 e5 dxe5 Ng4 Bf4 Nc6 Nf3 Bb4+', idea: 'A pawn for fast, tricky piece play.' },
];

export const openingById = (id) => OPENINGS.find((o) => o.id === id);

// Broad names for well-known first moves, used until a specific line is reached.
const FAMILIES = [
  ['e4', "King's Pawn Opening"], ['d4', "Queen's Pawn Opening"], ['c4', 'English Opening'], ['Nf3', 'Réti Opening'],
  ['e4 e5', 'Open Game'], ['e4 e5 Nf3 Nc6', 'Open Game'], ['e4 e5 Nf3 Nc6 Bc4', 'Italian Game'],
  ['e4 e5 Nf3 Nc6 Bb5', 'Ruy Lopez'], ['e4 e5 Nf3 Nc6 d4', 'Scotch Game'], ['e4 c5', 'Sicilian Defence'],
  ['e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3', 'Open Sicilian'], ['e4 e6', 'French Defence'], ['e4 c6', 'Caro-Kann Defence'],
  ['e4 d5', 'Scandinavian Defence'], ['d4 d5', 'Closed Game'], ['d4 d5 c4', "Queen's Gambit"],
  ['d4 Nf6', 'Indian Defence'], ['d4 Nf6 c4 g6', 'Indian Defence: g6 setups'], ['d4 Nf6 c4 e6', 'Indian Defence: e6 setups'],
  ['d4 f5', 'Dutch Defence'], ['f4', "Bird's Opening"], ['b3', 'Nimzo-Larsen Attack'],
].map(([moves, name]) => ({ name, line: moves.split(' '), need: moves.split(' ').length }));

const common = (a, b) => { let n = 0; while (n < a.length && n < b.length && a[n] === b[n]) n++; return n; };
const NAMED = OPENINGS.map((o) => {
  const line = o.moves.split(' ');
  const shared = Math.max(0, ...OPENINGS.filter((x) => x !== o).map((x) => common(line, x.moves.split(' '))));
  return { name: o.name, line, need: Math.min(line.length, shared + 1), opening: o };
}).concat(FAMILIES);

// The most specific opening name that the game so far matches.
export function openingFor(history) {
  let best = null;
  for (const c of NAMED) {
    if (history.length < c.need || common(history, c.line) < c.need) continue;
    if (!best || c.need > best.need) best = c;
  }
  return best ? { name: best.name, opening: best.opening || null } : null;
}

// Book moves that continue the game along any listed opening.
export function bookMoves(history) {
  const next = new Set();
  for (const o of OPENINGS) {
    const line = o.moves.split(' ');
    if (line.length <= history.length) continue;
    if (history.every((m, i) => line[i] === m)) next.add(line[history.length]);
  }
  return [...next];
}
