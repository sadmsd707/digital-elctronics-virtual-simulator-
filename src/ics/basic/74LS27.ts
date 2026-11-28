import { nor4 } from '../../engine/logic';
import { buildTriple3InGateIC } from '../helpers';

export const IC_74LS27 = buildTriple3InGateIC({
  id: '74LS27',
  description: 'Triple 3-input NOR gates',
  propagationDelayNs: 10,
  summary: 'Contains three independent 3-input positive-NOR gates (Y = !(A + B + C)).',
  functionTable: [
    { inputs: { A: 'L', B: 'L', C: 'L' }, outputs: { Y: 'H' } },
    { inputs: { A: 'H', B: 'X', C: 'X' }, outputs: { Y: 'L' } },
    { inputs: { A: 'X', B: 'H', C: 'X' }, outputs: { Y: 'L' } },
    { inputs: { A: 'X', B: 'X', C: 'H' }, outputs: { Y: 'L' } },
  ],
  gateFn: (a, b, c) => nor4([a, b, c]),
});
