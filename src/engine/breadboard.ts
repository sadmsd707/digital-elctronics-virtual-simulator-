import type { ICPackage } from '../ics/schema';
import type { ICRotation, TerminalId } from './types';

export const BREADBOARD_COUNT = 2;
export const BREADBOARD_COLS = 65;

export const TOP_RAIL_ROWS = ['top_vcc', 'top_gnd'] as const;
export const UPPER_STRIP_ROWS = ['a', 'b', 'c', 'd', 'e'] as const;
export const LOWER_STRIP_ROWS = ['f', 'g', 'h', 'i', 'j'] as const;
export const BOTTOM_RAIL_ROWS = ['bot_vcc', 'bot_gnd'] as const;

export type BreadboardRow =
  | (typeof TOP_RAIL_ROWS)[number]
  | (typeof UPPER_STRIP_ROWS)[number]
  | (typeof LOWER_STRIP_ROWS)[number]
  | (typeof BOTTOM_RAIL_ROWS)[number];

export const ALL_BREADBOARD_ROWS: readonly BreadboardRow[] = [
  ...TOP_RAIL_ROWS,
  ...UPPER_STRIP_ROWS,
  ...LOWER_STRIP_ROWS,
  ...BOTTOM_RAIL_ROWS,
];

export interface ParsedBreadboardHole {
  board: number;
  row: BreadboardRow;
  col: number;
}

export function breadboardHoleId(board: number, row: BreadboardRow, col: number): TerminalId {
  return `bb:${board}:${row}:${col}`;
}

export function icPinTerminalId(icId: string, pinNumber: number): TerminalId {
  return `ic:${icId}:${pinNumber}`;
}

export function parseBreadboardHoleId(id: TerminalId): ParsedBreadboardHole | null {
  if (!id.startsWith('bb:')) return null;
  const parts = id.split(':');
  if (parts.length !== 4) return null;
  const board = Number(parts[1]);
  const row = parts[2] as BreadboardRow;
  const col = Number(parts[3]);
  if (
    !Number.isInteger(board) ||
    board < 0 ||
    board >= BREADBOARD_COUNT ||
    !Number.isInteger(col) ||
    col < 1 ||
    col > BREADBOARD_COLS ||
    !ALL_BREADBOARD_ROWS.includes(row)
  ) {
    return null;
  }
  return { board, row, col };
}

/**
 * Returns the canonical internal breadboard strip key for a hole.
 * - Power rails run horizontally across all columns of a rail on that board
 *   (all VCC rails share 'rail:vcc', all GND rails share 'rail:gnd').
 * - Terminal strips connect 5 vertical holes: (a..e) and (f..j) per column.
 */
export function getBreadboardStripKey(hole: ParsedBreadboardHole): string {
  if (hole.row === 'top_vcc' || hole.row === 'bot_vcc') {
    return 'rail:vcc';
  }
  if (hole.row === 'top_gnd' || hole.row === 'bot_gnd') {
    return 'rail:gnd';
  }
  const half = (UPPER_STRIP_ROWS as readonly string[]).includes(hole.row) ? 'upper' : 'lower';
  return `strip:${hole.board}:${half}:${hole.col}`;
}

export function isPowerRailStrip(row: BreadboardRow): 'vcc' | 'gnd' | null {
  if (row === 'top_vcc' || row === 'bot_vcc') return 'vcc';
  if (row === 'top_gnd' || row === 'bot_gnd') return 'gnd';
  return null;
}

export function getPinCountForPackage(pkg: ICPackage): number {
  return pkg === 'DIP14' ? 14 : 16;
}

export function getColumnSpanForPackage(pkg: ICPackage): number {
  return getPinCountForPackage(pkg) / 2;
}

/**
 * Maps a physical DIP pin (1..14 or 1..16) to a breadboard hole when the IC is
 * seated horizontally straddling the center trench (rotation 0 or 180).
 * Rotation 90 / 270 returns null (mounted on vertical socket without shorting strips).
 */
export function getBreadboardHoleForICPin(
  pkg: ICPackage,
  board: number,
  startCol: number,
  rotation: ICRotation,
  pinNumber: number,
): ParsedBreadboardHole | null {
  if (rotation !== 0 && rotation !== 180) return null;
  const totalPins = getPinCountForPackage(pkg);
  const halfPins = totalPins / 2;
  if (pinNumber < 1 || pinNumber > totalPins) return null;

  let row: BreadboardRow;
  let col: number;

  if (rotation === 0) {
    // Notch on left: pins 1..halfPins along bottom row 'f' left->right,
    // pins (halfPins+1)..totalPins along top row 'e' right->left.
    if (pinNumber <= halfPins) {
      row = 'f';
      col = startCol + (pinNumber - 1);
    } else {
      row = 'e';
      col = startCol + (totalPins - pinNumber);
    }
  } else {
    // Notch on right (180°): pins 1..halfPins along top row 'e' right->left,
    // pins (halfPins+1)..totalPins along bottom row 'f' left->right.
    if (pinNumber <= halfPins) {
      row = 'e';
      col = startCol + (halfPins - pinNumber);
    } else {
      row = 'f';
      col = startCol + (pinNumber - halfPins - 1);
    }
  }

  if (col < 1 || col > BREADBOARD_COLS || board < 0 || board >= BREADBOARD_COUNT) {
    return null;
  }

  return { board, row, col };
}
