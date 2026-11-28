import React, { memo } from 'react';
import {
  UNIVERSAL_SOCKET_COLS,
  UNIVERSAL_SOCKET_PIN_COUNT,
  parseUniversalSocketTerminalId,
} from '../../engine/sockets';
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

const StaticUniversalSockets = memo(function StaticUniversalSockets({
  socketRows,
}: UniversalSocketsSvgProps) {
  const socketCount = socketRows * UNIVERSAL_SOCKET_COLS;
  const socketIndices = Array.from({ length: socketCount }, (_, i) => i);
  const pinNums = Array.from({ length: UNIVERSAL_SOCKET_PIN_COUNT }, (_, i) => i + 1);

  return (
    <g aria-label="Universal IC Sockets">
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

            {/* 16 Vertical Pin Contacts (1..8 left top->bottom, 9..16 right bottom->top) */}
            {pinNums.map((pin) => {
              const p = getSocketPinPosition(socketIdx, pin);
              if (!p) return null;
              const isLeft = pin <= 8;
              return (
                <g key={pin}>
                  <rect
                    x={p.x - 5}
                    y={p.y - 5}
                    width={10}
                    height={10}
                    rx={2.2}
                    fill="#fbbf24"
                    stroke="#78350f"
                    strokeWidth={0.9}
                  />
                  <circle cx={p.x} cy={p.y} r={2.2} fill="#0f172a" />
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
                </g>
              );
            })}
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

  const occupied = new Set(
    ics
      .filter((ic) => ic.placement.kind === 'socket')
      .map((ic) => (ic.placement as { kind: 'socket'; socketIndex: number }).socketIndex),
  );

  const hoverSock = hoveredTerminalId ? parseUniversalSocketTerminalId(hoveredTerminalId) : null;
  const hoverPinPos = hoverSock
    ? getSocketPinPosition(hoverSock.socketIndex, hoverSock.socketPin)
    : null;

  return (
    <g>
      <StaticUniversalSockets socketRows={socketRows} />

      {placingIcType &&
        Array.from({ length: socketCount }, (_, i) => {
          if (occupied.has(i)) return null;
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
