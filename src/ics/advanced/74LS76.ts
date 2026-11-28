import { isNegedge, not4 } from '../../engine/logic';
import { gndPin, inputPin, outputPin, powerPin } from '../helpers';
import type { ICDefinition, LogicLevel } from '../schema';

interface MasterSlavePair {
  masterQ: LogicLevel;
  slaveQ: LogicLevel;
}

interface JKState extends Record<string, unknown> {
  ff1: MasterSlavePair;
  ff2: MasterSlavePair;
}

function evalMasterSlaveJK(
  pre: LogicLevel | undefined,
  clr: LogicLevel | undefined,
  clk: LogicLevel | undefined,
  prevClk: LogicLevel | undefined,
  j: LogicLevel | undefined,
  k: LogicLevel | undefined,
  pair: MasterSlavePair,
): { q: LogicLevel; qBar: LogicLevel; nextPair: MasterSlavePair } {
  if (pre === '0' && clr === '0') {
    return {
      q: '1',
      qBar: '1',
      nextPair: { masterQ: '1', slaveQ: '1' },
    };
  }
  if (pre === '0') {
    return {
      q: '1',
      qBar: '0',
      nextPair: { masterQ: '1', slaveQ: '1' },
    };
  }
  if (clr === '0') {
    return {
      q: '0',
      qBar: '1',
      nextPair: { masterQ: '0', slaveQ: '0' },
    };
  }

  let masterQ = pair.masterQ;
  let slaveQ = pair.slaveQ;

  // Master stage latches while CLK is HIGH (including 1s/0s catching semantics)
  if (clk === '1') {
    const sMaster = j === '1' && slaveQ === '0';
    const rMaster = k === '1' && slaveQ === '1';
    if ((slaveQ === '0' && j === 'X') || (slaveQ === '1' && k === 'X') || slaveQ === 'X') {
      masterQ = 'X';
    } else if (sMaster && !rMaster) {
      masterQ = '1';
    } else if (rMaster && !sMaster) {
      masterQ = '0';
    }
  }

  // Slave transfers master state on falling edge (1 -> 0)
  if (isNegedge(prevClk, clk)) {
    slaveQ = masterQ;
  }

  return {
    q: slaveQ,
    qBar: not4(slaveQ),
    nextPair: { masterQ, slaveQ },
  };
}

export const IC_74LS76: ICDefinition<JKState> = {
  id: '74LS76',
  family: 'LS',
  description: 'Dual Master-Slave J-K Flip-Flop',
  category: 'Flip-flops',
  premium: true,
  package: 'DIP16',
  vccPin: 5,
  gndPin: 13,
  propagationDelayNs: 20,
  createInitialState: () => ({
    ff1: { masterQ: '0', slaveQ: '0' },
    ff2: { masterQ: '0', slaveQ: '0' },
  }),
  pins: [
    inputPin(1, '1CLK'),
    inputPin(2, '1PRE#', true),
    inputPin(3, '1CLR#', true),
    inputPin(4, '1J'),
    powerPin(5),
    inputPin(6, '2CLK'),
    inputPin(7, '2PRE#', true),
    inputPin(8, '2CLR#', true),
    inputPin(9, '2J'),
    outputPin(10, '2Q#', 'output', true),
    outputPin(11, '2Q'),
    inputPin(12, '2K'),
    gndPin(13),
    inputPin(14, '1K'),
    outputPin(15, '1Q#', 'output', true),
    outputPin(16, '1Q'),
  ],
  evaluate: (inputs, state, prevInputs) => {
    const res1 = evalMasterSlaveJK(
      inputs[2],
      inputs[3],
      inputs[1],
      prevInputs[1],
      inputs[4],
      inputs[14],
      state.ff1 ?? { masterQ: '0', slaveQ: '0' },
    );
    const res2 = evalMasterSlaveJK(
      inputs[7],
      inputs[8],
      inputs[6],
      prevInputs[6],
      inputs[9],
      inputs[12],
      state.ff2 ?? { masterQ: '0', slaveQ: '0' },
    );

    return {
      outputs: {
        16: res1.q,
        15: res1.qBar,
        11: res2.q,
        10: res2.qBar,
      },
      nextState: {
        ff1: res1.nextPair,
        ff2: res2.nextPair,
      },
    };
  },
  datasheet: {
    summary:
      'Dual master-slave J-K flip-flops with asynchronous preset/clear and non-standard power pins (VCC=5, GND=13).',
    isCombinational: false,
    functionTable: [
      { inputs: { 'PRE#': 'L', 'CLR#': 'H', CLK: 'X', J: 'X', K: 'X' }, outputs: { Q: 'H', 'Q#': 'L' } },
      { inputs: { 'PRE#': 'H', 'CLR#': 'L', CLK: 'X', J: 'X', K: 'X' }, outputs: { Q: 'L', 'Q#': 'H' } },
      { inputs: { 'PRE#': 'H', 'CLR#': 'H', CLK: 'PULSE', J: 'L', K: 'L' }, outputs: { Q: 'Q0', 'Q#': 'Q0#' } },
      { inputs: { 'PRE#': 'H', 'CLR#': 'H', CLK: 'PULSE', J: 'H', K: 'L' }, outputs: { Q: 'H', 'Q#': 'L' } },
      { inputs: { 'PRE#': 'H', 'CLR#': 'H', CLK: 'PULSE', J: 'L', K: 'H' }, outputs: { Q: 'L', 'Q#': 'H' } },
      { inputs: { 'PRE#': 'H', 'CLR#': 'H', CLK: 'PULSE', J: 'H', K: 'H' }, outputs: { Q: 'Toggle', 'Q#': 'Toggle' } },
    ],
    notes: ['VCC is on Pin 5, GND is on Pin 13. Master samples while CLK=H, slave updates on CLK falling edge.'],
  },
};
