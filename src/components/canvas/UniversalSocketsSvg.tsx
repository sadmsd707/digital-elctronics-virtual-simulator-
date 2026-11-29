import React, { memo } from 'react';
import {
  UNIVERSAL_SOCKET_COLS,
  UNIVERSAL_SOCKET_PIN_COUNT,
  parseUniversalSocketTerminalId,
} from '../../engine/sockets';
import { getICDefinition } from '../../ics';
import { useCircuitStore } from '../../store/circuitStore';
import { useUIStore } from '../../store/uiStore';
import {
  SOCKET_HEIGHT,
  SOCKET_WIDTH,
  getSocketCenter,
  getSocketPinPosition,
} from '../../utils/breadboardLayout';

interface UniversalSocketsSvgProps {
  socketRows: number;
}

const StaticSocketShells = memo(function StaticSocketShells({
  socketRows,
}: UniversalSocketsSvgProps) {
  const socketCount = socketRows * UNIVERSAL_SOCKET_COLS;
  const socketIndices = Array.from({ length: socketCount }, (_, i) => i);

  return (
    <g aria-label="Universal IC Socket Housings">
      {socketIndices.map((socketIdx) => {
        const c = getSocketCenter(socketIdx);
        const left = c.x - SOCKET_WIDTH / 2;
        const top = c.y - SOCKET_HEIGHT / 2;

        return (
          <g key={socketIdx}>
            {/* Upright Vertical Universal 16-Pin ZIF Socket Housing */}
            <rect
              x={left}
              y={top}
              width={SOCKET_WIDTH}
              height={SOCKET_HEIGHT}
              rx={8}
              className="fill-slate-50 stroke-slate-400 dark:fill-slate-800 dark:stroke-slate-600"
              strokeWidth={1.6}
            />

            {/* Top ZIF locking handle / Pin-1 notch indicator */}
            <rect
              x={c.x - 18}
              y={top + 5}
              width={36}
              height={9}
              rx={3}
              className="fill-slate-300 stroke-slate-400 dark:fill-slate-600 dark:stroke-slate-500"
              strokeWidth={0.9}
            />
            <circle cx={c.x - 12} cy={top + 9.5} r={2} fill="#0f172a" />

            {/* Inner vertical IC seating cavity */}
            <rect
              x={c.x - 20}
              y={top + 20}
              width={40}
              height={SOCKET_HEIGHT - 28}
              rx={4}
              className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700"
              strokeWidth={1.1}
            />

            {/* Socket designator label */}
            <text
              x={c.x}
              y={c.y + 8}
              textAnchor="middle"
              fontSize={10}
              fontWeight={700}
              className="fill-slate-400 dark:fill-slate-500 select-none font-mono"
            >
              SKT {socketIdx + 1}
            </text>
          </g>
        );
      })}
    </g>
  );
});

export const UniversalSocketsSvg: React.FC<UniversalSocketsSvgProps> = ({ socketRows }) => {
  const hoveredTerminalId = useUIStore((s) => s.hoveredTerminalId);
  const placingIcType = useUIStore((s) => s.placingIcType);
  const ics = useCircuitStore((s) => s.circuit.ics);
  const socketCount = socketRows * UNIVERSAL_SOCKET_COLS;
  const pinNums = Array.from({ length: UNIVERSAL_SOCKET_PIN_COUNT }, (_, i) => i + 1);

  const occupiedMap = new Map<number, { pkg: 'DIP14' | 'DIP16' }>();
  for (const ic of ics) {
    if (ic.placement.kind === 'socket') {
      const def = getICDefinition(ic.icType);
      occupiedMap.set(ic.placement.socketIndex, {
        pkg: def?.package ?? 'DIP14',
      });
    }
  }

  const hoverSock = hoveredTerminalId ? parseUniversalSocketTerminalId(hoveredTerminalId) : null;
  const hoverPinPos = hoverSock
    ? getSocketPinPosition(hoverSock.socketIndex, hoverSock.socketPin)
    : null;

  return (
    <g aria-label="Universal IC Sockets">
      <StaticSocketShells socketRows={socketRows} />

      {/* Socket Pin Contacts: show 1..16 numbers only on empty sockets;
          when occupied by a DIP14 IC, dim unused bottom pads 8 & 9 and let ICChipSvg render 1..14 */}
      {Array.from({ length: socketCount }, (_, socketIdx) => {
        const occupant = occupiedMap.get(socketIdx);
        const isDip14Seated = occupant?.pkg === 'DIP14';

        return (
          <g key={`pins-${socketIdx}`}>
            {pinNums.map((pin) => {
              const p = getSocketPinPosition(socketIdx, pin);
              if (!p) return null;
              const isUnusedDip14Slot = isDip14Seated && (pin === 8 || pin === 9);
              const isLeft = pin <= 8;

              return (
                <g key={pin} opacity={isUnusedDip14Slot ? 0.22 : 1}>
                  <rect
                    x={p.x - 5}
                    y={p.y - 5}
                    width={10}
                    height={10}
                    rx={2.2}
                    fill={isUnusedDip14Slot ? '#cbd5e1' : '#fbbf24'}
                    stroke={isUnusedDip14Slot ? '#94a3b8' : '#78350f'}
                    strokeWidth={0.9}
                  />
                  <circle cx={p.x} cy={p.y} r={2.2} fill="#0f172a" />
                  {!occupant && (
                    <text
                      x={isLeft ? p.x - 12 : p.x + 12}
                      y={p.y + 3}
                      textAnchor="middle"
                      fontSize={8}
                      fontWeight={600}
                      className="fill-slate-500 dark:fill-slate-400 select-none font-mono"
                    >
                      {pin}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}

      {placingIcType &&
        Array.from({ length: socketCount }, (_, i) => {
          if (occupiedMap.has(i)) return null;
          const c = getSocketCenter(i);
          return (
            <rect
              key={`avail-${i}`}
              pointerEvents="none"
              x={c.x - SOCKET_WIDTH / 2 - 4}
              y={c.y - SOCKET_HEIGHT / 2 - 4}
              width={SOCKET_WIDTH + 8}
              height={SOCKET_HEIGHT + 8}
              rx={10}
              fill="none"
              stroke="#0284c7"
              strokeWidth={2}
              strokeDasharray="5 3"
              opacity={0.85}
            />
          );
        })}

      {hoverPinPos && (
        <circle
          pointerEvents="none"
          cx={hoverPinPos.x}
          cy={hoverPinPos.y}
          r={8}
          fill="none"
          stroke="#0284c7"
          strokeWidth={2}
        />
      )}
    </g>
  );
};
