// Lessons path, tier 3 (Advanced): deeper tactics, attacking the king, theoretical endgames and
// positional ideas. Step types are described in lessons-data.js. Every move step here was checked with
// the app's engine: your moves are the clear best, and the scripted replies are Black's best defence.

export const ADVANCED = [
  {
    id: 'tactics3', title: 'Advanced tactics',
    lessons: [
      {
        id: 'overload', title: 'Overloaded defenders', blurb: 'One piece, two jobs.',
        steps: [
          { type: 'info', text: 'A piece with two jobs is overloaded. Black\'s queen on c6 guards both the rook on e8 and the knight on d5. Make it do one job, and the other falls.', fen: '4r2k/5pp1/2q4p/3n4/2B5/7P/1Q3PP1/4R1K1 w - - 0 1', arrows: [['c6', 'e8'], ['c6', 'd5']] },
          { type: 'move', text: 'Exploit the overloaded queen.', fen: '4r2k/5pp1/2q4p/3n4/2B5/7P/1Q3PP1/4R1K1 w - - 0 1', solution: ['e1e8', 'c6e8', 'c4d5'], done: 'The queen took back on e8, so it could no longer guard d5.' },
        ],
      },
      {
        id: 'interference', title: 'Interference', blurb: 'Cut the line between defender and square.',
        steps: [
          { type: 'info', text: 'Interference means putting a piece on the line between a defender and what it defends. Black\'s rook guards b8 along the back rank.', fen: '5r2/1P6/3k4/8/8/8/6PP/2R3K1 w - - 0 1', arrows: [['f8', 'b8']] },
          { type: 'move', text: 'Get the pawn through.', fen: '5r2/1P6/3k4/8/8/8/6PP/2R3K1 w - - 0 1', solution: ['c1c8', 'f8c8', 'b7c8q'], done: 'The rook blocked the back rank, and the pawn promoted with a capture.' },
        ],
      },
      {
        id: 'zwischenzug', title: 'In-between moves', blurb: 'A forcing move before you recapture.',
        steps: [
          { type: 'info', text: 'You don\'t always have to recapture straight away. A check or threat first, called an in-between move, can change everything.', fen: '3r2k1/5ppp/1q6/8/4n3/7P/4QPP1/3R2K1 w - - 0 1', arrows: [['d8', 'd1']] },
          { type: 'move', text: 'Black\'s knight has just taken on e4. Qxe4 at once loses to ...Rxd1+. Play a forcing move first.', fen: '3r2k1/5ppp/1q6/8/4n3/7P/4QPP1/3R2K1 w - - 0 1', solution: ['d1d8', 'b6d8', 'e2e4'], done: 'The trade on d8 came with check, and then the knight was still there to take.' },
        ],
      },
    ],
  },
  {
    id: 'attack', title: 'Attacking the king',
    lessons: [
      {
        id: 'greek', title: 'The Greek gift', blurb: 'Bishop takes h7 with check.',
        steps: [
          { type: 'info', text: 'The Greek gift: Bxh7+ Kxh7, Ng5+, then the queen joins on h5. It works best when no black knight defends from f6 and your pawn on e5 keeps it away.', fen: 'rnbq1rk1/ppp2ppp/4p3/3pP3/3P3P/3B1N2/PPP2PP1/RNBQK2R w KQ - 0 1', arrows: [['d3', 'h7'], ['f3', 'g5'], ['d1', 'h5']] },
          { type: 'move', text: 'Offer the Greek gift and follow it up.', fen: 'rnbq1rk1/ppp2ppp/4p3/3pP3/3P3P/3B1N2/PPP2PP1/RNBQK2R w KQ - 0 1', trap: true, solution: ['d3h7', 'g8h7', 'f3g5'], done: 'If the king goes back to g8, Qh5 mates soon, and other king moves leave it out in the open. Black would have done better to decline with ...Kh8, but you would still be a pawn up with an attack.' },
        ],
      },
      {
        id: 'sacmate', title: 'Sacrifice to open lines', blurb: 'Give the queen, mate with the rest.',
        steps: [
          { type: 'info', text: 'Sometimes the queen is in the way. Giving it up can open a file for a rook while a knight covers the escape squares.', fen: '5rk1/5ppp/8/3N1R1Q/8/8/6PP/6K1 w - - 0 1', arrows: [['d5', 'e7'], ['h5', 'h7']] },
          { type: 'move', text: 'Mate in three. Start with a knight check.', fen: '5rk1/5ppp/8/3N1R1Q/8/8/6PP/6K1 w - - 0 1', goal: 'mate', solution: ['d5e7', 'g8h8', 'h5h7', 'h8h7', 'f5h5'], done: 'Anastasia\'s mate, after a queen sacrifice opened the h-file.' },
        ],
      },
      {
        id: 'quiet', title: 'The quiet move', blurb: 'No check, no capture, still deadly.',
        steps: [
          { type: 'info', text: 'Look at checks, captures and threats first. But sometimes the strongest move is a quiet one that takes away the last escape and leaves the opponent with nothing useful to do.', fen: '7k/R7/5K2/8/8/8/8/8 w - - 0 1', marks: ['g6'] },
          { type: 'move', text: 'Mate in two. The first move is not a check.', fen: '7k/R7/5K2/8/8/8/8/8 w - - 0 1', goal: 'mate', solution: ['f6g6', 'h8g8', 'a7a8'], done: 'The king move left Black only one square, and the rook mated there.' },
        ],
      },
    ],
  },
  {
    id: 'endgames3', title: 'Endgame technique',
    lessons: [
      {
        id: 'lucena', title: 'The Lucena position', blurb: 'Build a bridge to promote.',
        steps: [
          { type: 'info', text: 'The Lucena position: your pawn is on the 7th, your king is stuck in front of it, and your rook cuts Black\'s king off on the e-file. It is a win, if you know how.', fen: '6K1/4k1P1/8/8/8/8/7r/5R2 w - - 0 1', arrows: [['f1', 'f8']] },
          { type: 'info', text: 'The plan: check the king one more file away, then put your rook on the 4th rank. Walk your king out, and when the checks come, block with the rook. This is called building a bridge.', fen: '6K1/4k1P1/8/8/8/8/7r/5R2 w - - 0 1', arrows: [['f1', 'e1'], ['e1', 'e4']] },
          {
            type: 'quiz', text: 'You have checked with Re1+ and the king went to d7. Where does the rook go now?', fen: '6K1/3k2P1/8/8/8/8/7r/4R3 w - - 0 1',
            options: [
              { text: 'Re4, to the 4th rank', ok: true, why: 'From the 4th rank the rook can later step across to g4 and block the checks.' },
              { text: 'Re8, behind the king', why: 'It does nothing about the checks once your king leaves g8.' },
              { text: 'Rf1, back to the f-file', why: 'That only loses time.' },
            ],
          },
          { type: 'move', text: 'Your king has walked out to g5 and Black checks from g1. Build the bridge.', fen: '8/3k2P1/8/6K1/4R3/8/8/6r1 w - - 0 1', solution: ['e4g4'], done: 'The rook blocks the check, the checks are over, and the pawn will queen.' },
        ],
      },
      {
        id: 'philidor', title: 'The Philidor defence', blurb: 'How to draw a rook ending a pawn down.',
        steps: [
          { type: 'info', text: 'A pawn down in a rook ending, with your king in front of the pawn, you can often draw. Keep your rook on your 3rd rank (the 6th from White\'s side) so White\'s king can\'t come forward.', fen: '4k3/R7/1r6/4PK2/8/8/8/8 w - - 0 1', arrows: [['b6', 'h6']] },
          {
            type: 'quiz', text: 'You are Black. Where should your rook go?', fen: '4k3/R7/8/4PK2/8/8/1r6/8 b - - 0 1', orientation: 'b',
            options: [
              { text: 'Rb6, to the 6th rank', ok: true, why: 'It stops White\'s king from reaching the 6th rank.' },
              { text: 'Rb8, the back rank', why: 'Too passive. White\'s king comes to f6 or d6 and you are pushed back further.' },
              { text: 'Rf2+, check right away', why: 'Too early. White\'s king just walks forward, and the checks run out.' },
            ],
          },
          {
            type: 'quiz', text: 'White has pushed the pawn to e6. What now?', fen: '4k3/R7/1r2P3/5K2/8/8/8/8 b - - 0 1', orientation: 'b',
            options: [
              { text: 'Rb1, ready to check from behind', ok: true, why: 'The pawn on e6 no longer shelters the king, so you can check forever.' },
              { text: 'Stay on the 6th rank', why: 'The pawn now blocks your rook, and White\'s king can use f6 and d6.' },
            ],
          },
        ],
      },
      {
        id: 'breakthrough', title: 'Pawn breakthrough', blurb: 'Three against three, and one gets through.',
        steps: [
          { type: 'info', text: 'With three pawns against three on the 5th rank, the middle pawn can break through. A sacrifice opens a path for one of the others.', fen: '8/ppp3k1/8/PPP5/8/8/6K1/8 w - - 0 1', arrows: [['b5', 'b6']] },
          { type: 'move', text: 'Break through and promote.', fen: '8/ppp3k1/8/PPP5/8/8/6K1/8 w - - 0 1', solution: ['b5b6', 'a7b6', 'c5c6', 'b7c6', 'a5a6'], done: 'Two sacrifices, and nothing can stop the a-pawn now. If ...cxb6 at the start, a6 works the same way.' },
        ],
      },
    ],
  },
  {
    id: 'master', title: 'Think like a master',
    lessons: [
      {
        id: 'outpost', title: 'Outposts', blurb: 'A square no pawn can attack.',
        steps: [
          { type: 'info', text: 'An outpost is a square in the opponent\'s half that no enemy pawn can ever attack, ideally supported by your own pawns. A knight there is a monster.', fen: '6k1/pp3ppp/3p4/4p3/2P1P3/2N5/PP3PPP/6K1 w - - 0 1', marks: ['d5'] },
          {
            type: 'quiz', text: 'Which square is the best home for White\'s knight?', fen: '6k1/pp3ppp/3p4/4p3/2P1P3/2N5/PP3PPP/6K1 w - - 0 1',
            options: [
              { text: 'd5', ok: true, why: 'No black pawn can attack it, and your c4 and e4 pawns support it.' },
              { text: 'b5', why: 'Black can chase it away with ...a6.' },
              { text: 'a4', why: 'A knight on the rim controls few squares.' },
            ],
          },
        ],
      },
      {
        id: 'openfile', title: 'Open files', blurb: 'Rooks need open lines.',
        steps: [
          { type: 'info', text: 'Rooks are strongest on open files, with no pawns on them. Take the open file before your opponent does.', fen: '2r2rk1/pp3ppp/2n1pn2/8/8/2N1PN2/PP3PPP/R4RK1 w - - 0 1', marks: ['d1', 'd8'] },
          {
            type: 'quiz', text: 'Which move makes the most of White\'s rooks?', fen: '2r2rk1/pp3ppp/2n1pn2/8/8/2N1PN2/PP3PPP/R4RK1 w - - 0 1',
            options: [
              { text: 'Rfd1, onto the open d-file', ok: true, why: 'It takes the only open file before Black plays ...Rfd8.' },
              { text: 'Rab1', why: 'The b-file is closed by your own pawn.' },
              { text: 'h3', why: 'Not a bad move, but Black takes the d-file first.' },
            ],
          },
        ],
      },
      {
        id: 'goodbad', title: 'Good and bad bishops', blurb: 'Pawns on the same colour block it.',
        steps: [
          { type: 'info', text: 'A bishop is "bad" when its own pawns sit on its colour and block it, and "good" when its pawns are on the other colour.', fen: '6k1/7p/3p2b1/3Pp3/2P1P3/5P2/4B1PP/6K1 w - - 0 1', marks: ['c4', 'd5', 'e4', 'f3'] },
          {
            type: 'quiz', text: 'Whose bishop is better?', fen: '6k1/7p/3p2b1/3Pp3/2P1P3/5P2/4B1PP/6K1 w - - 0 1',
            options: [
              { text: 'Black\'s', ok: true, why: 'Black\'s pawns on d6 and e5 sit on dark squares, so the light-squared bishop moves freely. White\'s bishop is hemmed in by its own light-square pawns.' },
              { text: 'White\'s', why: 'White\'s pawns on c4, d5, e4 and f3 are all on light squares, the same colour as White\'s bishop, so it has little room.' },
            ],
          },
        ],
      },
    ],
  },
];
