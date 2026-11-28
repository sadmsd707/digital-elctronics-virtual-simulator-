import type { CircuitSpec } from '../engine/types';
import { createDefaultCircuit } from '../store/circuitStore';

export interface ExampleCircuit {
  id: string;
  name: string;
  description: string;
  build: () => CircuitSpec;
}

function withBase(): CircuitSpec {
  const c = createDefaultCircuit();
  c.powerOn = true;
  return c;
}

export const EXAMPLE_HALF_FULL_ADDER: ExampleCircuit = {
  id: 'full-adder',
  name: 'Full Adder (74LS86 + 74LS08 + 74LS32)',
  description: 'SW0=A, SW1=B, SW2=Cin → LED0=SUM, LED1=COUT',
  build: () => {
    const c = withBase();
    c.ics.push(
      { id: 'u1', icType: '74LS86', label: 'U1', rotation: 0, placement: { kind: 'socket', socketIndex: 0 } },
      { id: 'u2', icType: '74LS08', label: 'U2', rotation: 0, placement: { kind: 'socket', socketIndex: 1 } },
      { id: 'u3', icType: '74LS32', label: 'U3', rotation: 0, placement: { kind: 'socket', socketIndex: 2 } },
    );
    c.wires.push(
      { id: 'p1', from: 'ic:u1:14', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g1', from: 'ic:u1:7', to: 'pwr:gnd:0', color: 'black' },
      { id: 'p2', from: 'ic:u2:14', to: 'pwr:vcc:2', color: 'red' },
      { id: 'g2', from: 'ic:u2:7', to: 'pwr:gnd:2', color: 'black' },
      { id: 'p3', from: 'ic:u3:14', to: 'pwr:vcc:5', color: 'red' },
      { id: 'g3', from: 'ic:u3:7', to: 'pwr:gnd:5', color: 'black' },

      { id: 'w1', from: 'sw:0', to: 'ic:u1:1', color: 'blue' },
      { id: 'w2', from: 'sw:1', to: 'ic:u1:2', color: 'green' },
      { id: 'w3', from: 'ic:u1:3', to: 'ic:u1:4', color: 'blue' },
      { id: 'w4', from: 'sw:2', to: 'ic:u1:5', color: 'orange' },
      { id: 'w5', from: 'ic:u1:6', to: 'led:0', color: 'red' },

      { id: 'w6', from: 'sw:0', to: 'ic:u2:1', color: 'blue' },
      { id: 'w7', from: 'sw:1', to: 'ic:u2:2', color: 'green' },
      { id: 'w8', from: 'ic:u1:3', to: 'ic:u2:4', color: 'purple' },
      { id: 'w9', from: 'sw:2', to: 'ic:u2:5', color: 'orange' },

      { id: 'w10', from: 'ic:u2:3', to: 'ic:u3:1', color: 'yellow' },
      { id: 'w11', from: 'ic:u2:6', to: 'ic:u3:2', color: 'yellow' },
      { id: 'w12', from: 'ic:u3:3', to: 'led:1', color: 'red' },
    );
    return c;
  },
};

export const EXAMPLE_SR_LATCH_NOR: ExampleCircuit = {
  id: 'sr-latch-nor',
  name: 'SR Latch (74LS02 NOR)',
  description: 'SW0=Reset, SW1=Set → LED0=Q, LED1=Q#',
  build: () => {
    const c = withBase();
    c.switches[1]!.high = true; // initialize Q=1 cleanly
    c.ics.push({
      id: 'u1',
      icType: '74LS02',
      label: 'U1',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });
    c.wires.push(
      { id: 'p1', from: 'ic:u1:14', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g1', from: 'ic:u1:7', to: 'pwr:gnd:0', color: 'black' },
      { id: 'w1', from: 'sw:0', to: 'ic:u1:2', color: 'blue' },
      { id: 'w2', from: 'sw:1', to: 'ic:u1:5', color: 'green' },
      { id: 'w3', from: 'ic:u1:1', to: 'ic:u1:6', color: 'yellow' },
      { id: 'w4', from: 'ic:u1:4', to: 'ic:u1:3', color: 'orange' },
      { id: 'w5', from: 'ic:u1:1', to: 'led:0', color: 'red' },
      { id: 'w6', from: 'ic:u1:4', to: 'led:1', color: 'purple' },
    );
    return c;
  },
};

export const EXAMPLE_RIPPLE_COUNTER_93: ExampleCircuit = {
  id: 'ripple-counter-93',
  name: '4-Bit Binary Counter (74LS93)',
  description: 'CLK steps 0–15 on LED0–LED3; SW0=Reset (VCC=5, GND=10)',
  build: () => {
    const c = withBase();
    c.ics.push({
      id: 'u1',
      icType: '74LS93',
      label: 'U1',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });
    c.wires.push(
      { id: 'p1', from: 'ic:u1:5', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g1', from: 'ic:u1:10', to: 'pwr:gnd:0', color: 'black' },
      { id: 'clk', from: 'clk:out', to: 'ic:u1:14', color: 'orange' },
      { id: 'casc', from: 'ic:u1:12', to: 'ic:u1:1', color: 'yellow' },
      { id: 'r1', from: 'sw:0', to: 'ic:u1:2', color: 'blue' },
      { id: 'r2', from: 'sw:0', to: 'ic:u1:3', color: 'blue' },
      { id: 'qa', from: 'ic:u1:12', to: 'led:0', color: 'red' },
      { id: 'qb', from: 'ic:u1:9', to: 'led:1', color: 'red' },
      { id: 'qc', from: 'ic:u1:8', to: 'led:2', color: 'red' },
      { id: 'qd', from: 'ic:u1:11', to: 'led:3', color: 'red' },
    );
    return c;
  },
};

export const EXAMPLE_DECADE_COUNTER_7SEG: ExampleCircuit = {
  id: 'decade-counter-7seg',
  name: 'Decade Counter + 7-Seg (74LS90)',
  description: 'CLK counts 0–9 on DISP0 (BCD mode); SW0=Reset0, SW1=Set9',
  build: () => {
    const c = withBase();
    c.ics.push({
      id: 'u1',
      icType: '74LS90',
      label: 'U1',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });
    c.wires.push(
      { id: 'p1', from: 'ic:u1:5', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g1', from: 'ic:u1:10', to: 'pwr:gnd:0', color: 'black' },
      { id: 'clk', from: 'clk:out', to: 'ic:u1:14', color: 'orange' },
      { id: 'casc', from: 'ic:u1:12', to: 'ic:u1:1', color: 'yellow' },
      { id: 'r01', from: 'sw:0', to: 'ic:u1:2', color: 'blue' },
      { id: 'r02', from: 'sw:0', to: 'ic:u1:3', color: 'blue' },
      { id: 'r91', from: 'sw:1', to: 'ic:u1:6', color: 'purple' },
      { id: 'r92', from: 'sw:1', to: 'ic:u1:7', color: 'purple' },
      { id: 's0', from: 'ic:u1:12', to: 'seg:0:0', color: 'green' },
      { id: 's1', from: 'ic:u1:9', to: 'seg:0:1', color: 'green' },
      { id: 's2', from: 'ic:u1:8', to: 'seg:0:2', color: 'green' },
      { id: 's3', from: 'ic:u1:11', to: 'seg:0:3', color: 'green' },
      { id: 'l0', from: 'ic:u1:12', to: 'led:0', color: 'red' },
      { id: 'l1', from: 'ic:u1:9', to: 'led:1', color: 'red' },
      { id: 'l2', from: 'ic:u1:8', to: 'led:2', color: 'red' },
      { id: 'l3', from: 'ic:u1:11', to: 'led:3', color: 'red' },
    );
    return c;
  },
};

export const EXAMPLE_DECODER_3TO8: ExampleCircuit = {
  id: 'decoder-3to8',
  name: '3-to-8 Decoder (74LS138)',
  description: 'SW0..SW2 select active-low output on LED0..LED7',
  build: () => {
    const c = withBase();
    c.ics.push({
      id: 'u1',
      icType: '74LS138',
      label: 'U1',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });
    c.wires.push(
      { id: 'p1', from: 'ic:u1:16', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g1', from: 'ic:u1:8', to: 'pwr:gnd:0', color: 'black' },
      { id: 'en1', from: 'ic:u1:6', to: 'pwr:vcc:1', color: 'red' },
      { id: 'en2', from: 'ic:u1:4', to: 'pwr:gnd:1', color: 'black' },
      { id: 'en3', from: 'ic:u1:5', to: 'pwr:gnd:1', color: 'black' },
      { id: 'a', from: 'sw:0', to: 'ic:u1:1', color: 'blue' },
      { id: 'b', from: 'sw:1', to: 'ic:u1:2', color: 'green' },
      { id: 'c', from: 'sw:2', to: 'ic:u1:3', color: 'yellow' },
      { id: 'y0', from: 'ic:u1:15', to: 'led:0', color: 'red' },
      { id: 'y1', from: 'ic:u1:14', to: 'led:1', color: 'red' },
      { id: 'y2', from: 'ic:u1:13', to: 'led:2', color: 'red' },
      { id: 'y3', from: 'ic:u1:12', to: 'led:3', color: 'red' },
      { id: 'y4', from: 'ic:u1:11', to: 'led:4', color: 'red' },
      { id: 'y5', from: 'ic:u1:10', to: 'led:5', color: 'red' },
      { id: 'y6', from: 'ic:u1:9', to: 'led:6', color: 'red' },
      { id: 'y7', from: 'ic:u1:7', to: 'led:7', color: 'red' },
    );
    return c;
  },
};

export const EXAMPLE_COMPARATOR_4BIT: ExampleCircuit = {
  id: 'comparator-4bit',
  name: '4-Bit Comparator (74LS85)',
  description: 'A=SW3..SW0, B=SW7..SW4 → LED0(A>B), LED1(A=B), LED2(A<B)',
  build: () => {
    const c = withBase();
    c.ics.push({
      id: 'u1',
      icType: '74LS85',
      label: 'U1',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });
    c.wires.push(
      { id: 'p1', from: 'ic:u1:16', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g1', from: 'ic:u1:8', to: 'pwr:gnd:0', color: 'black' },
      { id: 'ieq', from: 'ic:u1:3', to: 'pwr:vcc:1', color: 'red' },
      { id: 'ilt', from: 'ic:u1:2', to: 'pwr:gnd:1', color: 'black' },
      { id: 'igt', from: 'ic:u1:4', to: 'pwr:gnd:1', color: 'black' },
      { id: 'a0', from: 'sw:0', to: 'ic:u1:10', color: 'blue' },
      { id: 'a1', from: 'sw:1', to: 'ic:u1:12', color: 'blue' },
      { id: 'a2', from: 'sw:2', to: 'ic:u1:13', color: 'blue' },
      { id: 'a3', from: 'sw:3', to: 'ic:u1:15', color: 'blue' },
      { id: 'b0', from: 'sw:4', to: 'ic:u1:9', color: 'green' },
      { id: 'b1', from: 'sw:5', to: 'ic:u1:11', color: 'green' },
      { id: 'b2', from: 'sw:6', to: 'ic:u1:14', color: 'green' },
      { id: 'b3', from: 'sw:7', to: 'ic:u1:1', color: 'green' },
      { id: 'ogt', from: 'ic:u1:5', to: 'led:0', color: 'red' },
      { id: 'oeq', from: 'ic:u1:6', to: 'led:1', color: 'yellow' },
      { id: 'olt', from: 'ic:u1:7', to: 'led:2', color: 'orange' },
    );
    return c;
  },
};

export const EXAMPLE_SHIFT_REG_CHASER: ExampleCircuit = {
  id: 'shift-reg-chaser',
  name: 'Shift-Register LED Chaser (74LS194)',
  description: 'SW0=Serial Data, CLK shifts pattern right across LED0..LED3',
  build: () => {
    const c = withBase();
    c.switches[0]!.high = true;
    c.ics.push({
      id: 'u1',
      icType: '74LS194',
      label: 'U1',
      rotation: 0,
      placement: { kind: 'socket', socketIndex: 0 },
    });
    c.wires.push(
      { id: 'p1', from: 'ic:u1:16', to: 'pwr:vcc:0', color: 'red' },
      { id: 'g1', from: 'ic:u1:8', to: 'pwr:gnd:0', color: 'black' },
      { id: 'clr', from: 'ic:u1:1', to: 'pwr:vcc:1', color: 'red' },
      { id: 's0', from: 'ic:u1:9', to: 'pwr:vcc:1', color: 'red' },
      { id: 's1', from: 'ic:u1:10', to: 'pwr:gnd:1', color: 'black' },
      { id: 'sr', from: 'sw:0', to: 'ic:u1:2', color: 'blue' },
      { id: 'sl', from: 'pwr:gnd:1', to: 'ic:u1:7', color: 'black' },
      { id: 'pa', from: 'pwr:gnd:1', to: 'ic:u1:3', color: 'black' },
      { id: 'pb', from: 'pwr:gnd:1', to: 'ic:u1:4', color: 'black' },
      { id: 'pc', from: 'pwr:gnd:1', to: 'ic:u1:5', color: 'black' },
      { id: 'pd', from: 'pwr:gnd:1', to: 'ic:u1:6', color: 'black' },
      { id: 'clk', from: 'clk:out', to: 'ic:u1:11', color: 'orange' },
      { id: 'qa', from: 'ic:u1:15', to: 'led:0', color: 'red' },
      { id: 'qb', from: 'ic:u1:14', to: 'led:1', color: 'red' },
      { id: 'qc', from: 'ic:u1:13', to: 'led:2', color: 'red' },
      { id: 'qd', from: 'ic:u1:12', to: 'led:3', color: 'red' },
    );
    return c;
  },
};

export const EXAMPLE_CIRCUITS: readonly ExampleCircuit[] = [
  EXAMPLE_HALF_FULL_ADDER,
  EXAMPLE_SR_LATCH_NOR,
  EXAMPLE_RIPPLE_COUNTER_93,
  EXAMPLE_DECADE_COUNTER_7SEG,
  EXAMPLE_DECODER_3TO8,
  EXAMPLE_COMPARATOR_4BIT,
  EXAMPLE_SHIFT_REG_CHASER,
];
