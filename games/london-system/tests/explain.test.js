/** Sentences that a club player proved wrong once. The coach must never say them again. */
import { Chess } from 'chess.js';
import { describe, expect, test } from 'vitest';
import { setMessages } from '../../../src/kit/i18n.js';
import ui from '../locales/en/ui.json';

setMessages('en', { ui });
// This file reads the names of the pieces while it loads.
const { besser, passend, punish, stufe } = await import('../src/explain.js');

/** cp: evaluation for Black after the move. before: evaluation for White before the move, in pawns. */
function explain(fen, san, { cp, line, before, best }) {
  const position = new Chess(fen);
  const after = new Chess(fen);
  after.move(san);
  const fenAfter = after.fen();
  const pv = line.split(' ').map((move) => after.move(move).lan);
  return punish(fenAfter, { cp, pv }, 0, { c: position, san, best, e: before }).replace(/<[^>]+>/g, '');
}

describe('the coach', () => {
  test('the label of a move fits the change of the game', () => {
    expect(passend('fehler', 120, 80)).toBe('ungenau'); // Still better: no mistake
    expect(passend('fehler', -470, -500)).toBe('spiel'); // Lost before, lost after
    expect(passend('fehler', 0, -110)).toBe('fehler');
    expect(passend('grob', 300, -200)).toBe('grob');
    expect(passend('grob', -100, -9999)).toBe('grob'); // Allows mate
  });

  test('does not call a piece lost when taking it allows mate', () => {
    const text = explain('6r1/R1Q3pk/5pNp/3P3P/8/2P5/p4PPK/1bq5 w - - 2 44', 'Nf8+', {
      cp: 0,
      line: 'Kh8 Ng6+ Kh7',
      before: 3,
      best: 'd6',
    });
    expect(text).not.toMatch(/Rxf8|cannot recapture/);
    expect(text).toMatch(/advantage is gone/i);
  });

  test('says that more is lost when the count is much smaller than the evaluation', () => {
    const text = explain('rnbqk2r/p3pp1p/2pp1npQ/8/1p1PP3/2N5/PPP2PPP/R3KBNR w KQkq - 0 8', 'e5', {
      cp: 373,
      line: 'bxc3 exf6 cxb2 Rb1 Qa5+ c3 Qxc3+ Qd2 Qxd2+ Kxd2 Nd7 fxe7',
      before: 0.5,
      best: 'Nce2',
    });
    expect(text).not.toMatch(/All in all, you lose (a|one) pawn/);
    expect(text).toMatch(/Black is winning/);
  });

  test('shows the moves when the point of the better move is a tactic', () => {
    const position = new Chess('r4q1r/p1nkpQ1p/2pp2p1/3nP3/1p1P4/5N2/PPP2PPP/R2NK2R w KQ - 1 14');
    const line = new Chess(position.fen());
    const pv = ['exd6', 'Qxf7', 'Ne5+', 'Kxd6', 'Nxf7+'].map((move) => line.move(move).lan);
    expect(besser(position, 'exd6', { cp: 190, pv }, 110)).toMatch(/Ne5\+/);
  });

  test('calls no move a mistake when the position stays equal and nothing is lost', () => {
    const position = new Chess('rnbqkbnr/pp1ppppp/8/2p5/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2');
    for (const [move, loss, evaluation] of [
      ['c3', 63, 4],
      ['Nc3', 67, 0],
    ])
      expect(stufe(position, move, loss, [0, 0], 'd5', evaluation)).toBe('ungenau');
  });
});
