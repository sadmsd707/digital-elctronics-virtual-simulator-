import { isPosedge, not4 } from '../../engine/logic';
import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition, LogicLevel } from '../schema';

interface DFlipFlopState extends Record<string, unknown> {
  q1: LogicLevel;
  q2: LogicLevel;
}

function evalDFlipFlop(
  pre: LogicLevel | undefined,
  clr: LogicLevel | undefined,
  clk: LogicLevel | undefined,
  prevClk: LogicLevel | undefined,
  d: LogicLevel | undefined,
  prevQ: LogicLevel,
): { q: LogicLevel; qBar: LogicLevel; nextStored: LogicLevel } {
  if (pre === '0' && clr === '0') {
    // Non-stable simultaneous preset + clear forces both Q and Q# HIGH per TI datasheet
    return { q: '1', qBar: '1', nextStored: prevQ };
  }
  if (pre === '0') {
    return { q: '1', qBar: '0', nextStored: '1' };
  }
  if (clr === '0') {
    return { q: '0', qBar: '1', nextStored: '0' };
  }

  let nextQ = prevQ;
  if (isPosedge(prevClk, clk)) {
    nextQ = d === '0' || d === '1' ? d : 'X';
  }
  return { q: nextQ, qBar: not4(nextQ), nextStored: nextQ };
}

export const IC_74LS74: ICDefinition<DFlipFlopState> = {
  id: '74LS74',
  family: 'LS',
  description: 'Dual Positive-Edge D Flip-Flop',
  category: 'Flip-flops',
  premium: true,
  package: 'DIP14',
  vccPin: 14,
  gndPin: 7,
  propagationDelayNs: 20,
  createInitialState: () => ({ q1: '0', q2: '0' }),
  pins: [
    inputPin(1, '1CLR#', true),
    inputPin(2, '1D'),
    inputPin(3, '1CLK'),
    inputPin(4, '1PRE#', true),
    outputPin(5, '1Q'),
    outputPin(6, '1Q#', 'output', true),
    gndPin(7),
    outputPin(8, '2Q#', 'output', true),
    outputPin(9, '2Q'),
    inputPin(10, '2PRE#', true),
    inputPin(11, '2CLK'),
    inputPin(12, '2D'),
    inputPin(13, '2CLR#', true),
    powerPin(14),
  ],
  evaluate: (inputs, state, prevInputs) => {
    const ff1 = evalDFlipFlop(
      inputs[4],
      inputs[1],
      inputs[3],
      prevInputs[3],
      inputs[2],
      state.q1 ?? '0',
    );
    const ff2 = evalDFlipFlop(
      inputs[10],
      inputs[13],
      inputs[11],
      prevInputs[11],
      inputs[12],
      state.q2 ?? '0',
    );

    return {
      outputs: {
        5: ff1.q,
        6: ff1.qBar,
        9: ff2.q,
        8: ff2.qBar,
      },
      nextState: {
        q1: ff1.nextStored,
        q2: ff2.nextStored,
      },
    };
  },
  datasheet: {
    summary:
      'Dual positive-edge-triggered D-type flip-flops with asynchronous active-low preset (PRE#) and clear (CLR#).',
    isCombinational: false,
    functionTable: [
      { inputs: { 'PRE#': 'L', 'CLR#': 'H', CLK: 'X', D: 'X' }, outputs: { Q: 'H', 'Q#': 'L' } },
      { inputs: { 'PRE#': 'H', 'CLR#': 'L', CLK: 'X', D: 'X' }, outputs: { Q: 'L', 'Q#': 'H' } },
      { inputs: { 'PRE#': 'L', 'CLR#': 'L', CLK: 'X', D: 'X' }, outputs: { Q: 'H*', 'Q#': 'H*' } },
      { inputs: { 'PRE#': 'H', 'CLR#': 'H', CLK: '↑', D: 'H' }, outputs: { Q: 'H', 'Q#': 'L' } },
      { inputs: { 'PRE#': 'H', 'CLR#': 'H', CLK: '↑', D: 'L' }, outputs: { Q: 'L', 'Q#': 'H' } },
      { inputs: { 'PRE#': 'H', 'CLR#': 'H', CLK: 'L', D: 'X' }, outputs: { Q: 'Q0', 'Q#': 'Q0#' } },
    ],
  },
};
