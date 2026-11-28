import { isPosedge } from '../../engine/logic';
import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition, ICLogicFamily, LogicLevel } from '../schema';

interface Counter191State extends Record<string, unknown> {
  count: number;
}

function bitVal(v: LogicLevel | undefined): number {
  return v === '1' ? 1 : 0;
}

export function create191Counter(
  id: string,
  family: ICLogicFamily,
  propagationDelayNs: number,
): ICDefinition<Counter191State> {
  return {
    id,
    family,
    description: 'Synchronous Up/Down Binary Counter',
    category: 'Counters',
    premium: true,
    package: 'DIP16',
    vccPin: 16,
    gndPin: 8,
    propagationDelayNs,
    createInitialState: () => ({ count: 0 }),
    pins: [
      inputPin(1, 'B'),
      outputPin(2, 'QB'),
      outputPin(3, 'QA'),
      inputPin(4, 'CTEN#', true),
      inputPin(5, 'D/U#'),
      outputPin(6, 'QC'),
      outputPin(7, 'QD'),
      gndPin(8),
      inputPin(9, 'D'),
      inputPin(10, 'C'),
      inputPin(11, 'LOAD#', true),
      outputPin(12, 'MAX/MIN'),
      outputPin(13, 'RCO#', 'output', true),
      inputPin(14, 'CLK'),
      inputPin(15, 'A'),
      powerPin(16),
    ],
    evaluate: (inputs, state, prevInputs) => {
      let count = state.count ?? 0;
      const loadActive = inputs[11] === '0';
      const ctenActive = inputs[4] === '0';
      const countDown = inputs[5] === '1';
      const clk = inputs[14];

      if (loadActive) {
        count =
          (bitVal(inputs[9]) << 3) |
          (bitVal(inputs[10]) << 2) |
          (bitVal(inputs[1]) << 1) |
          bitVal(inputs[15]);
      } else if (ctenActive && isPosedge(prevInputs[14], clk)) {
        if (countDown) {
          count = (count - 1 + 16) & 0xf;
        } else {
          count = (count + 1) & 0xf;
        }
      }

      const maxMin = (!countDown && count === 15) || (countDown && count === 0);
      const rcoLow = maxMin && ctenActive && clk === '0';

      return {
        outputs: {
          3: count & 1 ? '1' : '0',
          2: count & 2 ? '1' : '0',
          6: count & 4 ? '1' : '0',
          7: count & 8 ? '1' : '0',
          12: maxMin ? '1' : '0',
          13: rcoLow ? '0' : '1',
        },
        nextState: { count },
      };
    },
    datasheet: {
      summary:
        'Synchronous 4-bit reversible up/down binary counter with asynchronous parallel load (LOAD#), count enable (CTEN#), and MAX/MIN + RCO# outputs.',
      isCombinational: false,
      functionTable: [
        { inputs: { 'LOAD#': 'L', 'CTEN#': 'X', 'D/U#': 'X', CLK: 'X' }, outputs: { 'Q_D..Q_A': 'D..A' } },
        { inputs: { 'LOAD#': 'H', 'CTEN#': 'H', 'D/U#': 'X', CLK: 'X' }, outputs: { 'Q_D..Q_A': 'Hold' } },
        { inputs: { 'LOAD#': 'H', 'CTEN#': 'L', 'D/U#': 'L', CLK: '↑' }, outputs: { 'Q_D..Q_A': 'Count Up' } },
        { inputs: { 'LOAD#': 'H', 'CTEN#': 'L', 'D/U#': 'H', CLK: '↑' }, outputs: { 'Q_D..Q_A': 'Count Down' } },
      ],
    },
  };
}

export const IC_74LS191 = create191Counter('74LS191', 'LS', 20);
export const IC_74HC191 = create191Counter('74HC191', 'HC', 14);
