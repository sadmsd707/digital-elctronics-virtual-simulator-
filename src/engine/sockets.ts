import type { ICPackage } from '../ics/schema';
import { getPinCountForPackage } from './breadboard';
import type { ICRotation, TerminalId } from './types';

export const UNIVERSAL_SOCKET_ROWS = 9;
export const UNIVERSAL_SOCKET_COLS = 4;
export const UNIVERSAL_SOCKET_COUNT = UNIVERSAL_SOCKET_ROWS * UNIVERSAL_SOCKET_COLS; // up to 36 vertical sockets (4 per row)
export const UNIVERSAL_SOCKET_PIN_COUNT = 16;

export function universalSocketTerminalId(socketIndex: number, socketPin: number): TerminalId {
  return `sock:${socketIndex}:${socketPin}`;
}

export function parseUniversalSocketTerminalId(
  id: TerminalId,
): { socketIndex: number; socketPin: number } | null {
  if (!id.startsWith('sock:')) return null;
  const parts = id.split(':');
  if (parts.length !== 3) return null;
  const socketIndex = Number(parts[1]);
  const socketPin = Number(parts[2]);
  if (
    !Number.isInteger(socketIndex) ||
    socketIndex < 0 ||
    socketIndex >= UNIVERSAL_SOCKET_COUNT ||
    !Number.isInteger(socketPin) ||
    socketPin < 1 ||
    socketPin > UNIVERSAL_SOCKET_PIN_COUNT
  ) {
    return null;
  }
  return { socketIndex, socketPin };
}

/**
 * Maps an IC's physical pin (1..14 or 1..16) to the 16-pin Universal ZIF Socket pin (1..16).
 * Socket pins 1..8 run bottom left->right; 9..16 run top right->left.
 * DIP14 aligns pin 1 at socket pin 1 (bottom-left) and pin 14 at socket pin 16 (top-left)
 * when rotation === 0, leaving socket pins 8 & 9 unused.
 */
export function getSocketPinForICPin(
  pkg: ICPackage,
  rotation: ICRotation,
  pinNumber: number,
): number | null {
  if (rotation !== 0 && rotation !== 180) return null;
  const totalPins = getPinCountForPackage(pkg);
  const halfPins = totalPins / 2;
  if (pinNumber < 1 || pinNumber > totalPins) return null;

  if (rotation === 0) {
    if (pinNumber <= halfPins) {
      return pinNumber;
    }
    // Pin (halfPins+1) -> socket 17 - halfPins (10 for DIP14, 9 for DIP16)
    // Pin totalPins -> socket 16
    return UNIVERSAL_SOCKET_PIN_COUNT - (totalPins - pinNumber);
  }

  // Rotation 180° (notch facing right)
  if (pinNumber <= halfPins) {
    return UNIVERSAL_SOCKET_PIN_COUNT - (pinNumber - 1);
  }
  return pinNumber - halfPins;
}
