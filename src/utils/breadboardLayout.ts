import {
  BREADBOARD_COLS,
  BREADBOARD_COUNT,
  getBreadboardHoleForICPin,
  getColumnSpanForPackage,
  getPinCountForPackage,
  parseBreadboardHoleId,
  type BreadboardRow,
} from '../engine/breadboard';
import {
  UNIVERSAL_SOCKET_COLS,
  UNIVERSAL_SOCKET_COUNT,
  UNIVERSAL_SOCKET_PIN_COUNT,
  UNIVERSAL_SOCKET_ROWS,
  getSocketPinForICPin,
  parseUniversalSocketTerminalId,
  universalSocketTerminalId,
} from '../engine/sockets';
import type { CircuitSpec, ICRotation, PlacedIC, TerminalId } from '../engine/types';
import type { ICDefinition, ICPackage } from '../ics/schema';

export const HOLE_PITCH = 15;
export const BOARD_ORIGIN_X = 240;
export const BOARD_MARGIN_X = 36;
export const BOARD_WIDTH = (BREADBOARD_COLS - 1) * HOLE_PITCH + BOARD_MARGIN_X * 2;
export const BOARD_HEIGHT = 300;
export const BOARD_Y_ORIGINS = [40, 370] as const;

// Clean Trainer Kit proportions matching user's faceplate layout:
// Top row: 8 red LEDs | Middle: 4 vertical Universal IC Sockets (expandable rows)
// Below sockets: +5V & GND horizontal rails | Bottom row: 8 switches + power/aux
export const CANVAS_WIDTH = 1280;
export const BASE_CANVAS_HEIGHT = 768;

export const SOCKET_ORIGIN_X = 112;
export const SOCKET_ORIGIN_Y = 176;
export const SOCKET_COL_PITCH = 272;
export const SOCKET_ROW_PITCH = 224;
export const SOCKET_WIDTH = 116;
export const SOCKET_HEIGHT = 186;
export const SOCKET_PIN_PITCH = 19;
export const SOCKET_PIN_COL_OFFSET = 36;

export const POWER_BUS_Y_OFFSET = 32; // offset below the last socket row

export const ROW_Y_OFFSETS: Record<BreadboardRow, number> = {
  top_vcc: 20,
  top_gnd: 36,
  a: 62,
  b: 78,
  c: 94,
  d: 110,
  e: 126,
  f: 174,
  g: 190,
  h: 206,
  i: 222,
  j: 238,
  bot_vcc: 264,
  bot_gnd: 280,
};

export interface Point2D {
  x: number;
  y: number;
}

export function getEffectiveSocketRows(circuit: CircuitSpec, requestedRows: number): number {
  let maxRow = Math.max(1, requestedRows);
  for (const ic of circuit.ics) {
    if (ic.placement.kind === 'socket') {
      const rowNeeded = Math.floor(ic.placement.socketIndex / UNIVERSAL_SOCKET_COLS) + 1;
      if (rowNeeded > maxRow) maxRow = rowNeeded;
    }
  }
  return Math.min(UNIVERSAL_SOCKET_ROWS, maxRow);
}

export function getCanvasHeight(socketRows: number, switchCount = 10): number {
  const extraInputRowHeight = switchCount > 10 ? 128 : 0;
  return BASE_CANVAS_HEIGHT + Math.max(0, socketRows - 1) * SOCKET_ROW_PITCH + extraInputRowHeight;
}

export function getSocketSectionBottom(socketRows: number): number {
  return SOCKET_ORIGIN_Y + (socketRows - 1) * SOCKET_ROW_PITCH + SOCKET_HEIGHT;
}

export function getSocketCenter(socketIndex: number): Point2D {
  const row = Math.floor(socketIndex / UNIVERSAL_SOCKET_COLS);
  const col = socketIndex % UNIVERSAL_SOCKET_COLS;
  return {
    x: SOCKET_ORIGIN_X + col * SOCKET_COL_PITCH + SOCKET_WIDTH / 2 + 64,
    y: SOCKET_ORIGIN_Y + row * SOCKET_ROW_PITCH + SOCKET_HEIGHT / 2,
  };
}

