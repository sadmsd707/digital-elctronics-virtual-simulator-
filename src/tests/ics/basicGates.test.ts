import { describe, expect, it } from 'vitest';
import { SimulationEngine } from '../../engine/simulator';
import { generateTruthTables } from '../../engine/truthTable';
import { IC_LIST, getICDefinition, matchesICQuery } from '../../ics';
import type { LogicLevel, PinLevelMap } from '../../ics/schema';
import { createDefaultCircuit } from '../../store/circuitStore';

describe('All 13 Basic ICs (Datasheet Pinouts & Truth Tables)', () => {
  it('registers all 13 Basic and 20 Advanced ICs (33 total) with exact package pin counts', () => {
    const basic = IC_LIST.filter((ic) => !ic.premium);
    const advanced = IC_LIST.filter((ic) => ic.premium);
    expect(basic).toHaveLength(13);
    expect(advanced).toHaveLength(20);

    for (const ic of IC_LIST) {
      const expectedCount = ic.package === 'DIP14' ? 14 : 16;
      expect(ic.pins).toHaveLength(expectedCount);
      expect(ic.pins.map((p) => p.number)).toEqual(
        Array.from({ length: expectedCount }, (_, idx) => idx + 1),
      );
      expect(ic.pins[ic.vccPin - 1]?.type).toBe('power');
      expect(ic.pins[ic.gndPin - 1]?.type).toBe('gnd');
    }

    const ic7490 = getICDefinition('74LS90')!;
    expect(ic7490.package).toBe('DIP14');
    expect(ic7490.pins).toHaveLength(14);
    expect(ic7490.vccPin).toBe(5);
    expect(ic7490.gndPin).toBe(10);

    const ic7493 = getICDefinition('74LS93')!;
    expect(ic7493.package).toBe('DIP14');
    expect(ic7493.pins).toHaveLength(14);
    expect(ic7493.vccPin).toBe(5);
    expect(ic7493.gndPin).toBe(10);
  });

  it('verifies 74LS02 Quad 2-in NOR (non-standard outputs 1,4,10,13)', () => {
    const ic = getICDefinition('74LS02')!;
    expect(ic.vccPin).toBe(14);
    expect(ic.gndPin).toBe(7);

    const gates: [number, number, number][] = [
      [2, 3, 1],
      [5, 6, 4],
      [8, 9, 10],
      [11, 12, 13],
    ];
    for (const [aPin, bPin, yPin] of gates) {
      expect(ic.evaluate({ [aPin]: '0', [bPin]: '0' }, {}, {}).outputs[yPin]).toBe('1');
      expect(ic.evaluate({ [aPin]: '0', [bPin]: '1' }, {}, {}).outputs[yPin]).toBe('0');
      expect(ic.evaluate({ [aPin]: '1', [bPin]: '0' }, {}, {}).outputs[yPin]).toBe('0');
      expect(ic.evaluate({ [aPin]: '1', [bPin]: '1' }, {}, {}).outputs[yPin]).toBe('0');
    }
  });

  it('verifies 74LS03 and 74LS05 open-collector outputs and wired-AND pull-up', () => {
    const ic03 = getICDefinition('74LS03')!;
    expect(ic03.evaluate({ 1: '0', 2: '0' }, {}, {}).outputs[3]).toBe('Z');
    expect(ic03.evaluate({ 1: '1', 2: '1' }, {}, {}).outputs[3]).toBe('0');

    const ic05 = getICDefinition('74LS05')!;
    expect(ic05.evaluate({ 1: '0' }, {}, {}).outputs[2]).toBe('Z');
    expect(ic05.evaluate({ 1: '1' }, {}, {}).outputs[2]).toBe('0');

    // Full circuit wired-AND: two 74LS03 gates tied to LED0 with 4.7k pull-up to +5V
    const circuit = createDefaultCircuit();
    circuit.ics.push({
      id: 'u1',
      icType: '74LS03',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });
    circuit.wires.push(
      { id: 'v', from: 'ic:u1:14', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g', from: 'ic:u1:7', to: 'pwr:gnd:0', color: 'black' },
      { id: 'a1', from: 'sw:0', to: 'ic:u1:1', color: 'blue' },
      { id: 'b1', from: 'sw:1', to: 'ic:u1:2', color: 'blue' },
      { id: 'a2', from: 'sw:2', to: 'ic:u1:4', color: 'green' },
      { id: 'b2', from: 'sw:3', to: 'ic:u1:5', color: 'green' },
      { id: 'tie', from: 'ic:u1:3', to: 'ic:u1:6', color: 'yellow' },
      { id: 'out', from: 'ic:u1:3', to: 'led:0', color: 'red' },
    );
    circuit.resistors.push({ id: 'r1', from: 'pwr:vcc:1', to: 'ic:u1:3', ohms: 4700 });

    const engine = new SimulationEngine(circuit, getICDefinition);
    // Both gates output Z -> pull-up pulls net HIGH without SHORTED_OUTPUTS
    expect(engine.getSnapshot().ledLevels[0]).toBe('1');
    expect(engine.getSnapshot().diagnostics.some((d) => d.code === 'SHORTED_OUTPUTS')).toBe(false);

    // Gate 1 inputs 1,1 -> pulls net LOW
    circuit.switches[0]!.high = true;
    circuit.switches[1]!.high = true;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('0');
  });

  it('verifies 74LS10, 74LS11, and 74LS27 triple 3-input gates', () => {
    const ic10 = getICDefinition('74LS10')!;
    const ic11 = getICDefinition('74LS11')!;
    const ic27 = getICDefinition('74LS27')!;

    const gates: [number, number, number, number][] = [
      [1, 2, 13, 12],
      [3, 4, 5, 6],
      [9, 10, 11, 8],
    ];

    for (const [a, b, c, y] of gates) {
      for (let mask = 0; mask < 8; mask++) {
        const va: LogicLevel = mask & 4 ? '1' : '0';
        const vb: LogicLevel = mask & 2 ? '1' : '0';
        const vc: LogicLevel = mask & 1 ? '1' : '0';
        const inputs: PinLevelMap = { [a]: va, [b]: vb, [c]: vc };

        expect(ic10.evaluate(inputs, {}, inputs).outputs[y]).toBe(mask === 7 ? '0' : '1');
        expect(ic11.evaluate(inputs, {}, inputs).outputs[y]).toBe(mask === 7 ? '1' : '0');
        expect(ic27.evaluate(inputs, {}, inputs).outputs[y]).toBe(mask === 0 ? '1' : '0');
      }
    }
  });

  it('verifies 74LS20 and 74LS21 dual 4-input gates and NC pins 3, 11', () => {
    const ic20 = getICDefinition('74LS20')!;
    const ic21 = getICDefinition('74LS21')!;
    expect(ic20.pins.find((p) => p.number === 3)?.type).toBe('nc');
    expect(ic20.pins.find((p) => p.number === 11)?.type).toBe('nc');

    const gates: [number[], number][] = [
      [[1, 2, 4, 5], 6],
      [[9, 10, 12, 13], 8],
    ];
    for (const [inPins, yPin] of gates) {
      for (let mask = 0; mask < 16; mask++) {
        const inputs: PinLevelMap = {};
        inPins.forEach((p, idx) => {
          inputs[p] = (mask >> idx) & 1 ? '1' : '0';
        });
        expect(ic20.evaluate(inputs, {}, inputs).outputs[yPin]).toBe(mask === 15 ? '0' : '1');
        expect(ic21.evaluate(inputs, {}, inputs).outputs[yPin]).toBe(mask === 15 ? '1' : '0');
      }
    }
  });

  it('verifies 74LS14 Schmitt trigger hysteresis across rising & falling analog voltages', () => {
    const circuit = createDefaultCircuit();
    circuit.ics.push({
      id: 'u1',
      icType: '74LS14',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });
    circuit.wires.push(
      { id: 'v', from: 'ic:u1:14', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g', from: 'ic:u1:7', to: 'pwr:gnd:0', color: 'black' },
      { id: 'in', from: 'analog:0', to: 'ic:u1:1', color: 'blue' },
      { id: 'out', from: 'ic:u1:2', to: 'led:0', color: 'red' },
    );

    const engine = new SimulationEngine(circuit, getICDefinition);
    // 0.5V -> input LOW -> output HIGH
    circuit.analogSources[0]!.voltage = 0.5;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('1');

    // Rise into deadband 1.3V (< 1.7V VT+) -> holds output HIGH
    circuit.analogSources[0]!.voltage = 1.3;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('1');

    // Rise past VT+ (1.8V) -> flips output LOW
    circuit.analogSources[0]!.voltage = 1.8;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('0');

    // Fall into deadband 1.3V (> 0.9V VT-) -> holds output LOW
    circuit.analogSources[0]!.voltage = 1.3;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('0');

    // Fall below VT- (0.8V) -> flips output HIGH
    circuit.analogSources[0]!.voltage = 0.8;
    expect(engine.setCircuit(circuit, false).ledLevels[0]).toBe('1');
  });

  it('generates combinational truth tables for basic multi-gate ICs', () => {
    expect(generateTruthTables(getICDefinition('74LS02')!)[0]?.rows).toHaveLength(4);
    expect(generateTruthTables(getICDefinition('74LS10')!)[0]?.rows).toHaveLength(8);
    expect(generateTruthTables(getICDefinition('74LS20')!)[0]?.rows).toHaveLength(16);
  });

  it('matches family-less 74xx searches (e.g. "7495" -> 74LS95) and resolves aliases', () => {
    const ic95 = getICDefinition('7495');
    const ic195 = getICDefinition('74LS195')!;
    expect(ic95?.id).toBe('74LS95');
    expect(matchesICQuery(ic95!, '7495')).toBe(true);
    expect(matchesICQuery(ic95!, '74LS 95')).toBe(true);
    expect(matchesICQuery(ic195, '7495')).toBe(false);
    expect(matchesICQuery(getICDefinition('74LS90')!, '7490')).toBe(true);
    expect(matchesICQuery(getICDefinition('74LS93')!, '7493')).toBe(true);
    expect(matchesICQuery(ic95!, '74hc')).toBe(false);
  });
});
