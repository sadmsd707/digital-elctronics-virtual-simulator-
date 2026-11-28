import { describe, expect, it } from 'vitest';
import { getICDefinition } from '../../ics';
import type { LogicLevel, PinLevelMap } from '../../ics/schema';

describe('MSI & Combinational Advanced ICs (30, 38, 83, 85, 86, 132, 138, 139, 151, 153)', () => {
  it('verifies 74LS30 8-input NAND and NC pins 9, 10, 13', () => {
    const ic = getICDefinition('74LS30')!;
    expect(ic.pins.find((p) => p.number === 9)?.type).toBe('nc');
    expect(ic.pins.find((p) => p.number === 10)?.type).toBe('nc');
    expect(ic.pins.find((p) => p.number === 13)?.type).toBe('nc');

    const allHigh: PinLevelMap = { 1: '1', 2: '1', 3: '1', 4: '1', 5: '1', 6: '1', 11: '1', 12: '1' };
    expect(ic.evaluate(allHigh, {}, allHigh).outputs[8]).toBe('0');

    for (const p of [1, 2, 3, 4, 5, 6, 11, 12]) {
      const oneLow = { ...allHigh, [p]: '0' as const };
      expect(ic.evaluate(oneLow, {}, oneLow).outputs[8]).toBe('1');
    }
  });

  it('verifies 74LS38 open-collector NAND buffer and 74LS86 quad XOR', () => {
    const ic38 = getICDefinition('74LS38')!;
    expect(ic38.evaluate({ 1: '1', 2: '1' }, {}, {}).outputs[3]).toBe('0');
    expect(ic38.evaluate({ 1: '1', 2: '0' }, {}, {}).outputs[3]).toBe('Z');

    const ic86 = getICDefinition('74LS86')!;
    const gates: [number, number, number][] = [
      [1, 2, 3],
      [4, 5, 6],
      [9, 10, 8],
      [12, 13, 11],
    ];
    for (const [a, b, y] of gates) {
      expect(ic86.evaluate({ [a]: '0', [b]: '0' }, {}, {}).outputs[y]).toBe('0');
      expect(ic86.evaluate({ [a]: '0', [b]: '1' }, {}, {}).outputs[y]).toBe('1');
      expect(ic86.evaluate({ [a]: '1', [b]: '0' }, {}, {}).outputs[y]).toBe('1');
      expect(ic86.evaluate({ [a]: '1', [b]: '1' }, {}, {}).outputs[y]).toBe('0');
    }
  });

  it('verifies 74LS132 quad NAND Schmitt trigger hysteresis', () => {
    const ic = getICDefinition('74LS132')!;
    let state = ic.createInitialState!();

    // 1A=1 (5V), 1B starts at 0.5V -> 1Y = 1
    let res = ic.evaluate({ 1: '1', 2: '0' }, state, {}, { timeNs: 0, analogInputs: { 1: 3.5, 2: 0.5 } });
    expect(res.outputs[3]).toBe('1');
    state = res.nextState;

    // 1B in deadband 1.3V -> retains 0 -> 1Y stays 1
    res = ic.evaluate({ 1: '1', 2: 'X' }, state, {}, { timeNs: 10, analogInputs: { 1: 3.5, 2: 1.3 } });
    expect(res.outputs[3]).toBe('1');
    state = res.nextState;

    // 1B rises to 1.9V -> latches 1 -> 1Y becomes 0
    res = ic.evaluate({ 1: '1', 2: '1' }, state, {}, { timeNs: 20, analogInputs: { 1: 3.5, 2: 1.9 } });
    expect(res.outputs[3]).toBe('0');
  });

  it('verifies 74LS83 4-bit binary full adder (VCC=5, GND=12) across sample sums', () => {
    const ic = getICDefinition('74LS83')!;
    expect(ic.vccPin).toBe(5);
    expect(ic.gndPin).toBe(12);

    const testCases: [number, number, number][] = [
      [0, 0, 0],
      [5, 3, 0],
      [9, 6, 0],
      [15, 1, 0],
      [15, 15, 1],
      [7, 8, 1],
    ];

    for (const [a, b, c0] of testCases) {
      const inputs: PinLevelMap = {
        10: a & 1 ? '1' : '0',
        8: a & 2 ? '1' : '0',
        3: a & 4 ? '1' : '0',
        1: a & 8 ? '1' : '0',
        11: b & 1 ? '1' : '0',
        7: b & 2 ? '1' : '0',
        4: b & 4 ? '1' : '0',
        16: b & 8 ? '1' : '0',
        13: c0 ? '1' : '0',
      };
      const out = ic.evaluate(inputs, {}, inputs).outputs;
      const sum =
        (out[9] === '1' ? 1 : 0) |
        (out[6] === '1' ? 2 : 0) |
        (out[2] === '1' ? 4 : 0) |
        (out[15] === '1' ? 8 : 0) |
        (out[14] === '1' ? 16 : 0);
      expect(sum).toBe(a + b + c0);
    }
  });

  it('verifies 74LS85 4-bit magnitude comparator including all cascade rules', () => {
    const ic = getICDefinition('74LS85')!;
    const makeInputs = (
      a: number,
      b: number,
      iLt: LogicLevel,
      iEq: LogicLevel,
      iGt: LogicLevel,
    ): PinLevelMap => ({
      10: a & 1 ? '1' : '0',
      12: a & 2 ? '1' : '0',
      13: a & 4 ? '1' : '0',
      15: a & 8 ? '1' : '0',
      9: b & 1 ? '1' : '0',
      11: b & 2 ? '1' : '0',
      14: b & 4 ? '1' : '0',
      1: b & 8 ? '1' : '0',
      2: iLt,
      3: iEq,
      4: iGt,
    });

    // A > B overrides cascade inputs
    let out = ic.evaluate(makeInputs(9, 4, '1', '0', '0'), {}, {}).outputs;
    expect([out[5], out[6], out[7]]).toEqual(['1', '0', '0']);

    // A < B overrides cascade inputs
    out = ic.evaluate(makeInputs(3, 12, '0', '1', '0'), {}, {}).outputs;
    expect([out[5], out[6], out[7]]).toEqual(['0', '0', '1']);

    // A == B cascade table
    out = ic.evaluate(makeInputs(10, 10, '0', '1', '0'), {}, {}).outputs;
    expect([out[5], out[6], out[7]]).toEqual(['0', '1', '0']);

    out = ic.evaluate(makeInputs(10, 10, '0', '0', '1'), {}, {}).outputs;
    expect([out[5], out[6], out[7]]).toEqual(['1', '0', '0']);

    out = ic.evaluate(makeInputs(10, 10, '1', '0', '0'), {}, {}).outputs;
    expect([out[5], out[6], out[7]]).toEqual(['0', '0', '1']);

    out = ic.evaluate(makeInputs(10, 10, '1', '0', '1'), {}, {}).outputs;
    expect([out[5], out[6], out[7]]).toEqual(['0', '0', '0']);

    out = ic.evaluate(makeInputs(10, 10, '0', '0', '0'), {}, {}).outputs;
    expect([out[5], out[6], out[7]]).toEqual(['1', '0', '1']);
  });

  it('verifies 74LS138 3-to-8 decoder and 74LS139 dual 2-to-4 decoder', () => {
    const ic138 = getICDefinition('74LS138')!;
    const outPins138 = [15, 14, 13, 12, 11, 10, 9, 7];

    // Disabled when G1=0
    let out = ic138.evaluate({ 1: '0', 2: '0', 3: '0', 4: '0', 5: '0', 6: '0' }, {}, {}).outputs;
    expect(outPins138.map((p) => out[p])).toEqual(['1', '1', '1', '1', '1', '1', '1', '1']);

    // Enabled (G1=1, G2A#=0, G2B#=0): check all 8 addresses
    for (let addr = 0; addr < 8; addr++) {
      out = ic138.evaluate(
        {
          1: addr & 1 ? '1' : '0',
          2: addr & 2 ? '1' : '0',
          3: addr & 4 ? '1' : '0',
          4: '0',
          5: '0',
          6: '1',
        },
        {},
        {},
      ).outputs;
      outPins138.forEach((p, idx) => {
        expect(out[p]).toBe(idx === addr ? '0' : '1');
      });
    }

    const ic139 = getICDefinition('74LS139')!;
    out = ic139.evaluate({ 1: '0', 2: '1', 3: '1', 15: '0', 14: '0', 13: '1' }, {}, {}).outputs;
    expect([out[4], out[5], out[6], out[7]]).toEqual(['1', '1', '1', '0']); // 1Y3# low
    expect([out[12], out[11], out[10], out[9]]).toEqual(['1', '1', '0', '1']); // 2Y2# low
  });

  it('verifies 74LS151 8:1 mux and 74LS153 dual 4:1 mux', () => {
    const ic151 = getICDefinition('74LS151')!;
    const dataPins151 = [4, 3, 2, 1, 15, 14, 13, 12];

    // Strobe disabled (G#=1) -> Y=0, W=1
    let out = ic151.evaluate({ 7: '1', 9: '0', 10: '0', 11: '0', 4: '1' }, {}, {}).outputs;
    expect(out[5]).toBe('0');
    expect(out[6]).toBe('1');

    // Enabled (G#=0): select each input 0..7 uniquely
    for (let sel = 0; sel < 8; sel++) {
      const inputs: PinLevelMap = {
        7: '0',
        11: sel & 1 ? '1' : '0',
        10: sel & 2 ? '1' : '0',
        9: sel & 4 ? '1' : '0',
      };
      dataPins151.forEach((p, idx) => {
        inputs[p] = idx === sel ? '1' : '0';
      });
      out = ic151.evaluate(inputs, {}, inputs).outputs;
      expect(out[5]).toBe('1');
      expect(out[6]).toBe('0');
    }

    const ic153 = getICDefinition('74LS153')!;
    out = ic153.evaluate(
      {
        1: '0',
        15: '0',
        14: '0', // A=0
        2: '1', // B=1 -> select index 2
        6: '0',
        5: '0',
        4: '1', // 1C2=1
        3: '0',
        10: '1',
        11: '1',
        12: '0', // 2C2=0
        13: '1',
      },
      {},
      {},
    ).outputs;
    expect(out[7]).toBe('1');
    expect(out[9]).toBe('0');
  });
});