/**
 * Upright vertical 16-pin Universal IC Socket pin layout (notch at TOP):
 * - Pins 1..8 run top-to-bottom down the LEFT side
 * - Pins 9..16 run bottom-to-top up the RIGHT side
 */
export function getSocketPinPosition(socketIndex: number, socketPin: number): Point2D | null {
  if (
    socketIndex < 0 ||
    socketIndex >= UNIVERSAL_SOCKET_COUNT ||
    socketPin < 1 ||
    socketPin > UNIVERSAL_SOCKET_PIN_COUNT
  ) {
    return null;
  }
  const center = getSocketCenter(socketIndex);
  const startY = center.y - 3.5 * SOCKET_PIN_PITCH + 8;
  if (socketPin <= 8) {
    return {
      x: center.x - SOCKET_PIN_COL_OFFSET,
      y: startY + (socketPin - 1) * SOCKET_PIN_PITCH,
    };
  }
  return {
    x: center.x + SOCKET_PIN_COL_OFFSET,
    y: startY + (16 - socketPin) * SOCKET_PIN_PITCH,
  };
}

export function getBreadboardHolePosition(
  board: number,
  row: BreadboardRow,
  col: number,
): Point2D {
  const boardY = BOARD_Y_ORIGINS[board] ?? BOARD_Y_ORIGINS[0];
  return {
    x: BOARD_ORIGIN_X + BOARD_MARGIN_X + (col - 1) * HOLE_PITCH,
    y: boardY + ROW_Y_OFFSETS[row],
  };
}

export function getPowerSocketPosition(
  kind: 'vcc' | 'gnd',
  index: number,
  socketRows = 1,
): Point2D {
  const busTop = getSocketSectionBottom(socketRows) + POWER_BUS_Y_OFFSET;
  return {
    x: 170 + index * 86,
    y: kind === 'vcc' ? busTop + 26 : busTop + 68,
  };
}

export function getSwitchSocketPosition(index: number, socketRows = 1): Point2D {
  const deckTop = getSocketSectionBottom(socketRows) + POWER_BUS_Y_OFFSET + 114;
  const row = Math.floor(index / 10);
  const col = index % 10;
  return {
    x: 102 + col * 73,
    y: deckTop + 34 + row * 128,
  };
}

export function getButtonSocketPosition(index: number, socketRows = 1): Point2D {
  const deckTop = getSocketSectionBottom(socketRows) + POWER_BUS_Y_OFFSET + 114;
  return {
    x: 842 + index * 60,
    y: deckTop + 34,
  };
}

export function getClockSocketPosition(socketRows = 1): Point2D {
  const deckTop = getSocketSectionBottom(socketRows) + POWER_BUS_Y_OFFSET + 114;
  return {
    x: 974,
    y: deckTop + 34,
  };
}

export function getAnalogSocketPosition(socketRows = 1): Point2D {
  const deckTop = getSocketSectionBottom(socketRows) + POWER_BUS_Y_OFFSET + 114;
  return {
    x: 1054,
    y: deckTop + 34,
  };
}

export function getLedSocketPosition(index: number, ledCount = 10): Point2D {
  if (ledCount <= 10) {
    return {
      x: 102 + index * 70,
      y: 120,
    };
  }
  const row = Math.floor(index / 10);
  const col = index % 10;
  return {
    x: 102 + col * 70,
    y: row === 0 ? 91 : 141,
  };
}

export function getSevenSegSocketPosition(
  segId: number,
  pinIndex: number,
  mode: 'bcd' | 'raw' = 'bcd',
): Point2D {
  const centerX = segId === 0 ? 876 : 1072;
  if (mode === 'bcd') {
    const slot = pinIndex === 7 ? 4 : Math.min(3, pinIndex);
    return {
      x: centerX - 48 + slot * 24,
      y: 120,
    };
  }
  return {
    x: centerX - 63 + pinIndex * 18,
    y: 120,
  };
}

