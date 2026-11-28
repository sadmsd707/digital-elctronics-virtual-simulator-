import React from 'react';
import type { TerminalId } from '../../engine/types';
import { getICDefinition } from '../../ics';
import { useCircuitStore } from '../../store/circuitStore';
import { useUIStore } from '../../store/uiStore';
import { getTerminalPosition, type Point2D } from '../../utils/breadboardLayout';
import { WIRE_COLOR_HEX } from './wireColors';
import { routeOrthogonalWire } from './wireRouter';

interface WireLayerSvgProps {
  socketRows: number;
  wireDragStart: TerminalId | null;
  wireDragPoint: Point2D | null;
  wireSnapPos: Point2D | null;
}

export const WireLayerSvg: React.FC<WireLayerSvgProps> = ({
  socketRows,
  wireDragStart,
  wireDragPoint,
  wireSnapPos,
}) => {
  const circuit = useCircuitStore((s) => s.circuit);
  const removeWire = useCircuitStore((s) => s.removeWire);
  const activeTool = useUIStore((s) => s.activeTool);
  const selectedWireId = useUIStore((s) => s.selectedWireId);
  const selectedWireColor = useUIStore((s) => s.selectedWireColor);
  const selectWire = useUIStore((s) => s.selectWire);

  let previewPath: string | null = null;
  if (wireDragStart && wireDragPoint) {
    const startPos = getTerminalPosition(wireDragStart, circuit, getICDefinition, socketRows);
    const endPos = wireSnapPos ?? wireDragPoint;
    if (startPos) {
      previewPath = routeOrthogonalWire(startPos, endPos, 0).pathD;
    }
  }

  return (
    <g aria-label="Jumper Wires">
      {circuit.wires.map((wire, idx) => {
        const fromPos = getTerminalPosition(wire.from, circuit, getICDefinition, socketRows);
        const toPos = getTerminalPosition(wire.to, circuit, getICDefinition, socketRows);
        if (!fromPos || !toPos) return null;

        const routed = routeOrthogonalWire(fromPos, toPos, idx);
        const strokeHex = WIRE_COLOR_HEX[wire.color];
        const isSelected = selectedWireId === wire.id;

        return (
          <g
            key={wire.id}
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              if (activeTool === 'delete') {
                removeWire(wire.id);
                if (isSelected) selectWire(null);
              } else {
                selectWire(isSelected ? null : wire.id);
              }
            }}
          >
            <path
              d={routed.pathD}
              fill="none"
              stroke={isSelected ? '#0284c7' : '#0f172a'}
              strokeWidth={isSelected ? 6.5 : 4.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={isSelected ? 0.9 : 0.35}
            />
            <path
              d={routed.pathD}
              fill="none"
              stroke={strokeHex}
              strokeWidth={2.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx={fromPos.x} cy={fromPos.y} r={3.2} fill={strokeHex} stroke="#0f172a" strokeWidth={0.8} />
            <circle cx={toPos.x} cy={toPos.y} r={3.2} fill={strokeHex} stroke="#0f172a" strokeWidth={0.8} />
            <path
              d={routed.pathD}
              fill="none"
              stroke="transparent"
              strokeWidth={13}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        );
      })}

      {previewPath && (
        <g pointerEvents="none">
          <path
            d={previewPath}
            fill="none"
            stroke={WIRE_COLOR_HEX[selectedWireColor]}
            strokeWidth={3}
            strokeDasharray="6 4"
            strokeLinecap="round"
          />
          {wireSnapPos && (
            <circle
              cx={wireSnapPos.x}
              cy={wireSnapPos.y}
              r={7.5}
              fill="none"
              stroke="#0284c7"
              strokeWidth={2}
            />
          )}
        </g>
      )}
    </g>
  );
};
