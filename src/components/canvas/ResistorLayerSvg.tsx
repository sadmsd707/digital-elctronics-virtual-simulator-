import React from 'react';
import type { TerminalId } from '../../engine/types';
import { getICDefinition } from '../../ics';
import { useCircuitStore } from '../../store/circuitStore';
import { useUIStore } from '../../store/uiStore';
import { getTerminalPosition, type Point2D } from '../../utils/breadboardLayout';

interface ResistorLayerSvgProps {
  socketRows: number;
  resistorDragStart: TerminalId | null;
  resistorDragPoint: Point2D | null;
}

function drawResistorBody(from: Point2D, to: Point2D) {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const angleDeg = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
  return { mx, my, angleDeg };
}

export const ResistorLayerSvg: React.FC<ResistorLayerSvgProps> = ({
  socketRows,
  resistorDragStart,
  resistorDragPoint,
}) => {
  const circuit = useCircuitStore((s) => s.circuit);
  const removeResistor = useCircuitStore((s) => s.removeResistor);
  const activeTool = useUIStore((s) => s.activeTool);

  const previewStart = resistorDragStart
    ? getTerminalPosition(resistorDragStart, circuit, getICDefinition, socketRows)
    : null;

  return (
    <g aria-label="Pull-up and Pull-down Resistors">
      {circuit.resistors.map((res) => {
        const fromPos = getTerminalPosition(res.from, circuit, getICDefinition, socketRows);
        const toPos = getTerminalPosition(res.to, circuit, getICDefinition, socketRows);
        if (!fromPos || !toPos) return null;
        const { mx, my, angleDeg } = drawResistorBody(fromPos, toPos);

        return (
          <g
            key={res.id}
            className="cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              if (activeTool === 'delete') {
                removeResistor(res.id);
              }
            }}
          >
            {/* Leads */}
            <line
              x1={fromPos.x}
              y1={fromPos.y}
              x2={toPos.x}
              y2={toPos.y}
              stroke="#64748b"
              strokeWidth={2.2}
            />
            {/* Axial resistor body (4.7kΩ yellow-violet-red-gold) */}
            <g transform={`translate(${mx}, ${my}) rotate(${angleDeg})`}>
              <rect
                x={-13}
                y={-5}
                width={26}
                height={10}
                rx={3}
                fill="#fde68a"
                stroke="#92400e"
                strokeWidth={1}
              />
              <rect x={-8} y={-5} width={2.5} height={10} fill="#eab308" />
              <rect x={-3} y={-5} width={2.5} height={10} fill="#7e22ce" />
              <rect x={2} y={-5} width={2.5} height={10} fill="#ef4444" />
              <rect x={7.5} y={-5} width={2} height={10} fill="#ca8a04" />
            </g>
            <circle cx={fromPos.x} cy={fromPos.y} r={3} fill="#475569" />
            <circle cx={toPos.x} cy={toPos.y} r={3} fill="#475569" />
            <title>Resistor {(res.ohms / 1000).toFixed(1)}kΩ (Click in Erase mode to remove)</title>
          </g>
        );
      })}

      {previewStart && resistorDragPoint && (
        <line
          pointerEvents="none"
          x1={previewStart.x}
          y1={previewStart.y}
          x2={resistorDragPoint.x}
          y2={resistorDragPoint.y}
          stroke="#d97706"
          strokeWidth={2.5}
          strokeDasharray="5 3"
        />
      )}
    </g>
  );
};
