import { describe, expect, it } from 'vitest';
import { compileNetlist, resolveTerminalToNet } from '../../engine/netlistCompiler';
import { getICDefinition } from '../../ics';
import { createDefaultCircuit } from '../../store/circuitStore';

describe('netlistCompiler', () => {
  it('connects vertical 5-hole strips separately across the center trench', () => {
    const circuit = createDefaultCircuit();
    circuit.wires.push({
      id: 'w1',
      from: 'bb:0:a:10',
      to: 'sw:0',
      color: 'blue',
    });
    circuit.wires.push({
      id: 'w2',
      from: 'bb:0:f:10',
      to: 'led:0',
      color: 'green',
    });

    const compiled = compileNetlist(circuit, getICDefinition);
    const holeA = resolveTerminalToNet('bb:0:a:10', compiled.terminalToNet, compiled.stripToNet);
    const holeE = resolveTerminalToNet('bb:0:e:10', compiled.terminalToNet, compiled.stripToNet);
    const holeF = resolveTerminalToNet('bb:0:f:10', compiled.terminalToNet, compiled.stripToNet);
    const holeJ = resolveTerminalToNet('bb:0:j:10', compiled.terminalToNet, compiled.stripToNet);

    expect(holeA).toBeDefined();
    expect(holeA).toBe(holeE);
    expect(holeF).toBeDefined();
    expect(holeF).toBe(holeJ);
    expect(holeA).not.toBe(holeF);
  });

  it('seats DIP14 IC pins into breadboard rows f (1..7) and e (8..14) at rotation 0', () => {
    const circuit = createDefaultCircuit();
    circuit.ics.push({
      id: 'u1',
      icType: '74LS00',
      rotation: 0,
      placement: { kind: 'breadboard', board: 0, col: 5 },
    });

    const compiled = compileNetlist(circuit, getICDefinition);
    const pin1Net = compiled.terminalToNet['ic:u1:1'];
    const pin7Net = compiled.terminalToNet['ic:u1:7'];
    const pin8Net = compiled.terminalToNet['ic:u1:8'];
    const pin14Net = compiled.terminalToNet['ic:u1:14'];

    expect(pin1Net).toBe(resolveTerminalToNet('bb:0:j:5', compiled.terminalToNet, compiled.stripToNet));
    expect(pin7Net).toBe(resolveTerminalToNet('bb:0:j:11', compiled.terminalToNet, compiled.stripToNet));
    expect(pin8Net).toBe(resolveTerminalToNet('bb:0:a:11', compiled.terminalToNet, compiled.stripToNet));
    expect(pin14Net).toBe(resolveTerminalToNet('bb:0:a:5', compiled.terminalToNet, compiled.stripToNet));
  });

  it('flips pin placement cleanly at rotation 180 and isolates 90 deg rotation', () => {
    const circuit = createDefaultCircuit();
    circuit.ics.push({
      id: 'u1',
      icType: '74LS00',
      rotation: 180,
      placement: { kind: 'breadboard', board: 0, col: 5 },
    });
    circuit.ics.push({
      id: 'u2',
      icType: '74LS04',
      rotation: 90,
      placement: { kind: 'breadboard', board: 1, col: 10 },
    });

    const compiled = compileNetlist(circuit, getICDefinition);
    // At 180°, pin 14 is bottom-right (f, col 11) and pin 1 is top-right (e, col 11)
    expect(compiled.terminalToNet['ic:u1:1']).toBe(
      resolveTerminalToNet('bb:0:a:11', compiled.terminalToNet, compiled.stripToNet),
    );
    expect(compiled.terminalToNet['ic:u1:14']).toBe(
      resolveTerminalToNet('bb:0:j:11', compiled.terminalToNet, compiled.stripToNet),
    );

    // At 90°, pins are not shorted together into the same breadboard strip
    expect(compiled.terminalToNet['ic:u2:1']).not.toBe(compiled.terminalToNet['ic:u2:2']);
  });

  it('maps DIP14 and DIP16 pins into 16-pin Universal IC Sockets cleanly', () => {
    const circuit = createDefaultCircuit();
    circuit.ics.push({
      id: 'u1',
      icType: '74LS00',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 2 },
    });

    const compiled = compileNetlist(circuit, getICDefinition);
    // DIP14 pin 1 -> socket pin 1; pin 7 -> socket pin 7; pin 8 -> socket pin 10; pin 14 -> socket pin 16
    expect(compiled.terminalToNet['ic:u1:1']).toBe(compiled.terminalToNet['sock:2:1']);
    expect(compiled.terminalToNet['ic:u1:7']).toBe(compiled.terminalToNet['sock:2:7']);
    expect(compiled.terminalToNet['ic:u1:8']).toBe(compiled.terminalToNet['sock:2:10']);
    expect(compiled.terminalToNet['ic:u1:14']).toBe(compiled.terminalToNet['sock:2:16']);
    // Unused socket pins 8 & 9 remain isolated
    expect(compiled.terminalToNet['sock:2:8']).not.toBe(compiled.terminalToNet['ic:u1:7']);
    expect(compiled.terminalToNet['sock:2:9']).not.toBe(compiled.terminalToNet['ic:u1:8']);
  });

  it('keeps resistive bridges on separate nets instead of merging them', () => {
    const circuit = createDefaultCircuit();
    circuit.resistors.push({
      id: 'r1',
      from: 'pwr:vcc:0',
      to: 'sw:0',
      ohms: 4700,
    });

    const compiled = compileNetlist(circuit, getICDefinition);
    expect(compiled.terminalToNet['pwr:vcc:0']).not.toBe(compiled.terminalToNet['sw:0']);
    expect(compiled.bridges).toHaveLength(1);
  });
});