export function getICPinPosition(
  ic: PlacedIC,
  pkg: ICPackage,
  pinNumber: number,
): Point2D | null {
  const totalPins = getPinCountForPackage(pkg);
  const halfPins = totalPins / 2;
  if (pinNumber < 1 || pinNumber > totalPins) return null;

  if (ic.placement.kind === 'socket') {
    const socketPin = getSocketPinForICPin(pkg, ic.rotation, pinNumber);
    if (socketPin !== null) {
      return getSocketPinPosition(ic.placement.socketIndex, socketPin);
    }
    const center = getICCenter(ic, pkg);
    return getVerticalRotatedPinOffset(center, totalPins, halfPins, ic.rotation, pinNumber);
  }

  if (ic.placement.kind === 'breadboard') {
    if (ic.rotation === 0 || ic.rotation === 180) {
      const hole = getBreadboardHoleForICPin(
        pkg,
        ic.placement.board,
        ic.placement.col,
        ic.rotation,
        pinNumber,
      );
      if (hole) {
        return getBreadboardHolePosition(hole.board, hole.row, hole.col);
      }
    }
    const center = getICCenter(ic, pkg);
    return getVerticalRotatedPinOffset(center, totalPins, halfPins, ic.rotation, pinNumber);
  }

  return getVerticalRotatedPinOffset(
    { x: ic.placement.x, y: ic.placement.y },
    totalPins,
    halfPins,
    ic.rotation,
    pinNumber,
  );
}

function getVerticalRotatedPinOffset(
  center: Point2D,
  totalPins: number,
  halfPins: number,
  rotation: ICRotation,
  pinNumber: number,
): Point2D {
  const halfHeight = ((halfPins - 1) * SOCKET_PIN_PITCH) / 2;
  const halfColGap = SOCKET_PIN_COL_OFFSET;

  // Local coords in upright orientation (rotation 0, notch at TOP):
  // Pins 1..halfPins down left side; (halfPins+1)..totalPins up right side.
  let lx: number;
  let ly: number;
  if (pinNumber <= halfPins) {
    lx = -halfColGap;
    ly = -halfHeight + (pinNumber - 1) * SOCKET_PIN_PITCH;
  } else {
    lx = halfColGap;
    ly = -halfHeight + (totalPins - pinNumber) * SOCKET_PIN_PITCH;
  }

  const rad = (rotation * Math.PI) / 180;
  const cos = Math.round(Math.cos(rad));
  const sin = Math.round(Math.sin(rad));
  return {
    x: center.x + lx * cos - ly * sin,
    y: center.y + lx * sin + ly * cos,
  };
}

export function getICCenter(ic: PlacedIC, pkg: ICPackage): Point2D {
  if (ic.placement.kind === 'free') {
    return { x: ic.placement.x, y: ic.placement.y };
  }
  if (ic.placement.kind === 'socket') {
    const center = getSocketCenter(ic.placement.socketIndex);
    if (pkg === 'DIP14' && (ic.rotation === 0 || ic.rotation === 180)) {
      // Shift half pin-pitch upward so DIP14 pins 1..7 align with socket 1..7 and 8..14 with 10..16
      return { x: center.x, y: center.y - SOCKET_PIN_PITCH / 2 + 8 };
    }
    if (ic.rotation === 0 || ic.rotation === 180) {
      return { x: center.x, y: center.y + 8 };
    }
    return center;
  }
  const span = getColumnSpanForPackage(pkg);
  const startPos = getBreadboardHolePosition(ic.placement.board, 'e', ic.placement.col);
  const endPos = getBreadboardHolePosition(ic.placement.board, 'f', ic.placement.col + span - 1);
  return {
    x: (startPos.x + endPos.x) / 2,
    y: (startPos.y + endPos.y) / 2,
  };
}

