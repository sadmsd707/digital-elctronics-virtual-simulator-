import React, { memo } from 'react';
import { getColumnSpanForPackage } from '../../engine/breadboard';
import type { PlacedIC } from '../../engine/types';
import { getICDefinition } from '../../ics';
import type { LogicLevel } from '../../ics/schema';
import { useCircuitStore } from '../../store/circuitStore';
import { useSimulationStore } from '../../store/simulationStore';
import { useUIStore } from '../../store/uiStore';
import {
  HOLE_PITCH,
  SOCKET_PIN_PITCH,
  getICCenter,
  getICPinPosition,
} from '../../utils/breadboardLayout';

interface ICChipSvgProps {
  ic: PlacedIC;
  onBeginDragIC: (ic: PlacedIC, e: React.PointerEvent<SVGGElement>) => void;
}

function levelColor(level: LogicLevel | undefined): string {
  switch (level) {
    case '1':
      return '#ef4444';
    case '0':
      return '#2563eb';
    case 'Z':
      return '#94a3b8';
    default:
      return '#f59e0b';
  }
}

export const ICChipSvg: React.FC<ICChipSvgProps> = memo(function ICChipSvg({
  ic,
  onBeginDragIC,
}) {
  const def = getICDefinition(ic.icType);
  const selectedIcId = useUIStore((s) => s.selectedIcId);
  const activeTool = useUIStore((s) => s.activeTool);
  const selectIc = useUIStore((s) => s.selectIc);
  const removeIC = useCircuitStore((s) => s.removeIC);
  const unpowered = useSimulationStore((s) => s.snapshot.unpoweredIcIds.includes(ic.id));
  const powerOn = useSimulationStore((s) => s.snapshot.powerOn);
  const pinLevels = useSimulationStore((s) => s.snapshot.pinLevels);

  if (!def) return null;

  const isSelected = selectedIcId === ic.id;
  const span = getColumnSpanForPackage(def.package);
  const center = getICCenter(ic, def.package);
  const pitch = ic.placement.kind === 'breadboard' ? HOLE_PITCH : SOCKET_PIN_PITCH;
  const bodyLength = (span - 1) * pitch + 16;
  const bodyWidth = 36;

  // Socket & free ICs default to upright vertical orientation at rotation 0/180
  const isVertical =
    ic.placement.kind === 'breadboard'
      ? ic.rotation === 90 || ic.rotation === 270
      : ic.rotation === 0 || ic.rotation === 180;

  const rectW = isVertical ? bodyWidth : bodyLength;
  const rectH = isVertical ? bodyLength : bodyWidth;

  let notchCx = center.x;
  let notchCy = center.y;
  let pin1DotX = center.x;
  let pin1DotY = center.y;

  if (ic.placement.kind === 'breadboard') {
    if (ic.rotation === 0) {
      notchCx = center.x - rectW / 2;
      pin1DotX = center.x - rectW / 2 + 10;
      pin1DotY = center.y + rectH / 2 - 8;
    } else if (ic.rotation === 180) {
      notchCx = center.x + rectW / 2;
      pin1DotX = center.x + rectW / 2 - 10;
      pin1DotY = center.y - rectH / 2 + 8;
    } else if (ic.rotation === 90) {
      notchCy = center.y - rectH / 2;
      pin1DotX = center.x - rectW / 2 + 8;
      pin1DotY = center.y - rectH / 2 + 10;
    } else {
      notchCy = center.y + rectH / 2;
      pin1DotX = center.x + rectW / 2 - 8;
      pin1DotY = center.y + rectH / 2 - 10;
    }
  } else {
    // Upright vertical DIP orientation (0: notch top, 90: notch right, 180: notch bottom, 270: notch left)
    if (ic.rotation === 0) {
      notchCy = center.y - rectH / 2;
      pin1DotX = center.x - rectW / 2 + 8;
      pin1DotY = center.y - rectH / 2 + 10;
    } else if (ic.rotation === 180) {
      notchCy = center.y + rectH / 2;
      pin1DotX = center.x + rectW / 2 - 8;
      pin1DotY = center.y + rectH / 2 - 10;
    } else if (ic.rotation === 90) {
      notchCx = center.x + rectW / 2;
      pin1DotX = center.x + rectW / 2 - 10;
      pin1DotY = center.y - rectH / 2 + 8;
    } else {
      notchCx = center.x - rectW / 2;
      pin1DotX = center.x - rectW / 2 + 10;
      pin1DotY = center.y + rectH / 2 - 8;
    }
  }

  return (
    <g role="button" tabIndex={0} aria-label={`${ic.label ?? def.id} (${def.id})`}>
      {/* Pins extending into universal socket pads with exact IC pin numbers (1..14 or 1..16) */}
      {def.pins.map((pin) => {
        const pos = getICPinPosition(ic, def.package, pin.number);
        if (!pos) return null;
        const level = pinLevels[`${ic.id}:${pin.number}`] ?? 'Z';
        const halfPins = def.pins.length / 2;
        const isLeftPin =
          ic.rotation === 0
            ? pin.number <= halfPins
            : ic.rotation === 180
              ? pin.number > halfPins
              : false;
        const isRightPin =
          ic.rotation === 0
            ? pin.number > halfPins
            : ic.rotation === 180
              ? pin.number <= halfPins
              : false;
        const isTopPin =
          ic.rotation === 90
            ? pin.number > halfPins
            : ic.rotation === 270
              ? pin.number <= halfPins
              : false;
        const isBottomPin =
          ic.rotation === 90
            ? pin.number <= halfPins
            : ic.rotation === 270
              ? pin.number > halfPins
              : false;

        const pinLabelColor =
          pin.type === 'power'
            ? 'fill-red-600 dark:fill-red-400'
            : pin.type === 'gnd'
              ? 'fill-blue-600 dark:fill-blue-400'
              : 'fill-slate-700 dark:fill-slate-300';

        return (
          <g key={pin.number} className="cursor-crosshair">
            <title>{`Pin ${pin.number}: ${pin.name} (${pin.type})`}</title>
            <line
              x1={pos.x}
              y1={pos.y}
              x2={isVertical ? center.x : pos.x}
              y2={isVertical ? pos.y : center.y}
              stroke="#94a3b8"
              strokeWidth={4}
              strokeLinecap="round"
            />
            <circle
              cx={pos.x}
              cy={pos.y}
              r={4.8}
              fill={levelColor(level)}
              stroke={pin.type === 'power' ? '#dc2626' : pin.type === 'gnd' ? '#2563eb' : '#0f172a'}
              strokeWidth={pin.type === 'power' || pin.type === 'gnd' ? 1.6 : 1.1}
            />
            {(isLeftPin || isRightPin || isTopPin || isBottomPin) && (
              <text
                x={isLeftPin ? pos.x - 13 : isRightPin ? pos.x + 13 : pos.x}
                y={isTopPin ? pos.y - 10 : isBottomPin ? pos.y + 14 : pos.y + 3}
                textAnchor="middle"
                fontSize={8.5}
                fontWeight={700}
                className={`${pinLabelColor} select-none font-mono pointer-events-none`}
              >
                {pin.number}
              </text>
            )}
          </g>
        );
      })}

      {/* DIP epoxy package body */}
      <rect
        x={center.x - rectW / 2}
        y={center.y - rectH / 2}
        width={rectW}
        height={rectH}
        rx={4}
        fill="#1e293b"
        stroke={isSelected ? '#0284c7' : unpowered && powerOn ? '#f59e0b' : '#334155'}
        strokeWidth={isSelected ? 2.6 : unpowered && powerOn ? 2 : 1.3}
        className="cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          if (activeTool === 'delete') {
            e.stopPropagation();
            removeIC(ic.id);
            if (isSelected) selectIc(null);
            return;
          }
          onBeginDragIC(ic, e);
        }}
      />

      {/* Orientation notch + Pin 1 white dot */}
      <circle cx={notchCx} cy={notchCy} r={4.5} fill="#0f172a" stroke="#475569" strokeWidth={1} />
      <circle cx={pin1DotX} cy={pin1DotY} r={2.3} fill="#e2e8f0" />

      {/* Chip part number */}
      <text
        x={center.x}
        y={center.y + 3.5}
        textAnchor="middle"
        fontSize={10.5}
        fontWeight={700}
        fill="#f8fafc"
        className="select-none font-mono pointer-events-none"
        transform={isVertical ? `rotate(-90 ${center.x} ${center.y})` : undefined}
      >
        {def.id}
      </text>

      {/* Instance designator + pin count badge */}
      <text
        x={center.x}
        y={center.y - rectH / 2 - 7}
        textAnchor="middle"
        fontSize={9}
        fontWeight={700}
        className="fill-slate-700 dark:fill-slate-300 select-none font-mono pointer-events-none"
      >
        {ic.label ?? ic.id} ({def.pins.length}P)
      </text>

      {/* NO POWER warning badge */}
      {unpowered && powerOn && (
        <g transform={`translate(${center.x}, ${center.y + rectH / 2 + 11})`}>
          <rect
            x={-29}
            y={-7}
            width={58}
            height={14}
            rx={3}
            fill="#f59e0b"
            stroke="#78350f"
            strokeWidth={0.8}
          />
          <text
            x={0}
            y={3}
            textAnchor="middle"
            fontSize={7.5}
            fontWeight={800}
            fill="#111827"
            className="select-none font-sans"
          >
            NO POWER
          </text>
        </g>
      )}
    </g>
  );
});
