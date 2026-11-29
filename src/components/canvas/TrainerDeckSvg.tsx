import React from 'react';
import type { LogicLevel } from '../../ics/schema';
import { useCircuitStore } from '../../store/circuitStore';
import { useSimulationStore } from '../../store/simulationStore';
import {
  CANVAS_WIDTH,
  POWER_BUS_Y_OFFSET,
  getAnalogSocketPosition,
  getButtonSocketPosition,
  getClockSocketPosition,
  getLedSocketPosition,
  getPowerSocketPosition,
  getSevenSegSocketPosition,
  getSocketSectionBottom,
  getSwitchSocketPosition,
} from '../../utils/breadboardLayout';

interface TrainerDeckSvgProps {
  socketRows: number;
}

const BCD_SEGMENT_MASK: readonly number[] = [
  0b1111110, // 0
  0b0110000, // 1
  0b1101101, // 2
  0b1111001, // 3
  0b0110011, // 4
  0b1011011, // 5
  0b1011111, // 6
  0b1110000, // 7
  0b1111111, // 8
  0b1111011, // 9
  0b1110111, // A
  0b0011111, // b
  0b1001110, // C
  0b0111101, // d
  0b1001111, // E
  0b1000111, // F
];

function decodeBcdNibble(bits: readonly (LogicLevel | undefined)[]): number | null {
  const anyDriven = bits.some((b) => b === '0' || b === '1');
  if (!anyDriven) return null;
  if (bits.some((b) => b === 'X')) return -1;
  let val = 0;
  for (let i = 0; i < 4; i++) {
    if (bits[i] === '1') val |= 1 << i;
  }
  return BCD_SEGMENT_MASK[val] ?? 0;
}

function SevenSegDigit({
  x,
  y,
  mask,
  dp,
  powerOn,
}: {
  x: number;
  y: number;
  mask: number | null;
  dp?: boolean;
  powerOn: boolean;
}) {
  const active = (bitIdx: number) =>
    powerOn && mask !== null && mask >= 0 && Boolean((mask >> (6 - bitIdx)) & 1);
  const segColor = (on: boolean) => {
    if (powerOn && mask === -1) return '#f59e0b';
    return on ? '#ef4444' : '#3b0712';
  };

  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* a (top) */}
      <rect x={5} y={2} width={18} height={3.8} rx={1.5} fill={segColor(active(0))} />
      {/* b (top-right) */}
      <rect x={23} y={5} width={3.8} height={15} rx={1.5} fill={segColor(active(1))} />
      {/* c (bot-right) */}
      <rect x={23} y={23} width={3.8} height={15} rx={1.5} fill={segColor(active(2))} />
      {/* d (bottom) */}
      <rect x={5} y={38} width={18} height={3.8} rx={1.5} fill={segColor(active(3))} />
      {/* e (bot-left) */}
      <rect x={1} y={23} width={3.8} height={15} rx={1.5} fill={segColor(active(4))} />
      {/* f (top-left) */}
      <rect x={1} y={5} width={3.8} height={15} rx={1.5} fill={segColor(active(5))} />
      {/* g (middle) */}
      <rect x={5} y={20} width={18} height={3.8} rx={1.5} fill={segColor(active(6) || mask === -1)} />
      {/* decimal point */}
      <circle cx={30} cy={40} r={2.2} fill={powerOn && dp ? '#ef4444' : '#3b0712'} />
    </g>
  );
}

function getLedFill(level: LogicLevel, powerOn: boolean): string {
  if (!powerOn || level === '0' || level === 'Z') {
    return '#7f1d1d';
  }
  if (level === 'X') {
    return '#f59e0b';
  }
  return '#ef4444';
}