export function getTerminalPosition(
  terminalId: TerminalId,
  circuit: CircuitSpec,
  icLookup: (id: string) => ICDefinition | undefined,
  socketRows = 1,
): Point2D | null {
  const sock = parseUniversalSocketTerminalId(terminalId);
  if (sock) {
    return getSocketPinPosition(sock.socketIndex, sock.socketPin);
  }

  const bb = parseBreadboardHoleId(terminalId);
  if (bb) {
    return getBreadboardHolePosition(bb.board, bb.row, bb.col);
  }

  if (terminalId.startsWith('pwr:vcc:')) {
    const idx = Number(terminalId.split(':')[2]);
    return Number.isInteger(idx) ? getPowerSocketPosition('vcc', idx, socketRows) : null;
  }
  if (terminalId.startsWith('pwr:gnd:')) {
    const idx = Number(terminalId.split(':')[2]);
    return Number.isInteger(idx) ? getPowerSocketPosition('gnd', idx, socketRows) : null;
  }
  if (terminalId.startsWith('sw:')) {
    const idx = Number(terminalId.split(':')[1]);
    return Number.isInteger(idx) ? getSwitchSocketPosition(idx, socketRows) : null;
  }
  if (terminalId.startsWith('btn:')) {
    const idx = Number(terminalId.split(':')[1]);
    return Number.isInteger(idx) ? getButtonSocketPosition(idx, socketRows) : null;
  }
  if (terminalId === 'clk:out') {
    return getClockSocketPosition(socketRows);
  }
  if (terminalId === 'analog:0') {
    return getAnalogSocketPosition(socketRows);
  }
  if (terminalId.startsWith('led:')) {
    const idx = Number(terminalId.split(':')[1]);
    return Number.isInteger(idx) ? getLedSocketPosition(idx, circuit.leds.length) : null;
  }
  if (terminalId.startsWith('seg:')) {
    const parts = terminalId.split(':');
    const segId = Number(parts[1]);
    const pinIdx = Number(parts[2]);
    const segMode = circuit.sevenSegments.find((s) => s.id === segId)?.mode ?? 'bcd';
    return Number.isInteger(segId) && Number.isInteger(pinIdx)
      ? getSevenSegSocketPosition(segId, pinIdx, segMode)
      : null;
  }
  if (terminalId.startsWith('ic:')) {
    const parts = terminalId.split(':');
    const icId = parts[1];
    const pinNum = Number(parts[2]);
    const ic = circuit.ics.find((item) => item.id === icId);
    if (!ic || !Number.isInteger(pinNum)) return null;
    const def = icLookup(ic.icType);
    return getICPinPosition(ic, def?.package ?? 'DIP14', pinNum);
  }

  return null;
}

export function snapPointToUniversalSocket(x: number, y: number, socketRows = 1): number | null {
  for (let idx = 0; idx < socketRows * UNIVERSAL_SOCKET_COLS; idx++) {
    const center = getSocketCenter(idx);
    if (
      Math.abs(x - center.x) <= SOCKET_WIDTH / 2 + 24 &&
      Math.abs(y - center.y) <= SOCKET_HEIGHT / 2 + 18
    ) {
      return idx;
    }
  }
  return null;
}

export function findNextAvailableSocket(ics: readonly PlacedIC[]): number {
  const used = new Set<number>();
  for (const ic of ics) {
    if (ic.placement.kind === 'socket') {
      used.add(ic.placement.socketIndex);
    }
  }
  for (let i = 0; i < UNIVERSAL_SOCKET_COUNT; i++) {
    if (!used.has(i)) return i;
  }
  return 0;
}

