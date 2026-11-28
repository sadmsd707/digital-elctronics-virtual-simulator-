import { describe, expect, it } from 'vitest';
import { SimulationEngine } from '../../engine/simulator';
import { EXAMPLE_CIRCUITS } from '../../examples';
import { getICDefinition } from '../../ics';
import { decodeCircuitFromHash, deserializeCircuitFromJson, encodeCircuitToHash, serializeCircuitToJson } from '../../utils/serialization';

describe('Example Circuits & Serialization', () => {
  it('simulates Full Adder example circuit accurately', () => {
    const ex = EXAMPLE_CIRCUITS.find((e) => e.id === 'full-adder')!;
    const circuit = ex.build();
    const engine = new SimulationEngine(circuit, getICDefinition);

    for (let a = 0; a <= 1; a++) {
      for (let b = 0; b <= 1; b++) {
        for (let cin = 0; cin <= 1; cin++) {
          circuit.switches[0]!.high = a === 1;
          circuit.switches[1]!.high = b === 1;
          circuit.switches[2]!.high = cin === 1;
          const snap = engine.setCircuit(circuit, false);
          const expectedSum = (a ^ b ^ cin) === 1 ? '1' : '0';
          const expectedCout = a + b + cin >= 2 ? '1' : '0';
          expect(snap.ledLevels[0]).toBe(expectedSum);
          expect(snap.ledLevels[1]).toBe(expectedCout);
        }
      }
    }
  });

  it('simulates SR Latch (74LS02 NOR) Set, Hold, and Reset', () => {
    const ex = EXAMPLE_CIRCUITS.find((e) => e.id === 'sr-latch-nor')!;
    const circuit = ex.build();
    const engine = new SimulationEngine(circuit, getICDefinition);

    // Initially S=1, R=0 -> Q=1, Q#=0
    expect(engine.getSnapshot().ledLevels[0]).toBe('1');
    expect(engine.getSnapshot().ledLevels[1]).toBe('0');

    // Release S=0, R=0 -> Holds Q=1
    circuit.switches[1]!.high = false;
    let snap = engine.setCircuit(circuit, false);
    expect(snap.ledLevels[0]).toBe('1');
    expect(snap.ledLevels[1]).toBe('0');

    // Assert R=1, S=0 -> Resets Q=0, Q#=1
    circuit.switches[0]!.high = true;
    snap = engine.setCircuit(circuit, false);
    expect(snap.ledLevels[0]).toBe('0');
    expect(snap.ledLevels[1]).toBe('1');
  });

  it('simulates 74LS93 Ripple Counter & 74LS90 Decade Counter + 7-Seg', () => {
    const ex93 = EXAMPLE_CIRCUITS.find((e) => e.id === 'ripple-counter-93')!.build();
    const eng93 = new SimulationEngine(ex93, getICDefinition);
    for (let i = 0; i < 5; i++) {
      ex93.clock.level = '1';
      eng93.setCircuit(ex93, false);
      ex93.clock.level = '0';
      eng93.setCircuit(ex93, false);
    }
    const snap93 = eng93.getSnapshot();
    const val93 =
      (snap93.ledLevels[0] === '1' ? 1 : 0) |
      (snap93.ledLevels[1] === '1' ? 2 : 0) |
      (snap93.ledLevels[2] === '1' ? 4 : 0) |
      (snap93.ledLevels[3] === '1' ? 8 : 0);
    expect(val93).toBe(5);

    const ex90 = EXAMPLE_CIRCUITS.find((e) => e.id === 'decade-counter-7seg')!.build();
    const eng90 = new SimulationEngine(ex90, getICDefinition);
    for (let i = 0; i < 10; i++) {
      ex90.clock.level = '1';
      eng90.setCircuit(ex90, false);
      ex90.clock.level = '0';
      eng90.setCircuit(ex90, false);
    }
    const snap90 = eng90.getSnapshot();
    expect(snap90.sevenSegLevels[0]?.slice(0, 4)).toEqual(['0', '0', '0', '0']);
  });

  it('simulates 3-to-8 Decoder, 4-bit Comparator, and Shift-Register LED Chaser', () => {
    const dec = EXAMPLE_CIRCUITS.find((e) => e.id === 'decoder-3to8')!.build();
    dec.switches[0]!.high = true; // 1
    dec.switches[1]!.high = false; // 0
    dec.switches[2]!.high = true; // 4 -> Y5# active low
    const decSnap = new SimulationEngine(dec, getICDefinition).getSnapshot();
    expect(decSnap.ledLevels[5]).toBe('0');
    expect(decSnap.ledLevels[0]).toBe('1');

    const cmp = EXAMPLE_CIRCUITS.find((e) => e.id === 'comparator-4bit')!.build();
    cmp.switches[3]!.high = true; // A = 8, B = 0 -> A > B
    const cmpSnap = new SimulationEngine(cmp, getICDefinition).getSnapshot();
    expect(cmpSnap.ledLevels[0]).toBe('1');
    expect(cmpSnap.ledLevels[1]).toBe('0');
    expect(cmpSnap.ledLevels[2]).toBe('0');

    const sr = EXAMPLE_CIRCUITS.find((e) => e.id === 'shift-reg-chaser')!.build();
    const srEng = new SimulationEngine(sr, getICDefinition);
    sr.clock.level = '1';
    let srSnap = srEng.setCircuit(sr, false);
    expect(srSnap.ledLevels[0]).toBe('1');
    sr.clock.level = '0';
    srEng.setCircuit(sr, false);
    sr.switches[0]!.high = false;
    sr.clock.level = '1';
    srSnap = srEng.setCircuit(sr, false);
    expect([srSnap.ledLevels[0], srSnap.ledLevels[1]]).toEqual(['0', '1']);
  });

  it('roundtrips circuits through JSON and URL hash serialization', () => {
    const original = EXAMPLE_CIRCUITS[0]!.build();
    const json = serializeCircuitToJson(original, 'full-adder');
    const parsed = deserializeCircuitFromJson(json);
    expect(parsed.ics).toHaveLength(3);
    expect(parsed.wires).toHaveLength(original.wires.length);

    const hash = encodeCircuitToHash(original);
    const decoded = decodeCircuitFromHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.ics.map((i) => i.icType)).toEqual(['74LS86', '74LS08', '74LS32']);
  });
});
