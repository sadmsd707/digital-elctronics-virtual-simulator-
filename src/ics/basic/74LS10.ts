import { nand4 } from '../../engine/logic';
import { buildTriple3InGateIC } from '../helpers';

export const IC_74LS10 = buildTriple3InGateIC({
  id: '74LS10',
  description: 'Triple 3-input NAND gates',
  propagationDelayNs: 10,
  summary: 'Contains three independent 3-input positive-NAND gates (Y = !(A · B · C)).',
  functionTable: [
    { inputs: { A: 'H', B: 'H', C: 'H' }, outputs: { Y: 'L' } },
    { inputs: { A: 'L', B: 'X', C: 'X' }, outputs: { Y: 'H' } },
    { inputs: { A: 'X', B: 'L', C: 'X' }, outputs: { Y: 'H' } },
    { inputs: { A: 'X', B: 'X', C: 'L' }, outputs: { Y: 'H' } },
  ],
  gateFn: (a, b, c) => nand4([a, b, c]),
});
