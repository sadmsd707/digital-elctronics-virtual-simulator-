import { nand4 } from '../../engine/logic';
import { buildDual4InGateIC } from '../helpers';

export const IC_74LS20 = buildDual4InGateIC({
  id: '74LS20',
  description: 'Dual 4-Input NAND gates',
  propagationDelayNs: 10,
  summary: 'Contains two independent 4-input positive-NAND gates (pins 3 and 11 are NC).',
  functionTable: [
    { inputs: { A: 'H', B: 'H', C: 'H', D: 'H' }, outputs: { Y: 'L' } },
    { inputs: { A: 'L', B: 'X', C: 'X', D: 'X' }, outputs: { Y: 'H' } },
    { inputs: { A: 'X', B: 'L', C: 'X', D: 'X' }, outputs: { Y: 'H' } },
    { inputs: { A: 'X', B: 'X', C: 'L', D: 'X' }, outputs: { Y: 'H' } },
    { inputs: { A: 'X', B: 'X', C: 'X', D: 'L' }, outputs: { Y: 'H' } },
  ],
  gateFn: (ins) => nand4(ins),
});
