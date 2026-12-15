// Lessons path, tier 2 (Intermediate): winning material, more mating patterns, endgame rules and opening play.
// Step types are described in lessons-data.js. Every move step here was checked with the app's engine:
// your moves are the clear best, and the scripted replies are Black's best defence (or, with `trap`,
// the greedy move the trap is built on).

export const INTERMEDIATE = [
  {
    id: 'material', title: 'Winning material',
    lessons: [
      {
        id: 'count', title: 'Count before you capture', blurb: 'Attackers against defenders.',
        steps: [
          { type: 'info', text: 'Before you capture, count. Add up how many of your pieces attack a target and how many of theirs defend it. More attackers than defenders usually means you can win it.', fen: '4k3/8/2n5/4p3/8/5N2/8/4RK2 w - - 0 1', arrows: [['f3', 'e5'], ['e1', 'e5'], ['c6', 'e5']] },
          {
            type: 'quiz', text: 'Your knight and rook attack e5. Black\'s knight defends it once. Can White win the pawn?', fen: '4k3/8/2n5/4p3/8/5N2/8/4RK2 w - - 0 1',
            options: [
              { text: 'Yes, two attackers beat one defender', ok: true, why: 'Nxe5 Nxe5 Rxe5, and nothing can take back. White is a pawn up.' },
              { text: 'No, it is only a trade', why: 'Count again: after Nxe5 Nxe5, the rook takes back and Black has nothing left to recapture with.' },
            ],
          },
          { type: 'move', text: 'Black\'s rook on d5 is attacked twice and defended once. Start the captures with your least valuable piece.', fen: '4k3/5ppp/4p3/3r4/2B5/8/5PPP/3R2K1 w - - 0 1', solution: ['c4d5'], done: 'Bishop for rook. If ...exd5, Rxd5 wins a pawn as well. Starting with the rook would only have traded rooks.' },
        ],
      },
      {
        id: 'removeguard', title: 'Remove the defender', blurb: 'Take away the piece doing the guarding.',
        steps: [
          { type: 'info', text: 'If a piece has only one defender, capture the defender first. Here the bishop on c6 is the only guard of the knight on d5.', fen: '2r3k1/5pp1/2b4p/1B1n4/8/7P/5PP1/3R2K1 w - - 0 1', arrows: [['b5', 'c6'], ['c6', 'd5']] },
          { type: 'move', text: 'Remove the guard, then win the knight.', fen: '2r3k1/5pp1/2b4p/1B1n4/8/7P/5PP1/3R2K1 w - - 0 1', solution: ['b5c6', 'c8c6', 'd1d5'], done: 'The knight had nobody left to protect it. Your h3 pawn matters too: without that escape square, ...Rc1 would be mate.' },
          { type: 'move', text: 'Only the f6 knight stops Qxh7 mate. Get rid of it.', fen: '3q1rk1/pp3ppp/5n2/6N1/7P/8/PBQ2PP1/6K1 w - - 0 1', solution: ['b2f6', 'g7g6', 'f6d8'], done: 'Taking back on f6 allowed mate, so Black had to block, and the queen fell instead.' },
        ],
      },
      {
        id: 'trapped', title: 'Trap a piece', blurb: 'No safe squares left.',
        steps: [
          { type: 'info', text: 'A piece with no safe squares is trapped, and you can win it at leisure. Bishops that grab an edge pawn are a classic victim.', fen: '6k1/5ppp/8/8/8/8/bPP2PPP/2K5 w - - 0 1', marks: ['a2'], arrows: [['b2', 'b3']] },
          { type: 'move', text: 'Black\'s bishop has just taken on a2. Shut it in.', fen: '6k1/5ppp/8/8/8/8/bPP2PPP/2K5 w - - 0 1', solution: ['b2b3', 'a2b3', 'c2b3'], done: 'Black gave the bishop back for a pawn. If Black waits, Kb2 wins it for nothing.' },
        ],
      },
    ],
  },
  {
    id: 'mates2', title: 'More checkmate patterns',
    lessons: [
      {
        id: 'anastasia', title: 'Anastasia\'s mate', blurb: 'Knight and rook on the edge.',
        steps: [
          { type: 'info', text: 'Anastasia\'s mate: a knight on e7 covers g6 and g8, the king\'s own pawn blocks g7, and a rook or queen mates along the h-file.', fen: 'q7/4N1pk/8/8/8/7R/8/1K6 b - - 0 1', marks: ['g6', 'g8'], arrows: [['h3', 'h7']] },
          { type: 'move', text: 'Mate in one.', fen: 'q7/4N1pk/8/8/8/3R4/8/1K6 w - - 0 1', goal: 'mate', solution: ['d3h3'], done: 'The king has nowhere to go.' },
        ],
      },
      {
        id: 'arabian', title: 'The Arabian mate', blurb: 'Rook and knight in the corner.',
        steps: [
          { type: 'info', text: 'The Arabian mate: a rook next to the cornered king, protected by a knight that also covers g8.', fen: '7k/7R/5N2/8/8/8/6PP/6K1 b - - 0 1', marks: ['g8', 'g7'] },
          { type: 'move', text: 'Mate in one.', fen: '7k/1R6/5N2/8/8/8/6PP/6K1 w - - 0 1', goal: 'mate', solution: ['b7h7'], done: 'Rook and knight working together.' },
        ],
      },
      {
        id: 'boden', title: 'Boden\'s mate', blurb: 'Two bishops cross their lines.',
        steps: [
          { type: 'info', text: 'Boden\'s mate: two bishops on crossing diagonals mate a king that has castled queenside and is boxed in by its own pieces.', fen: '2kr4/p2n4/B1p5/8/5B2/8/8/6K1 b - - 0 1', arrows: [['a6', 'c8'], ['f4', 'b8']] },
          { type: 'move', text: 'Mate in two. Open the b7 square with a queen sacrifice.', fen: '2kr4/pp1n4/2p5/8/5B2/5Q2/8/5BK1 w - - 0 1', goal: 'mate', solution: ['f3c6', 'b7c6', 'f1a6'], done: 'Boden\'s mate: the queen sacrifice was worth it.' },
        ],
      },
      {
        id: 'backrank2', title: 'Back rank in two', blurb: 'Drag the last defender away.',
        steps: [
          { type: 'info', text: 'When one piece guards the back rank alone, sacrifice to pull it away. Here only the rook on d8 holds Black\'s back rank.', fen: '3r2k1/2q2ppp/8/8/8/3Q3P/5PP1/3R2K1 w - - 0 1', arrows: [['d3', 'd8'], ['d1', 'd8']] },
          { type: 'move', text: 'Mate in two.', fen: '3r2k1/2q2ppp/8/8/8/3Q3P/5PP1/3R2K1 w - - 0 1', goal: 'mate', solution: ['d3d8', 'c7d8', 'd1d8'], done: 'The queen\'s sacrifice cleared the way for the rook.' },
        ],
      },
    ],
  },
  {
    id: 'endgames2', title: 'Endgame rules',
    lessons: [
      {
        id: 'square', title: 'The rule of the square', blurb: 'Can the king catch the pawn?',
        steps: [
          { type: 'info', text: 'Draw a square from the pawn to its promotion rank. If the defending king can step inside it, the king catches the pawn. Count the square after the pawn moves when it is the pawn\'s turn.', fen: '8/8/8/8/1P3k2/8/8/7K w - - 0 1', marks: ['b5', 'e5', 'e8', 'b8'] },
          {
            type: 'quiz', text: 'White to move. Can the black king catch the pawn?', fen: '8/8/8/8/1P3k2/8/8/7K w - - 0 1',
            options: [
              { text: 'Yes', ok: true, why: 'After b5 the square runs from b5 to e8. The king steps to e5, inside it, and catches the pawn.' },
              { text: 'No', why: 'After b5 the king steps to e5, which is inside the square from b5 to e8.' },
            ],
          },
          {
            type: 'quiz', text: 'Now the king is one file further away. Can it still catch the pawn?', fen: '8/8/8/8/1P4k1/8/8/7K w - - 0 1',
            options: [
              { text: 'Yes', why: 'After b5 the best the king can do is f5, still outside the square from b5 to e8. The pawn queens.' },
              { text: 'No', ok: true, why: 'Right. After b5 the king can only reach f5, outside the square, so the pawn queens.' },
            ],
          },
        ],
      },
      {
        id: 'opposition', title: 'The opposition', blurb: 'Make the other king give way.',
        steps: [
          { type: 'info', text: 'Kings facing each other with one square between them are in opposition. The side that does not have to move holds the opposition. In king and pawn endings that often decides the game.', fen: '8/8/8/4k3/8/4K3/4P3/8 b - - 0 1', marks: ['e4'] },
          {
            type: 'quiz', text: 'Black to move. Who has the opposition?', fen: '8/8/8/4k3/8/4K3/4P3/8 b - - 0 1',
            options: [
              { text: 'White', ok: true, why: 'Black has to move and give way, so White\'s king can step forward next.' },
              { text: 'Black', why: 'The side that must move loses the opposition. Here that is Black.' },
            ],
          },
          { type: 'move', text: 'White to move. Take the opposition.', fen: '8/8/8/4k3/8/3K4/4P3/8 w - - 0 1', solution: ['d3e3'], done: 'Now Black must step aside, and your king walks forward ahead of the pawn.' },
        ],
      },
    ],
  },
  {
    id: 'openings', title: 'Opening play',
    lessons: [
      {
        id: 'principles', title: 'Opening principles', blurb: 'Centre, development, castle.',
        steps: [
          { type: 'info', text: 'In the opening: put pawns and pieces in the centre, bring out knights and bishops, castle early, and avoid moving the same piece twice without a reason.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', marks: ['d4', 'e4', 'd5', 'e5'] },
          {
            type: 'quiz', text: 'After 1.e4 e5, which move follows the principles best?', fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
            options: [
              { text: 'Nf3', ok: true, why: 'It develops a piece toward the centre and attacks the e5 pawn.' },
              { text: 'Qh5', why: 'The queen comes out early, and Black will chase it while developing.' },
              { text: 'h4', why: 'An edge pawn move does nothing for your pieces or the centre.' },
            ],
          },
          {
            type: 'quiz', text: 'Both sides have developed. What should White do next?', fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
            options: [
              { text: 'Castle kingside', ok: true, why: 'It tucks the king away and brings the rook toward the centre.' },
              { text: 'Kf1, walking the king by hand', why: 'You lose the right to castle and the h1 rook stays stuck.' },
              { text: 'a4, a pawn on the edge', why: 'It does nothing for the king\'s safety or your pieces.' },
            ],
          },
        ],
      },
      {
        id: 'early', title: 'Defend f7', blurb: 'Stop the early queen attack.',
        steps: [
          { type: 'info', text: 'White\'s queen and bishop both aim at f7, a square only the king defends. Black has to deal with the threat of Qxf7 mate right now.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', orientation: 'b', arrows: [['h5', 'f7'], ['c4', 'f7']] },
          { type: 'move', text: 'You are Black. Stop the mate threat. Attacking the queen with ...Nf6 would allow Qxf7 mate.', fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3', orientation: 'b', solution: ['g7g6'], accept: ['d8e7', 'd8f6', 'g8h6'], done: 'f7 is safe, and next you can chase the queen with ...Nf6.' },
        ],
      },
      {
        id: 'legal', title: 'Légal\'s trap', blurb: 'A pin that is not really a pin.',
        steps: [
          { type: 'info', text: 'Black has pinned your knight to the queen. But a pin against a queen is not absolute: you can still move the knight if what you get is worth more than the queen.', fen: 'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5', arrows: [['g4', 'd1']] },
          { type: 'move', text: 'Break the pin with your knight. If Black takes your queen, it is mate in two.', fen: 'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5', goal: 'mate', trap: true, solution: ['f3e5', 'g4d1', 'c4f7', 'e8e7', 'c3d5'], done: 'Légal\'s mate. Black should have played ...dxe5 and stayed a pawn down.' },
        ],
      },
    ],
  },
];
