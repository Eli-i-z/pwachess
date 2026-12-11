// Endgame practice positions, played against the strongest-but-one bot.
export const ENDGAMES = [
  { id: 'kqk', name: 'Queen checkmate', fen: '8/8/8/4k3/8/8/8/4K2Q w - - 0 1', goal: 'win', goalText: 'checkmate with king and queen', tip: 'Use the queen to box the king in, a knight’s move away, then bring your king up. Watch for stalemate!' },
  { id: 'krk', name: 'Rook checkmate', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', goal: 'win', goalText: 'checkmate with king and rook', tip: 'Cut the king off with the rook, walk your king in front of it, and shrink the box.' },
  { id: 'k2r', name: 'Two-rook ladder', fen: '8/8/3k4/8/8/8/8/R3K2R w - - 0 1', goal: 'win', goalText: 'checkmate with two rooks', tip: 'The rooks take turns checking, one rank at a time, like climbing a ladder.' },
  { id: 'kpk', name: 'King and pawn', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', goal: 'win', goalText: 'promote the pawn and win', tip: 'Keep your king in front of the pawn and use the opposition.' },
  { id: 'qvp', name: 'Queen vs pawn', fen: '8/8/8/8/8/1K6/3pk3/7Q w - - 0 1', goal: 'win', goalText: 'stop the pawn and win', tip: 'Check and pin to force the king in front of its own pawn, then step closer with your king.' },
  { id: 'lucena', name: 'Lucena position', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', goal: 'win', goalText: 'promote the pawn and win', tip: 'Drive the black king away with a check, then “build a bridge” with your rook on the fourth rank.' },
  { id: 'kbbk', name: 'Two bishops checkmate', fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1', goal: 'win', goalText: 'checkmate with two bishops', tip: 'Bishops side by side make a wall. Push the king to a corner, then mate with all three pieces working together.' },
];