export const TrainerDeckSvg: React.FC<TrainerDeckSvgProps> = ({ socketRows }) => {
  const powerOn = useCircuitStore((s) => s.circuit.powerOn);
  const switches = useCircuitStore((s) => s.circuit.switches);
  const buttons = useCircuitStore((s) => s.circuit.buttons);
  const analogSources = useCircuitStore((s) => s.circuit.analogSources);
  const clock = useCircuitStore((s) => s.circuit.clock);
  const leds = useCircuitStore((s) => s.circuit.leds);
  const sevenSegments = useCircuitStore((s) => s.circuit.sevenSegments);

  const togglePower = useCircuitStore((s) => s.togglePower);
  const toggleSwitch = useCircuitStore((s) => s.toggleSwitch);
  const setButtonPressed = useCircuitStore((s) => s.setButtonPressed);
  const pulseClock = useCircuitStore((s) => s.pulseClock);
  const setSevenSegMode = useCircuitStore((s) => s.setSevenSegMode);

  const ledLevels = useSimulationStore((s) => s.snapshot.ledLevels);
  const sevenSegLevels = useSimulationStore((s) => s.snapshot.sevenSegLevels);

  const busTop = getSocketSectionBottom(socketRows) + POWER_BUS_Y_OFFSET;
  const vccY = busTop + 26;
  const gndY = busTop + 68;
  const bottomDeckTop = busTop + 114;

  const railIndices = Array.from({ length: 12 }, (_, i) => i);
  const analogV = analogSources[0]?.voltage ?? 0;

  return (
    <g aria-label="Trainer Kit Peripherals">
      {/* TOP BAR: Configurable Output LEDs (default 10) + 2 Single-Digit 7-Segment Displays */}
      <rect
        x={68}
        y={34}
        width={CANVAS_WIDTH - 136}
        height={leds.length > 10 ? 122 : 112}
        rx={10}
        className="fill-slate-50/85 stroke-slate-200 dark:fill-slate-800/70 dark:stroke-slate-700"
        strokeWidth={1.2}
      />
      <text
        x={84}
        y={leds.length > 10 ? 46 : 50}
        fontSize={9.5}
        fontWeight={700}
        className="fill-slate-500 dark:fill-slate-400 select-none tracking-wider"
      >
        OUTPUT LEDs ({leds.length})
      </text>

      {leds.map((led) => {
        const compact = leds.length > 10;
        const sock = getLedSocketPosition(led.id, leds.length);
        const level = ledLevels[led.id] ?? 'Z';
        const lit = powerOn && level === '1';
        const fill = getLedFill(level, powerOn);
        const ledR = compact ? 7.5 : 10;
        const ledCy = compact ? sock.y - 19 : 86;
        const labelY = compact ? sock.y - 31 : 64;
        const levelY = compact ? sock.y - 16 : 90;
        const levelX = sock.x + (compact ? 11.5 : 15);
        const sockR = compact ? 5 : 5.8;

        return (
          <g key={led.id}>
            <text
              x={sock.x}
              y={labelY}
              textAnchor="middle"
              fontSize={compact ? 8 : 9}
              fontWeight={700}
              className="fill-slate-700 dark:fill-slate-300 select-none font-mono"
            >
              L{led.id}
            </text>
            {lit && <circle cx={sock.x} cy={ledCy} r={compact ? 11 : 15} fill="#ef4444" opacity={0.32} />}
            <circle
              cx={sock.x}
              cy={ledCy}
              r={ledR}
              fill={fill}
              stroke={lit ? '#b91c1c' : '#334155'}
              strokeWidth={1.5}
            />
            {lit && (
              <circle
                cx={sock.x - (compact ? 2 : 2.8)}
                cy={ledCy - (compact ? 2.2 : 3.5)}
                r={compact ? 1.8 : 2.4}
                fill="#fecaca"
                opacity={0.85}
              />
            )}
            <text
              x={levelX}
              y={levelY}
              fontSize={compact ? 8 : 8.5}
              fontWeight={700}
              fill={
                !powerOn
                  ? '#64748b'
                  : level === '1'
                    ? '#dc2626'
                    : level === '0'
                      ? '#2563eb'
                      : level === 'X'
                        ? '#d97706'
                        : '#64748b'
              }
              className="select-none font-mono"
            >
              {powerOn ? level : '-'}
            </text>
            <line
              x1={sock.x}
              y1={ledCy + ledR}
              x2={sock.x}
              y2={sock.y - sockR}
              className="stroke-slate-400 dark:stroke-slate-500"
              strokeWidth={1.4}
            />
            <circle cx={sock.x} cy={sock.y} r={sockR} fill="#fbbf24" stroke="#78350f" strokeWidth={1.2} />
            <circle cx={sock.x} cy={sock.y} r={2} fill="#0f172a" />
          </g>
        );
      })}

      {/* 2 Single-Digit 7-Segment Displays */}
      {sevenSegments.map((seg) => {
        const centerX = seg.id === 0 ? 876 : 1072;
        const boxW = 156;
        const boxX = centerX - boxW / 2;
        const levels = sevenSegLevels[seg.id] ?? [];

        let digitMask: number | null = null;
        let dp = false;

        if (seg.mode === 'bcd') {
          digitMask = decodeBcdNibble(levels.slice(0, 4));
          dp = levels[7] === '1';
        } else {
          const anyDriven = levels.slice(0, 7).some((b) => b === '0' || b === '1');
          if (anyDriven) {
            let mask = 0;
            for (let b = 0; b < 7; b++) {
              if (levels[b] === '1') mask |= 1 << (6 - b);
            }
            digitMask = mask;
          }
          dp = levels[7] === '1';
        }

        const socketsToRender =
          seg.mode === 'bcd'
            ? [
                { idx: 0, label: 'A' },
                { idx: 1, label: 'B' },
                { idx: 2, label: 'C' },
                { idx: 3, label: 'D' },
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

        return (
          <g key={seg.id}>
            <text
              x={boxX + 4}
              y={50}
              fontSize={9.5}
              fontWeight={700}
              className="fill-slate-600 dark:fill-slate-300 select-none font-mono"
            >
              {seg.label}
            </text>
            {/* Mode toggle pill BCD <-> RAW */}
            <g
              className="cursor-pointer"
              onClick={() => setSevenSegMode(seg.id, seg.mode === 'bcd' ? 'raw' : 'bcd')}
              role="button"
              aria-label={`Toggle ${seg.label} mode`}
            >
              <rect
                x={boxX + boxW - 44}
                y={39}
                width={42}
                height={14}
                rx={4}
                fill={seg.mode === 'bcd' ? '#0284c7' : '#475569'}
              />
              <text
                x={boxX + boxW - 23}
                y={49}
                textAnchor="middle"
                fontSize={8}
                fontWeight={700}
                fill="#ffffff"
                className="select-none font-mono"
              >
                {seg.mode.toUpperCase()}
              </text>
            </g>

            {/* Single-Digit Display Housing */}
            <rect
              x={boxX + 44}
              y={55}
              width={68}
              height={52}
              rx={6}
              fill="#14070a"
              stroke="#334155"
              strokeWidth={1.3}
            />
            <SevenSegDigit
              x={centerX - 15}
              y={60}
              mask={digitMask}
              dp={dp}
              powerOn={powerOn}
            />

            {/* Wireable Pin Sockets */}
            {socketsToRender.map((item) => {
              const pPos = getSevenSegSocketPosition(seg.id, item.idx, seg.mode);
              return (
                <g key={item.idx}>
                  <circle
                    cx={pPos.x}
                    cy={pPos.y}
                    r={5.2}
                    fill="#fbbf24"
                    stroke="#78350f"
                    strokeWidth={1.1}
                  />
                  <circle cx={pPos.x} cy={pPos.y} r={1.8} fill="#0f172a" />
                  <text
                    x={pPos.x}
                    y={pPos.y + 14}
                    textAnchor="middle"
                    fontSize={7.5}
                    fontWeight={700}
                    className="fill-slate-500 dark:fill-slate-400 select-none font-mono"
                  >
                    {item.label}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}

      {/* MIDDLE-BOTTOM: Horizontal +5V and GND Power Bus Rails */}
      <rect
        x={68}
        y={busTop}
        width={CANVAS_WIDTH - 136}
        height={94}
        rx={10}
        className="fill-slate-50/85 stroke-slate-200 dark:fill-slate-800/70 dark:stroke-slate-700"
        strokeWidth={1.2}
      />

      <text
        x={124}
        y={vccY + 4}
        textAnchor="end"
        fontSize={11}
        fontWeight={800}
        className="fill-red-600 select-none font-mono"
      >
        +5V RAIL
      </text>
      <line
        x1={148}
        y1={vccY}
        x2={1148}
        y2={vccY}
        stroke={powerOn ? '#ef4444' : '#94a3b8'}
        strokeWidth={3}
        strokeLinecap="round"
      />

      <text
        x={124}
        y={gndY + 4}
        textAnchor="end"
        fontSize={11}
        fontWeight={800}
        className="fill-blue-600 select-none font-mono"
      >
        GND RAIL
      </text>
      <line
        x1={148}
        y1={gndY}
        x2={1148}
        y2={gndY}
        stroke="#3b82f6"
        strokeWidth={3}
        strokeLinecap="round"
      />

      {railIndices.map((idx) => {
        const vPos = getPowerSocketPosition('vcc', idx, socketRows);
        const gPos = getPowerSocketPosition('gnd', idx, socketRows);
        return (
          <g key={idx}>
            <circle
              cx={vPos.x}
              cy={vPos.y}
              r={6}
              fill={powerOn ? '#ef4444' : '#991b1b'}
              stroke="#7f1d1d"
              strokeWidth={1.3}
            />
            <circle cx={vPos.x} cy={vPos.y} r={2.2} fill="#ffffff" />
            <circle
              cx={gPos.x}
              cy={gPos.y}
              r={6}
              fill="#3b82f6"
              stroke="#1e3a8a"
              strokeWidth={1.3}
            />
            <circle cx={gPos.x} cy={gPos.y} r={2.2} fill="#ffffff" />
          </g>
        );
      })}

      {/* BOTTOM BAR: Configurable Toggle Switches + 2 Push Buttons + Clock + Analog V_IN + Power */}
      <rect
        x={68}
        y={bottomDeckTop}
        width={CANVAS_WIDTH - 136}
        height={switches.length > 10 ? 294 : 166}
        rx={10}
        className="fill-slate-50/85 stroke-slate-200 dark:fill-slate-800/70 dark:stroke-slate-700"
        strokeWidth={1.2}
      />
      <text
        x={84}
        y={bottomDeckTop + 18}
        fontSize={9.5}
        fontWeight={700}
        className="fill-slate-500 dark:fill-slate-400 select-none tracking-wider"
      >
        LOGIC INPUT SWITCHES ({switches.length}), BUTTONS, CLOCK & ANALOG
      </text>

      {switches.map((sw) => {
        const sock = getSwitchSocketPosition(sw.id, socketRows);
        return (
          <g key={sw.id}>
            <circle cx={sock.x} cy={sock.y} r={5.8} fill="#fbbf24" stroke="#78350f" strokeWidth={1.2} />
            <circle cx={sock.x} cy={sock.y} r={2} fill="#0f172a" />
            <line
              x1={sock.x}
              y1={sock.y + 5.8}
              x2={sock.x}
              y2={sock.y + 22}
              className="stroke-slate-400 dark:stroke-slate-500"
              strokeWidth={1.4}
            />
            <circle
              cx={sock.x}
              cy={sock.y + 28}
              r={4}
              fill={powerOn && sw.high ? '#ef4444' : '#7f1d1d'}
              stroke="#334155"
              strokeWidth={0.9}
            />
            <g
              className="cursor-pointer"
              onClick={() => toggleSwitch(sw.id)}
              role="switch"
              aria-checked={sw.high}
              aria-label={`Toggle ${sw.label}`}
            >
              <rect
                x={sock.x - 12}
                y={sock.y + 40}
                width={24}
                height={48}
                rx={12}
                fill={sw.high ? '#2563eb' : '#64748b'}
                stroke="#0f172a"
                strokeWidth={1.1}
              />
              <circle cx={sock.x} cy={sw.high ? sock.y + 53 : sock.y + 75} r={8} fill="#ffffff" />
              <text
                x={sock.x}
                y={sw.high ? sock.y + 81 : sock.y + 57}
                textAnchor="middle"
                fontSize={9}
                fontWeight={800}
                fill="#ffffff"
                className="select-none font-mono"
              >
                {sw.high ? '1' : '0'}
              </text>
            </g>
            <text
              x={sock.x}
              y={sock.y + 108}
              textAnchor="middle"
              fontSize={9.5}
              fontWeight={700}
              className="fill-slate-700 dark:fill-slate-300 select-none font-mono"
            >
              {sw.label}
            </text>
          </g>
        );
      })}

      {/* 2 Debounced Push Buttons */}
      {buttons.map((btn) => {
        const sock = getButtonSocketPosition(btn.id, socketRows);
        return (
          <g key={btn.id}>
            <circle cx={sock.x} cy={sock.y} r={5.8} fill="#fbbf24" stroke="#78350f" strokeWidth={1.2} />
            <circle cx={sock.x} cy={sock.y} r={2} fill="#0f172a" />
            <line
              x1={sock.x}
              y1={sock.y + 5.8}
              x2={sock.x}
              y2={sock.y + 34}
              className="stroke-slate-400 dark:stroke-slate-500"
              strokeWidth={1.4}
            />
            <g
              className="cursor-pointer"
              onPointerDown={(e) => {
                e.stopPropagation();
                setButtonPressed(btn.id, true);
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setButtonPressed(btn.id, false);
              }}
              onPointerLeave={() => {
                if (btn.pressed) setButtonPressed(btn.id, false);
              }}
              role="button"
              aria-label={`Momentary ${btn.label}`}
            >
              <rect
                x={sock.x - 16}
                y={sock.y + 36}
                width={32}
                height={34}
                rx={7}
                className="fill-slate-200 stroke-slate-400 dark:fill-slate-700 dark:stroke-slate-500"
                strokeWidth={1.2}
              />
              <circle
                cx={sock.x}
                cy={sock.y + 53}
                r={10.5}
                fill={btn.pressed ? '#dc2626' : '#ef4444'}
                stroke="#7f1d1d"
                strokeWidth={1.3}
              />
            </g>
            <text
              x={sock.x}
              y={sock.y + 108}
              textAnchor="middle"
              fontSize={9.5}
              fontWeight={700}
              className="fill-slate-700 dark:fill-slate-300 select-none font-mono"
            >
              {btn.label}
            </text>
          </g>
        );
      })}

      {/* Clock Generator Socket + Manual Step */}
      {(() => {
        const clkPos = getClockSocketPosition(socketRows);
        const isHigh = powerOn && clock.level === '1';
        return (
          <g>
            <circle cx={clkPos.x} cy={clkPos.y} r={5.8} fill="#fbbf24" stroke="#78350f" strokeWidth={1.2} />
            <circle cx={clkPos.x} cy={clkPos.y} r={2} fill="#0f172a" />
            <circle
              cx={clkPos.x}
              cy={clkPos.y + 26}
              r={4.5}
              fill={isHigh ? '#ef4444' : '#7f1d1d'}
              stroke="#334155"
              strokeWidth={1}
            />
            <g
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                pulseClock();
              }}
              role="button"
              aria-label="Manual Clock Pulse"
            >
              <rect
                x={clkPos.x - 22}
                y={clkPos.y + 42}
                width={44}
                height={34}
                rx={6}
                fill="#0284c7"
                stroke="#0369a1"
                strokeWidth={1.2}
              />
              <text
                x={clkPos.x}
                y={clkPos.y + 63}
                textAnchor="middle"
                fontSize={9.5}
                fontWeight={800}
                fill="#ffffff"
                className="select-none font-mono"
              >
                STEP
              </text>
            </g>
            <text
              x={clkPos.x}
              y={clkPos.y + 108}
              textAnchor="middle"
              fontSize={9.5}
              fontWeight={700}
              className="fill-slate-700 dark:fill-slate-300 select-none font-mono"
            >
              CLK
            </text>
          </g>
        );
      })()}

      {/* Analog Voltage Socket V_IN */}
      {(() => {
        const aPos = getAnalogSocketPosition(socketRows);
        return (
          <g>
            <circle cx={aPos.x} cy={aPos.y} r={5.8} fill="#fbbf24" stroke="#78350f" strokeWidth={1.2} />
            <circle cx={aPos.x} cy={aPos.y} r={2} fill="#0f172a" />
            <rect
              x={aPos.x - 25}
              y={aPos.y + 42}
              width={50}
              height={34}
              rx={6}
              className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-600"
              strokeWidth={1.2}
            />
            <text
              x={aPos.x}
              y={aPos.y + 63}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight={800}
              className="fill-amber-600 dark:fill-amber-400 select-none font-mono"
            >
              {analogV.toFixed(2)}V
            </text>
            <text
              x={aPos.x}
              y={aPos.y + 108}
              textAnchor="middle"
              fontSize={9.5}
              fontWeight={700}
              className="fill-slate-700 dark:fill-slate-300 select-none font-mono"
            >
              V_IN
            </text>
          </g>
        );
      })()}

      {/* Master Power Toggle */}
      <g
        className="cursor-pointer"
        onClick={togglePower}
        role="button"
        aria-label={`Trainer Power ${powerOn ? 'ON' : 'OFF'}`}
      >
        <circle
          cx={1142}
          cy={bottomDeckTop + 34}
          r={6}
          fill={powerOn ? '#ef4444' : '#7f1d1d'}
          stroke="#334155"
          strokeWidth={1.2}
        />
        <rect
          x={1112}
          y={bottomDeckTop + 56}
          width={60}
          height={54}
          rx={8}
          className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-600"
          strokeWidth={1.2}
        />
        <rect
          x={1122}
          y={bottomDeckTop + 68}
          width={40}
          height={24}
          rx={5}
          fill={powerOn ? '#16a34a' : '#dc2626'}
        />
        <text
          x={1142}
          y={bottomDeckTop + 84}
          textAnchor="middle"
          fontSize={10}
          fontWeight={800}
          fill="#ffffff"
          className="select-none"
        >
          {powerOn ? 'ON' : 'OFF'}
        </text>
        <text
          x={1142}
          y={bottomDeckTop + 142}
          textAnchor="middle"
          fontSize={9.5}
          fontWeight={700}
          className="fill-slate-700 dark:fill-slate-300 select-none font-mono"
        >
          POWER
        </text>
      </g>
    </g>
  );
};
