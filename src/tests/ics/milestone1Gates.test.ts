import { describe, expect, it } from 'vitest';
import { generateTruthTables } from '../../engine/truthTable';
import { getICDefinition } from '../../ics';
import type { LogicLevel, PinLevelMap } from '../../ics/schema';

describe('Milestone 1 Basic Gates (Datasheet Truth Tables)', () => {
  it('verifies 74LS00 Quad 2-Input NAND across all 4 gates', () => {
    const ic = getICDefinition('74LS00')!;
    expect(ic.package).toBe('DIP14');
    expect(ic.vccPin).toBe(14);
    expect(ic.gndPin).toBe(7);

    const gates: [number, number, number][] = [
      [1, 2, 3],
      [4, 5, 6],
      [9, 10, 8],
      [12, 13, 11],
    ];

    const table: [LogicLevel, LogicLevel, LogicLevel][] = [
      ['0', '0', '1'],
      ['0', '1', '1'],
      ['1', '0', '1'],
      ['1', '1', '0'],
      ['0', 'X', '1'],
      ['1', 'X', 'X'],
      ['X', 'X', 'X'],
    ];

    for (const [aPin, bPin, yPin] of gates) {
      for (const [a, b, expected] of table) {
        const inputs: PinLevelMap = { [aPin]: a, [bPin]: b };
        const res = ic.evaluate(inputs, {}, inputs);
        expect(res.outputs[yPin]).toBe(expected);
      }
    }
  });

  it('verifies 74LS04 Hex Inverter across all 6 inverters', () => {
    const ic = getICDefinition('74LS04')!;
    expect(ic.package).toBe('DIP14');
    expect(ic.vccPin).toBe(14);
    expect(ic.gndPin).toBe(7);

    const pairs: [number, number][] = [
      [1, 2],
      [3, 4],
      [5, 6],
      [9, 8],
      [11, 10],
      [13, 12],
    ];

    for (const [aPin, yPin] of pairs) {
      expect(ic.evaluate({ [aPin]: '0' }, {}, {}).outputs[yPin]).toBe('1');
      expect(ic.evaluate({ [aPin]: '1' }, {}, {}).outputs[yPin]).toBe('0');
      expect(ic.evaluate({ [aPin]: 'X' }, {}, {}).outputs[yPin]).toBe('X');
    }
  });

  it('verifies 74LS08 Quad 2-Input AND across all 4 gates', () => {
    const ic = getICDefinition('74LS08')!;
    const gates: [number, number, number][] = [
      [1, 2, 3],
      [4, 5, 6],
      [9, 10, 8],
      [12, 13, 11],
    ];

    const table: [LogicLevel, LogicLevel, LogicLevel][] = [
      ['0', '0', '0'],
      ['0', '1', '0'],
      ['1', '0', '0'],
      ['1', '1', '1'],
      ['0', 'X', '0'],
      ['1', 'X', 'X'],
    ];

    for (const [aPin, bPin, yPin] of gates) {
      for (const [a, b, expected] of table) {
        const res = ic.evaluate({ [aPin]: a, [bPin]: b }, {}, {});
        expect(res.outputs[yPin]).toBe(expected);
      }
    }
  });

  it('verifies 74LS32 Quad 2-Input OR across all 4 gates', () => {
    const ic = getICDefinition('74LS32')!;
    const gates: [number, number, number][] = [
      [1, 2, 3],
      [4, 5, 6],
      [9, 10, 8],
      [12, 13, 11],
    ];

    const table: [LogicLevel, LogicLevel, LogicLevel][] = [
      ['0', '0', '0'],
      ['0', '1', '1'],
      ['1', '0', '1'],
      ['1', '1', '1'],
      ['1', 'X', '1'],
      ['0', 'X', 'X'],
    ];

    for (const [aPin, bPin, yPin] of gates) {
      for (const [a, b, expected] of table) {
        const res = ic.evaluate({ [aPin]: a, [bPin]: b }, {}, {});
        expect(res.outputs[yPin]).toBe(expected);
      }
    }
  });

  it('generates combinational truth tables for Milestone 1 gates', () => {
    const nandTables = generateTruthTables(getICDefinition('74LS00')!);
    expect(nandTables).toHaveLength(1);
    expect(nandTables[0]?.rows).toEqual([
      ['0', '0', '1'],
      ['0', '1', '1'],
      ['1', '0', '1'],
      ['1', '1', '0'],
    ]);

    const invTables = generateTruthTables(getICDefinition('74LS04')!);
    expect(invTables[0]?.rows).toEqual([
      ['0', '1'],
      ['1', '0'],
    ]);
  });
});
