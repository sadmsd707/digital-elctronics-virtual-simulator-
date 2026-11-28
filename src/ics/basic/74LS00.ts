import { nand4 } from '../../engine/logic';
import { buildQuad2InGateIC } from '../helpers';

export const IC_74LS00 = buildQuad2InGateIC({
  id: '74LS00',
  description: 'Quad 2-input NAND gates',
  premium: false,
  propagationDelayNs: 10,
  summary: 'Contains four independent 2-input positive-NAND gates (Y = !(A · B)).',
  functionTable: [
    { inputs: { A: 'L', B: 'L' }, outputs: { Y: 'H' } },
    { inputs: { A: 'L', B: 'H' }, outputs: { Y: 'H' } },
    { inputs: { A: 'H', B: 'L' }, outputs: { Y: 'H' } },
    { inputs: { A: 'H', B: 'H' }, outputs: { Y: 'L' } },
  ],
  gateFn: (a, b) => nand4([a, b]),
});
