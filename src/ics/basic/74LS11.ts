import { and4 } from '../../engine/logic';
import { buildTriple3InGateIC } from '../helpers';

export const IC_74LS11 = buildTriple3InGateIC({
  id: '74LS11',
  description: 'Triple 3-input AND gates',
  propagationDelayNs: 10,
  summary: 'Contains three independent 3-input positive-AND gates (Y = A · B · C).',
  functionTable: [
    { inputs: { A: 'H', B: 'H', C: 'H' }, outputs: { Y: 'H' } },
    { inputs: { A: 'L', B: 'X', C: 'X' }, outputs: { Y: 'L' } },
    { inputs: { A: 'X', B: 'L', C: 'X' }, outputs: { Y: 'L' } },
    { inputs: { A: 'X', B: 'X', C: 'L' }, outputs: { Y: 'L' } },
  ],
  gateFn: (a, b, c) => and4([a, b, c]),
});
