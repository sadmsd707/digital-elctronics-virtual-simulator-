import { and4 } from '../../engine/logic';
import { buildDual4InGateIC } from '../helpers';

export const IC_74LS21 = buildDual4InGateIC({
  id: '74LS21',
  description: 'Dual 4-Input AND gates',
  propagationDelayNs: 10,
  summary: 'Contains two independent 4-input positive-AND gates (pins 3 and 11 are NC).',
  functionTable: [
    { inputs: { A: 'H', B: 'H', C: 'H', D: 'H' }, outputs: { Y: 'H' } },
    { inputs: { A: 'L', B: 'X', C: 'X', D: 'X' }, outputs: { Y: 'L' } },
    { inputs: { A: 'X', B: 'L', C: 'X', D: 'X' }, outputs: { Y: 'L' } },
    { inputs: { A: 'X', B: 'X', C: 'L', D: 'X' }, outputs: { Y: 'L' } },
    { inputs: { A: 'X', B: 'X', C: 'X', D: 'L' }, outputs: { Y: 'L' } },
  ],
  gateFn: (ins) => and4(ins),
});
