import type { LogicLevel } from '../ics/schema';
import type { DriverStrength } from './types';

/**
 * IEEE-style 4-value combinational primitives over '0' | '1' | 'Z' | 'X'.
 * Any 'Z' on an input behaves as 'X' (unknown) unless explicitly handled.
 */
function normalizeInput(v: LogicLevel | undefined): '0' | '1' | 'X' {
  if (v === '0' || v === '1') return v;
  return 'X';
}

export function not4(a: LogicLevel | undefined): LogicLevel {
  const na = normalizeInput(a);
  if (na === '0') return '1';
  if (na === '1') return '0';
  return 'X';
}

export function and4(inputs: readonly (LogicLevel | undefined)[]): LogicLevel {
  let hasUnknown = false;
  for (const raw of inputs) {
    const v = normalizeInput(raw);
    if (v === '0') return '0'; // Dominant 0
    if (v === 'X') hasUnknown = true;
  }
  return hasUnknown ? 'X' : '1';
}

export function nand4(inputs: readonly (LogicLevel | undefined)[]): LogicLevel {
  return not4(and4(inputs));
}

export function or4(inputs: readonly (LogicLevel | undefined)[]): LogicLevel {
  let hasUnknown = false;
  for (const raw of inputs) {
    const v = normalizeInput(raw);
    if (v === '1') return '1'; // Dominant 1
    if (v === 'X') hasUnknown = true;
  }
  return hasUnknown ? 'X' : '0';
}

export function nor4(inputs: readonly (LogicLevel | undefined)[]): LogicLevel {
  return not4(or4(inputs));
}

export function xor4(a: LogicLevel | undefined, b: LogicLevel | undefined): LogicLevel {
  const na = normalizeInput(a);
  const nb = normalizeInput(b);
  if (na === 'X' || nb === 'X') return 'X';
  return na === nb ? '0' : '1';
}

export function xnor4(a: LogicLevel | undefined, b: LogicLevel | undefined): LogicLevel {
  return not4(xor4(a, b));
}

export function isPosedge(prev: LogicLevel | undefined, curr: LogicLevel | undefined): boolean {
  return prev === '0' && curr === '1';
}

export function isNegedge(prev: LogicLevel | undefined, curr: LogicLevel | undefined): boolean {
  return prev === '1' && curr === '0';
}

export function toStrongDriver(level: LogicLevel): DriverStrength {
  switch (level) {
    case '0':
      return 'strong0';
    case '1':
      return 'strong1';
    case 'Z':
      return 'hiZ';
    case 'X':
      return 'strongX';
  }
}

export function isStrongDriver(strength: DriverStrength): boolean {
  return strength === 'strong0' || strength === 'strong1' || strength === 'strongX';
}
