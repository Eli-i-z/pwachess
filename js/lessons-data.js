// The lessons path: units of short lessons, unlocked in order.
// Step types:
//   info  - text (and a position to look at); tap Next.
//   stars - move the one piece around the board to collect every star. The other side never moves.
//   move  - play the moves in `solution` (UCI). Replies in between are played for the other side.
//           With goal 'mate', any checkmating move also counts on the last move. `accept` lists other
//           first moves that also count. `trap` marks a line where the reply is a mistake on purpose.
//   quiz  - a question about the position, with `options` [{ text, ok, why }]; exactly one is ok.
// Positions for stars steps have only the pieces you need (a lone king keeps the rules happy).

import { INTERMEDIATE } from './lessons-tier2.js';
import { ADVANCED } from './lessons-tier3.js';

const BEGINNER = [
  {
    id: 'pieces', title: 'How the pieces move',
    lessons: [
      {
        id: 'rook', title: 'The rook', blurb: 'Straight lines, as far as you like.',
        steps: [
          { type: 'info', text: 'The rook moves in straight lines: up, down, left or right, as many squares as it likes. It can\'t jump over pieces.', fen: '8/8/8/8/3R4/8/8/7K w - - 0 1', arrows: [['d4', 'd8'], ['d4', 'a4'], ['d4', 'h4'], ['d4', 'd1']] },
          { type: 'stars', text: 'Collect all the stars with the rook.', fen: '8/8/8/8/8/8/8/R6K w - - 0 1', stars: ['a6', 'f6', 'f2'] },
          { type: 'stars', text: 'Now around the corner. Collect every star.', fen: '8/8/8/8/8/8/8/2R4K w - - 0 1', stars: ['c7', 'h7', 'h5', 'b5'] },
        ],
      },
      {
        id: 'bishop', title: 'The bishop', blurb: 'Diagonals only, and always one colour.',
        steps: [
          { type: 'info', text: 'The bishop moves diagonally, as far as it likes. A bishop that starts on a light square stays on light squares all game.', fen: '8/8/8/8/3B4/8/8/7K w - - 0 1', arrows: [['d4', 'h8'], ['d4', 'a7'], ['d4', 'a1'], ['d4', 'g1']] },
          { type: 'stars', text: 'Collect all the stars with the bishop.', fen: '8/8/8/8/8/8/8/2B4K w - - 0 1', stars: ['e3', 'b6', 'd8'] },
          { type: 'stars', text: 'A few more. Plan your route.', fen: '8/8/8/8/8/8/8/5B1K w - - 0 1', stars: ['a6', 'c8', 'h3', 'e6'] },
        ],
      },
      {
        id: 'queen', title: 'The queen', blurb: 'Rook and bishop in one.',
        steps: [
          { type: 'info', text: 'The queen moves like a rook and a bishop together: straight or diagonal, as far as she likes. She is your strongest piece.', fen: '8/8/8/8/3Q4/8/8/7K w - - 0 1', arrows: [['d4', 'd8'], ['d4', 'h8'], ['d4', 'h4'], ['d4', 'g1'], ['d4', 'd1'], ['d4', 'a1'], ['d4', 'a4'], ['d4', 'a7']] },
          { type: 'stars', text: 'Collect all the stars with the queen.', fen: '8/8/8/8/8/8/8/3Q3K w - - 0 1', stars: ['d6', 'g3', 'b3', 'b8'] },
        ],
      },
      {
        id: 'knight', title: 'The knight', blurb: 'An L-shape, and it jumps.',
        steps: [
          { type: 'info', text: 'The knight moves in an L: two squares one way, then one square to the side. It is the only piece that can jump over others.', fen: '8/8/8/8/3N4/8/8/7K w - - 0 1', marks: ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'] },
          { type: 'stars', text: 'Hop to every star with the knight.', fen: '8/8/8/8/8/8/8/1N5K w - - 0 1', stars: ['c3', 'e4', 'f6'] },
          { type: 'stars', text: 'Trickier. Each star can take a few hops.', fen: '8/8/8/8/8/8/8/6NK w - - 0 1', stars: ['f3', 'd4', 'b5', 'd6'] },
        ],
      },
      {
        id: 'king', title: 'The king', blurb: 'One square at a time. Keep him safe.',
        steps: [
          { type: 'info', text: 'The king moves one square in any direction. He is the most important piece: if he is trapped in check, the game is lost.', fen: '8/8/8/8/3K4/8/8/8 w - - 0 1', marks: ['c3', 'c4', 'c5', 'd3', 'd5', 'e3', 'e4', 'e5'] },
          { type: 'stars', text: 'Walk the king to every star.', fen: '8/8/8/8/8/8/8/4K3 w - - 0 1', stars: ['e3', 'g4', 'f6'] },
        ],
      },
      {
        id: 'pawn', title: 'The pawn', blurb: 'Forward only, captures diagonally.',
        steps: [
          { type: 'info', text: 'Pawns move straight forward one square. On their first move they may go two. They capture one square diagonally forward, and never move backwards.', fen: '8/8/8/3p4/4P3/8/8/7K w - - 0 1', arrows: [['e4', 'e5'], ['e4', 'd5']] },
          { type: 'stars', text: 'March the pawn up the board. Try the two-square first move.', fen: '8/8/8/8/8/8/3P4/7K w - - 0 1', stars: ['d4', 'd6'] },
          { type: 'info', text: 'A pawn that reaches the last rank promotes: it turns into a queen, rook, bishop or knight. Almost always pick a queen.', fen: '8/3P4/8/8/8/8/8/7K w - - 0 1', arrows: [['d7', 'd8']] },
          { type: 'move', text: 'Push the pawn to the last rank and make a queen.', fen: '7k/3P4/8/8/8/8/8/K7 w - - 0 1', solution: ['d7d8q'], done: 'A new queen!' },
        ],
      },
    ],
  },
  {
    id: 'rules', title: 'Special rules',
    lessons: [
      {
        id: 'capture', title: 'Capturing', blurb: 'Take pieces by landing on them.',
        steps: [
          { type: 'info', text: 'You capture by moving onto a square with an enemy piece. It leaves the board. Look for pieces that nobody defends.', fen: '4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', arrows: [['d1', 'd5']] },
          { type: 'move', text: 'The black knight is undefended. Take it.', fen: '4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', solution: ['d1d5'], done: 'A free knight.' },
          { type: 'move', text: 'Which piece is free here? Take it with the bishop.', fen: '4k3/8/5r2/8/3B4/8/8/4K3 w - - 0 1', solution: ['d4f6'], done: 'Bishops capture diagonally, just as they move.' },
        ],
      },
      {
        id: 'check', title: 'Check', blurb: 'Three ways to get out of it.',
        steps: [
          { type: 'info', text: 'When the king is attacked, he is in check, and you must get out of it. You can move the king, block the attack, or capture the attacker.', fen: '4k3/8/8/8/8/8/8/4R1K1 b - - 0 1', arrows: [['e1', 'e8']] },
          { type: 'move', text: 'Your king is in check from the rook. Capture the rook with your bishop.', fen: '6k1/8/8/4r3/8/2B5/8/4K3 w - - 0 1', solution: ['c3e5'], done: 'Capturing the attacker is often best.' },
          { type: 'move', text: 'Check from the bishop. Block it with your knight.', fen: '4k3/8/8/8/1b6/8/8/1N2K3 w - - 0 1', solution: ['b1d2'], accept: ['b1c3'], done: 'The knight blocks the bishop\'s line.' },
        ],
      },
      {
        id: 'castling', title: 'Castling', blurb: 'Tuck the king away safely.',
        steps: [
          { type: 'info', text: 'Castling moves the king two squares toward a rook, and the rook jumps to the other side of him. You may castle only if neither has moved, the squares between are empty, and the king is not in check or passing through check.', fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', arrows: [['e1', 'g1'], ['e1', 'c1']] },
          { type: 'move', text: 'Castle kingside: drag your king two squares to the right.', fen: 'r3k2r/pppq1ppp/2npbn2/4p3/2B1P3/2NP1N2/PPPQ1PPP/R3K2R w KQkq - 0 1', solution: ['e1g1'], done: 'Safe behind the pawns.' },
          { type: 'move', text: 'Now castle queenside: king two squares to the left.', fen: 'r3k2r/pppq1ppp/2npbn2/4p3/2B1P3/2NP1N2/PPPQ1PPP/R3K2R w KQkq - 0 1', solution: ['e1c1'], done: 'The rook lands on d1.' },
        ],
      },
      {
        id: 'enpassant', title: 'En passant', blurb: 'The strange pawn capture.',
        steps: [
          { type: 'info', text: 'If a pawn moves two squares and lands right beside your pawn, you may capture it as if it had moved only one. You must do it straight away, or the chance is gone.', fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', arrows: [['e5', 'd6']] },
          { type: 'move', text: 'Black just played d7 to d5. Capture it en passant.', fen: 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3', solution: ['e5d6'], done: 'The d5 pawn disappears.' },
        ],
      },
      {
        id: 'draws', title: 'Stalemate', blurb: 'No legal moves but not in check.',
        steps: [
          { type: 'info', text: 'If the side to move has no legal moves and is not in check, it is stalemate, and the game is a draw. Here Black has no moves at all. Be careful when you are winning!', fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', marks: ['h8'] },
          { type: 'move', text: 'Don\'t stalemate! Find the checkmate instead.', fen: '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1', goal: 'mate', solution: ['f1f8'], done: 'Checkmate, not stalemate.' },
        ],
      },
    ],
  },
  {
    id: 'mates', title: 'Checkmate patterns',
    lessons: [
      {
        id: 'backrank', title: 'Back rank mate', blurb: 'Trapped behind its own pawns.',
        steps: [
          { type: 'info', text: 'A king stuck behind its own pawns can be mated by a rook or queen on the back rank.', fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', arrows: [['a1', 'a8']] },
          { type: 'move', text: 'Mate in one.', fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', goal: 'mate', solution: ['a1a8'], done: 'Back rank mate.' },
          { type: 'move', text: 'Mate in one again, with the queen.', fen: '3r2k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', goal: 'mate', solution: ['d1d8'], done: 'The rook couldn\'t defend in time.' },
        ],
      },
      {
        id: 'queenmate', title: 'Queen and king', blurb: 'The kiss of death.',
        steps: [
          { type: 'info', text: 'A queen right next to the enemy king, protected by your own king, is checkmate.', fen: '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1', marks: ['g7'] },
          { type: 'move', text: 'Mate in one.', fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1', goal: 'mate', solution: ['g1g7'], done: 'The king defends the queen.' },
          { type: 'move', text: 'Mate in one on the edge.', fen: '8/8/8/8/8/k7/2K5/1Q6 w - - 0 1', goal: 'mate', solution: ['b1b3'], done: 'Another kiss of death.' },
        ],
      },
      {
        id: 'ladder', title: 'Two rook ladder', blurb: 'Climb up the board.',
        steps: [
          { type: 'info', text: 'Two rooks can push a king to the edge: one rook cuts off a rank, the other gives check on the next one.', fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1', arrows: [['b1', 'b8']] },
          { type: 'move', text: 'Mate in one with the rooks.', fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1', goal: 'mate', solution: ['b1b8'], done: 'The ladder is complete.' },
        ],
      },
      {
        id: 'smothered', title: 'Smothered mate', blurb: 'The knight\'s favourite trick.',
        steps: [
          { type: 'info', text: 'When the king is boxed in by his own pieces, a single knight can give checkmate.', fen: '6rk/5Npp/8/8/8/8/8/6K1 b - - 0 1', marks: ['f7'] },
          { type: 'move', text: 'Mate in one with the knight.', fen: '6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1', goal: 'mate', solution: ['h6f7'], done: 'Smothered!' },
        ],
      },
      {
        id: 'scholar', title: 'Scholar\'s mate', blurb: 'Watch out for f7.',
        steps: [
          { type: 'info', text: 'Early in the game, the f7 square (f2 for White) is defended only by the king. Queen and bishop together can strike there.', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', arrows: [['h5', 'f7'], ['c4', 'f7']] },
          { type: 'move', text: 'Black forgot to defend. Mate in one.', fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4', goal: 'mate', solution: ['h5f7'], done: 'Now you know to defend f7 yourself.' },
        ],
      },
    ],
  },
  {
    id: 'tactics', title: 'Tactics',
    lessons: [
      {
        id: 'fork', title: 'Forks', blurb: 'Attack two things at once.',
        steps: [
          { type: 'info', text: 'A fork attacks two pieces at the same time. The opponent can only save one. Knights are great at forks.', fen: '6k1/3q1p1p/5N2/8/8/8/5PPP/6K1 b - - 0 1', arrows: [['f6', 'g8'], ['f6', 'd7']] },
          { type: 'move', text: 'Fork the king and queen.', fen: '6k1/3q1p1p/8/8/4N3/8/5PPP/6K1 w - - 0 1', solution: ['e4f6', 'g8g7', 'f6d7'], done: 'Check first, then take the queen.' },
          { type: 'move', text: 'A pawn can fork too. Attack both pieces.', fen: '4k3/8/8/2n1r3/8/3P4/8/6K1 w - - 0 1', solution: ['d3d4'], done: 'One of them will fall.' },
        ],
      },
      {
        id: 'pin', title: 'Pins', blurb: 'Stuck in front of something bigger.',
        steps: [
          { type: 'info', text: 'A pin attacks a piece that can\'t move away without exposing a more valuable piece behind it, often the king.', fen: '4k3/8/8/4q3/8/8/3K4/4R3 b - - 0 1', arrows: [['e1', 'e8']] },
          { type: 'move', text: 'Pin the queen to the king.', fen: '4k3/8/8/4q3/8/8/3K4/R7 w - - 0 1', solution: ['a1e1'], done: 'The queen can\'t step aside, so you win her for the rook.' },
        ],
      },
      {
        id: 'skewer', title: 'Skewers', blurb: 'A pin the other way round.',
        steps: [
          { type: 'info', text: 'A skewer attacks a valuable piece, and when it moves, you take the piece behind it.', fen: 'q3k2R/8/8/8/8/8/8/4K3 b - - 0 1', arrows: [['h8', 'a8']] },
          { type: 'move', text: 'Skewer the king and queen.', fen: 'q3k3/8/8/8/8/8/8/4K2R w - - 0 1', solution: ['h1h8', 'e8d7', 'h8a8'], done: 'Check, then the queen.' },
        ],
      },
      {
        id: 'discovered', title: 'Discovered attacks', blurb: 'Move one piece, attack with another.',
        steps: [
          { type: 'info', text: 'When a piece moves out of the way, the piece behind it can attack. If that attack is a check, the piece that moved can do almost anything.', fen: '4k3/8/8/2q5/4N3/8/8/4RK2 w - - 0 1', arrows: [['e1', 'e8']] },
          { type: 'move', text: 'Move the knight to uncover check, and grab something big.', fen: '4k3/8/8/2q5/4N3/8/8/4RK2 w - - 0 1', solution: ['e4c5'], done: 'Discovered check wins the queen.' },
        ],
      },
    ],
  },
  {
    id: 'endgames', title: 'Endgame basics',
    lessons: [
      {
        id: 'promote', title: 'Race to promote', blurb: 'Count the squares.',
        steps: [
          { type: 'info', text: 'In the endgame, pawns become powerful. Count: can your pawn reach the last rank before the enemy king catches it? The square rule helps: if the king can step into the pawn\'s square, it catches it.', fen: '8/8/8/8/1k6/8/6P1/6K1 w - - 0 1', arrows: [['g2', 'g8']] },
          { type: 'move', text: 'Win the race: push the pawn two squares first, then keep going and promote.', fen: '8/8/8/8/k7/8/6P1/6K1 w - - 0 1', solution: ['g2g4', 'a4b5', 'g4g5', 'b5c6', 'g5g6', 'c6d7', 'g6g7', 'd7e7', 'g7g8q'], done: 'The king was one step too slow.' },
        ],
      },
      {
        id: 'rookmate', title: 'King and rook', blurb: 'Mate with the edge.',
        steps: [
          { type: 'info', text: 'With king and rook, push the enemy king to the edge. Your king stands opposite it and the rook gives check along the edge.', fen: '4k3/8/4K3/8/8/8/8/R7 w - - 0 1', arrows: [['a1', 'a8']] },
          { type: 'move', text: 'Mate in one.', fen: '4k3/8/4K3/8/8/8/8/R7 w - - 0 1', goal: 'mate', solution: ['a1a8'], done: 'King opposite king, rook on the edge.' },
        ],
      },
    ],
  },
];

// Three tiers, each its own path. The first lesson of every tier is open, so stronger players can start
// higher up; inside a tier, each lesson unlocks the next.
export const TIERS = [
  { id: 'beginner', title: 'Beginner', blurb: 'How the pieces move, the special rules, first mates and tactics.', units: BEGINNER },
  { id: 'intermediate', title: 'Intermediate', blurb: 'Winning material, more mating patterns, endgame rules and opening play.', units: INTERMEDIATE },
  { id: 'advanced', title: 'Advanced', blurb: 'Deeper tactics, attacking the king, theoretical endgames and positional ideas.', units: ADVANCED },
];

export const UNITS = TIERS.flatMap((t) => t.units.map((u) => ({ ...u, tier: t.id })));
export const LESSONS = TIERS.flatMap((t) => t.units.flatMap((u) => u.lessons.map((l) => ({ ...l, unit: u.id, tier: t.id }))));
export const tierById = (id) => TIERS.find((t) => t.id === id);
export const tierLessons = (id) => LESSONS.filter((l) => l.tier === id);
export const lessonById = (id) => LESSONS.find((l) => l.id === id);