export function snapPointToBreadboardSlot(
  x: number,
  y: number,
  pkg: ICPackage,
): { board: number; col: number } | null {
  if (x < BOARD_ORIGIN_X || x > BOARD_ORIGIN_X + BOARD_WIDTH) {
    return null;
  }

  let matchedBoard = -1;
  for (let b = 0; b < BREADBOARD_COUNT; b++) {
    const by = BOARD_Y_ORIGINS[b]!;
    if (y >= by && y <= by + BOARD_HEIGHT) {
      matchedBoard = b;
      break;
    }
  }
  if (matchedBoard === -1) return null;

  const span = getColumnSpanForPackage(pkg);
  const rawCenterCol = (x - BOARD_ORIGIN_X - BOARD_MARGIN_X) / HOLE_PITCH + 1;
  const rawStartCol = Math.round(rawCenterCol - (span - 1) / 2);
  const maxStartCol = BREADBOARD_COLS - span + 1;
  const col = Math.max(1, Math.min(maxStartCol, rawStartCol));

  return { board: matchedBoard, col };
}

export function findNextAvailableBreadboardSlot(
  ics: readonly PlacedIC[],
  pkg: ICPackage,
  icLookup: (id: string) => ICDefinition | undefined,
): { board: number; col: number } {
  const span = getColumnSpanForPackage(pkg);
  const maxStartCol = BREADBOARD_COLS - span + 1;

  for (let board = 0; board < BREADBOARD_COUNT; board++) {
    const occupiedCols = new Set<number>();
    for (const ic of ics) {
      if (ic.placement.kind !== 'breadboard' || ic.placement.board !== board) continue;
      const def = icLookup(ic.icType);
      const icSpan = getColumnSpanForPackage(def?.package ?? 'DIP14');
      for (let c = ic.placement.col - 1; c <= ic.placement.col + icSpan; c++) {
        occupiedCols.add(c);
      }
    }

    for (let col = 2; col <= maxStartCol; col++) {
      let fits = true;
      for (let offset = 0; offset < span; offset++) {
        if (occupiedCols.has(col + offset)) {
          fits = false;
          break;
        }
      }
      if (fits) return { board, col };
    }
  }

  return { board: 0, col: 2 };
}

export interface HitTerminalResult {
  terminalId: TerminalId;
  pos: Point2D;
  label: string;
}

export function hitTestTerminal(
  x: number,
  y: number,
  circuit: CircuitSpec,
  icLookup: (id: string) => ICDefinition | undefined,
  socketRows = 1,
  radius = 10,
): HitTerminalResult | null {
  const r2 = radius * radius;

  // 1. Placed IC pins first
  for (let i = circuit.ics.length - 1; i >= 0; i--) {
    const ic = circuit.ics[i]!;
    const def = icLookup(ic.icType);
    if (!def) continue;
    for (const pin of def.pins) {
      const pos = getICPinPosition(ic, def.package, pin.number);
      if (!pos) continue;
      const dx = x - pos.x;
      const dy = y - pos.y;
      if (dx * dx + dy * dy <= r2) {
        return {
          terminalId: `ic:${ic.id}:${pin.number}`,
          pos,
          label: `${ic.label ?? def.id} Pin ${pin.number} (${pin.name})`,
        };
      }
    }
  }

  // 2. Universal IC Socket pins
  const visibleSockets = socketRows * UNIVERSAL_SOCKET_COLS;
  for (let socketIdx = 0; socketIdx < visibleSockets; socketIdx++) {
    const c = getSocketCenter(socketIdx);
    if (Math.abs(x - c.x) > SOCKET_WIDTH / 2 + 12 || Math.abs(y - c.y) > SOCKET_HEIGHT / 2 + 12) {
      continue;
    }
    const seatedIc = circuit.ics.find(
      (item) => item.placement.kind === 'socket' && item.placement.socketIndex === socketIdx,
    );
    const seatedPkg = seatedIc ? icLookup(seatedIc.icType)?.package : undefined;

    for (let pin = 1; pin <= UNIVERSAL_SOCKET_PIN_COUNT; pin++) {
      // Unused bottom slots (8, 9) when a 14-pin IC is seated in a 16-pin universal socket
      if (
        seatedIc &&
        seatedPkg === 'DIP14' &&
        (seatedIc.rotation === 0 || seatedIc.rotation === 180) &&
        (pin === 8 || pin === 9)
      ) {
        continue;
      }
      const pos = getSocketPinPosition(socketIdx, pin);
      if (!pos) continue;
      if ((x - pos.x) ** 2 + (y - pos.y) ** 2 <= r2) {
        return {
          terminalId: universalSocketTerminalId(socketIdx, pin),
          pos,
          label: `SKT ${socketIdx + 1} Pin ${pin}`,
        };
      }
    }
  }

  // 3. Horizontal +5V and GND bus rail sockets (12 sockets each)
  for (let i = 0; i < 12; i++) {
    const vPos = getPowerSocketPosition('vcc', i, socketRows);
    if ((x - vPos.x) ** 2 + (y - vPos.y) ** 2 <= r2) {
      return { terminalId: `pwr:vcc:${i}`, pos: vPos, label: `+5V Rail (${i + 1})` };
    }
    const gPos = getPowerSocketPosition('gnd', i, socketRows);
    if ((x - gPos.x) ** 2 + (y - gPos.y) ** 2 <= r2) {
      return { terminalId: `pwr:gnd:${i}`, pos: gPos, label: `GND Rail (${i + 1})` };
    }
  }

  // 4. Bottom Switch, Button, Clock, and Analog output sockets
  for (const sw of circuit.switches) {
    const pos = getSwitchSocketPosition(sw.id, socketRows);
    if ((x - pos.x) ** 2 + (y - pos.y) ** 2 <= r2) {
      return { terminalId: `sw:${sw.id}`, pos, label: `${sw.label} Output` };
    }
  }
  for (const btn of circuit.buttons) {
    const pos = getButtonSocketPosition(btn.id, socketRows);
    if ((x - pos.x) ** 2 + (y - pos.y) ** 2 <= r2) {
      return { terminalId: `btn:${btn.id}`, pos, label: `${btn.label} Output` };
    }
  }
  const clkPos = getClockSocketPosition(socketRows);
  if ((x - clkPos.x) ** 2 + (y - clkPos.y) ** 2 <= r2) {
    return { terminalId: 'clk:out', pos: clkPos, label: 'Clock Output (CLK)' };
  }
  const analogPos = getAnalogSocketPosition(socketRows);
  if ((x - analogPos.x) ** 2 + (y - analogPos.y) ** 2 <= r2) {
    return { terminalId: 'analog:0', pos: analogPos, label: 'Analog Voltage (V_IN)' };
  }

  // 5. Top Red LED & 7-Segment Display input sockets
  for (const led of circuit.leds) {
    const pos = getLedSocketPosition(led.id, circuit.leds.length);
    if ((x - pos.x) ** 2 + (y - pos.y) ** 2 <= r2) {
      return { terminalId: `led:${led.id}`, pos, label: `${led.label} Input` };
    }
  }
  for (const seg of circuit.sevenSegments) {
    const activePins =
      seg.mode === 'bcd'
        ? [
            { idx: 0, label: 'A(1)' },
            { idx: 1, label: 'B(2)' },
            { idx: 2, label: 'C(4)' },
            { idx: 3, label: 'D(8)' },
            { idx: 7, label: 'DP' },
          ]
        : [
            { idx: 0, label: 'a' },
            { idx: 1, label: 'b' },
            { idx: 2, label: 'c' },
            { idx: 3, label: 'd' },
            { idx: 4, label: 'e' },
            { idx: 5, label: 'f' },
            { idx: 6, label: 'g' },
            { idx: 7, label: 'dp' },
          ];

    for (const item of activePins) {
      const pos = getSevenSegSocketPosition(seg.id, item.idx, seg.mode);
      if ((x - pos.x) ** 2 + (y - pos.y) ** 2 <= r2) {
        return {
          terminalId: `seg:${seg.id}:${item.idx}`,
          pos,
          label: `${seg.label} ${item.label}`,
        };
      }
    }
  }

  return null;
}
