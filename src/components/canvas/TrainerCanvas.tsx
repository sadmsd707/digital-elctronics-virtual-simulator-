import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getColumnSpanForPackage } from '../../engine/breadboard';
import type { ICPlacement, PlacedIC, TerminalId } from '../../engine/types';
import { getICDefinition } from '../../ics';
import { useCircuitStore } from '../../store/circuitStore';
import { useSimulationStore } from '../../store/simulationStore';
import { useUIStore } from '../../store/uiStore';
import {
  CANVAS_WIDTH,
  SOCKET_PIN_PITCH,
  getCanvasHeight,
  getEffectiveSocketRows,
  getICCenter,
  getSocketCenter,
  hitTestTerminal,
  snapPointToUniversalSocket,
  type Point2D,
} from '../../utils/breadboardLayout';
import { ICChipSvg } from './ICChipSvg';
import { ResistorLayerSvg } from './ResistorLayerSvg';
import { TrainerDeckSvg } from './TrainerDeckSvg';
import { UniversalSocketsSvg } from './UniversalSocketsSvg';
import { WireLayerSvg } from './WireLayerSvg';

interface DraggingICState {
  icId: string;
  offsetX: number;
  offsetY: number;
}

interface WireStartCandidate {
  terminalId: TerminalId;
  label: string;
  startScreenX: number;
  startScreenY: number;
  startPoint: Point2D;
}

export const TrainerCanvas: React.FC = () => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const worldRef = useRef<SVGGElement | null>(null);

  const circuit = useCircuitStore((s) => s.circuit);
  const placeIC = useCircuitStore((s) => s.placeIC);
  const moveIC = useCircuitStore((s) => s.moveIC);
  const rotateIC = useCircuitStore((s) => s.rotateIC);
  const removeIC = useCircuitStore((s) => s.removeIC);
  const addWire = useCircuitStore((s) => s.addWire);
  const removeWire = useCircuitStore((s) => s.removeWire);
  const addResistor = useCircuitStore((s) => s.addResistor);

  const snapshot = useSimulationStore((s) => s.snapshot);
  const toggleProbeChannel = useSimulationStore((s) => s.toggleProbeChannel);

  const activeTool = useUIStore((s) => s.activeTool);
  const placingIcType = useUIStore((s) => s.placingIcType);
  const selectedIcId = useUIStore((s) => s.selectedIcId);
  const selectedWireId = useUIStore((s) => s.selectedWireId);
  const selectedWireColor = useUIStore((s) => s.selectedWireColor);
  const zoom = useUIStore((s) => s.zoom);
  const pan = useUIStore((s) => s.pan);
  const requestedRows = useUIStore((s) => s.socketRows);
  const hoveredTerminalId = useUIStore((s) => s.hoveredTerminalId);

  const setPlacingIcType = useUIStore((s) => s.setPlacingIcType);
  const selectIc = useUIStore((s) => s.selectIc);
  const selectWire = useUIStore((s) => s.selectWire);
  const setInspectedPin = useUIStore((s) => s.setInspectedPin);
  const setHoveredTerminalId = useUIStore((s) => s.setHoveredTerminalId);
  const setDatasheetIcId = useUIStore((s) => s.setDatasheetIcId);
  const setZoom = useUIStore((s) => s.setZoom);
  const setPan = useUIStore((s) => s.setPan);
  const clearSelection = useUIStore((s) => s.clearSelection);

  const socketRows = getEffectiveSocketRows(circuit, requestedRows);
  const canvasHeight = getCanvasHeight(socketRows, circuit.switches.length);

  const [wireCandidate, setWireCandidate] = useState<WireStartCandidate | null>(null);
  const [wireDragActive, setWireDragActive] = useState(false);
  const [wireDragPoint, setWireDragPoint] = useState<Point2D | null>(null);
  const [wireSnapPos, setWireSnapPos] = useState<Point2D | null>(null);
  const [draggingIC, setDraggingIC] = useState<DraggingICState | null>(null);
  const [panDrag, setPanDrag] = useState<{
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);
  const [ghostPoint, setGhostPoint] = useState<Point2D | null>(null);

  const clientToWorld = useCallback((clientX: number, clientY: number): Point2D => {
    const ctm = worldRef.current?.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const pt = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: pt.x, y: pt.y };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'Escape') {
        setWireCandidate(null);
        setWireDragActive(false);
        clearSelection();
      } else if ((e.key === 'r' || e.key === 'R') && selectedIcId) {
        e.preventDefault();
        rotateIC(selectedIcId);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && (selectedIcId || selectedWireId)) {
        e.preventDefault();
        if (selectedIcId) {
          removeIC(selectedIcId);
          selectIc(null);
        } else if (selectedWireId) {
          removeWire(selectedWireId);
          selectWire(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearSelection, removeIC, removeWire, rotateIC, selectIc, selectWire, selectedIcId, selectedWireId]);

  const handleBeginDragIC = useCallback(
    (ic: PlacedIC, e: React.PointerEvent<SVGGElement>) => {
      if (placingIcType) return;
      e.stopPropagation();
      selectIc(ic.id);
      if (e.detail === 2) {
        setDatasheetIcId(ic.icType);
        return;
      }
      const def = getICDefinition(ic.icType);
      const center = getICCenter(ic, def?.package ?? 'DIP14');
      const pt = clientToWorld(e.clientX, e.clientY);
      setDraggingIC({
        icId: ic.id,
        offsetX: center.x - pt.x,
        offsetY: center.y - pt.y,
      });
    },
    [clientToWorld, placingIcType, selectIc, setDatasheetIcId],
  );

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      e.preventDefault();
      setPanDrag({
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      });
      return;
    }

    if (e.button !== 0) return;
    const pt = clientToWorld(e.clientX, e.clientY);

    if (placingIcType) {
      const def = getICDefinition(placingIcType);
      if (def) {
        const socketIdx = snapPointToUniversalSocket(pt.x, pt.y, socketRows);
        const placement: ICPlacement =
          socketIdx !== null
            ? { kind: 'socket', socketIndex: socketIdx }
            : { kind: 'free', x: pt.x, y: pt.y };
        const id = placeIC(def.id, placement);
        if (id) selectIc(id);
        setPlacingIcType(null);
        setGhostPoint(null);
      }
      return;
    }

    const hit = hitTestTerminal(pt.x, pt.y, circuit, getICDefinition, socketRows);
    if (hit) {
      if (activeTool === 'probe') {
        const netId = snapshot.terminalToNet[hit.terminalId];
        if (netId) {
          toggleProbeChannel(netId, hit.label);
        }
        return;
      }

      setWireCandidate({
        terminalId: hit.terminalId,
        label: hit.label,
        startScreenX: e.clientX,
        startScreenY: e.clientY,
        startPoint: hit.pos,
      });
      setWireDragPoint(hit.pos);
      setWireDragActive(activeTool === 'wire' || activeTool === 'resistor');
      return;
    }

    selectIc(null);
    selectWire(null);
    setInspectedPin(null);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (panDrag) {
      const rect = svgRef.current?.getBoundingClientRect();
      const scaleX = rect ? CANVAS_WIDTH / rect.width : 1;
      const scaleY = rect ? canvasHeight / rect.height : 1;
      setPan({
        x: panDrag.origPanX + (e.clientX - panDrag.startX) * scaleX,
        y: panDrag.origPanY + (e.clientY - panDrag.startY) * scaleY,
      });
      return;
    }

    const pt = clientToWorld(e.clientX, e.clientY);

    if (placingIcType) {
      setGhostPoint(pt);
      return;
    }

    if (draggingIC) {
      const ic = circuit.ics.find((item) => item.id === draggingIC.icId);
      const def = ic ? getICDefinition(ic.icType) : undefined;
      if (ic && def) {
        const targetX = pt.x + draggingIC.offsetX;
        const targetY = pt.y + draggingIC.offsetY;
        const socketIdx = snapPointToUniversalSocket(targetX, targetY, socketRows);
        if (socketIdx !== null) {
          moveIC(ic.id, { kind: 'socket', socketIndex: socketIdx });
        } else {
          moveIC(ic.id, { kind: 'free', x: targetX, y: targetY });
        }
      }
      return;
    }

    const hit = hitTestTerminal(pt.x, pt.y, circuit, getICDefinition, socketRows);
    setHoveredTerminalId(hit?.terminalId ?? null);

    if (wireCandidate) {
      const dist = Math.hypot(
        e.clientX - wireCandidate.startScreenX,
        e.clientY - wireCandidate.startScreenY,
      );
      if (dist > 4 || activeTool === 'wire' || activeTool === 'resistor') {
        setWireDragActive(true);
        setWireDragPoint(pt);
        setWireSnapPos(hit && hit.terminalId !== wireCandidate.terminalId ? hit.pos : null);
      }
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (panDrag) {
      setPanDrag(null);
      return;
    }

    if (draggingIC) {
      setDraggingIC(null);
      return;
    }

    if (wireCandidate) {
      const pt = clientToWorld(e.clientX, e.clientY);
      const hit = hitTestTerminal(pt.x, pt.y, circuit, getICDefinition, socketRows);

      if (wireDragActive && hit && hit.terminalId !== wireCandidate.terminalId) {
        if (activeTool === 'resistor') {
          addResistor(wireCandidate.terminalId, hit.terminalId, 4700);
        } else {
          addWire(wireCandidate.terminalId, hit.terminalId, selectedWireColor);
        }
      } else if (!wireDragActive) {
        const parts = wireCandidate.terminalId.split(':');
        if (parts[0] === 'ic') {
          setInspectedPin({
            terminalId: wireCandidate.terminalId,
            icId: parts[1],
            pinNumber: Number(parts[2]),
            label: wireCandidate.label,
          });
        } else {
          setInspectedPin({
            terminalId: wireCandidate.terminalId,
            label: wireCandidate.label,
          });
        }
      }

      setWireCandidate(null);
      setWireDragActive(false);
      setWireDragPoint(null);
      setWireSnapPos(null);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer.types.includes('application/x-ic-type')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      const pt = clientToWorld(e.clientX, e.clientY);
      setGhostPoint(pt);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    const icType = e.dataTransfer.getData('application/x-ic-type');
    if (!icType) return;
    e.preventDefault();
    const def = getICDefinition(icType);
    if (!def) return;
    const pt = clientToWorld(e.clientX, e.clientY);
    const socketIdx = snapPointToUniversalSocket(pt.x, pt.y, socketRows);
    const placement: ICPlacement =
      socketIdx !== null
        ? { kind: 'socket', socketIndex: socketIdx }
        : { kind: 'free', x: pt.x, y: pt.y };
    const id = placeIC(def.id, placement);
    if (id) selectIc(id);
    setPlacingIcType(null);
    setGhostPoint(null);
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom(Number((zoom + delta).toFixed(2)));
    }
  };

  // Logic Probe live HUD readout
  let probeStatus: { level: string; pulse: boolean; netId?: string } | null = null;
  if (activeTool === 'probe' && hoveredTerminalId) {
    const netId = snapshot.terminalToNet[hoveredTerminalId];
    const level = netId ? (snapshot.netLevels[netId] ?? 'Z') : 'Z';
    const hasRecentTransition = netId
      ? snapshot.recentTransitions.some((t) => t.netId === netId && t.timeNs === snapshot.timeNs)
      : false;
    probeStatus = { level, pulse: hasRecentTransition, netId };
  }

  const placingDef = placingIcType ? getICDefinition(placingIcType) : undefined;
  let ghostRect: { x: number; y: number; w: number; h: number } | null = null;
  if (placingDef && ghostPoint) {
    const span = getColumnSpanForPackage(placingDef.package);
    const w = 36;
    const h = (span - 1) * SOCKET_PIN_PITCH + 16;
    const socketIdx = snapPointToUniversalSocket(ghostPoint.x, ghostPoint.y, socketRows);
    if (socketIdx !== null) {
      const c = getSocketCenter(socketIdx);
      const offsetY = placingDef.package === 'DIP14' ? -SOCKET_PIN_PITCH / 2 + 8 : 8;
      ghostRect = { x: c.x - w / 2, y: c.y + offsetY - h / 2, w, h };
    } else {
      ghostRect = { x: ghostPoint.x - w / 2, y: ghostPoint.y - h / 2, w, h };
    }
  }

  return (
    <div
      className="relative flex-1 overflow-hidden bg-slate-100 dark:bg-slate-950"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <svg
        ref={svgRef}
        id="trainer-canvas-svg"
        viewBox={`0 0 ${CANVAS_WIDTH} ${canvasHeight}`}
        className={`h-full w-full select-none ${
          placingIcType
            ? 'cursor-copy'
            : activeTool === 'wire' || activeTool === 'resistor' || activeTool === 'probe'
              ? 'cursor-crosshair'
              : 'cursor-default'
        }`}
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onWheel={handleWheel}
      >
        <g ref={worldRef} transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          <rect
            x={32}
            y={14}
            width={CANVAS_WIDTH - 64}
            height={canvasHeight - 54}
            rx={14}
            className="fill-white stroke-slate-300 dark:fill-slate-900 dark:stroke-slate-700"
            strokeWidth={2}
          />

          <TrainerDeckSvg socketRows={socketRows} />
          <UniversalSocketsSvg socketRows={socketRows} />

          {/* Credit footer directly under trainer kit */}
          <text
            x={CANVAS_WIDTH / 2}
            y={canvasHeight - 14}
            textAnchor="middle"
            fontSize={13}
            fontWeight={700}
            letterSpacing={1.5}
            className="fill-slate-600 dark:fill-slate-400 select-none font-sans"
          >
            created by SSE
          </text>

          <g aria-label="Placed Integrated Circuits">
            {circuit.ics.map((ic) => (
              <ICChipSvg key={ic.id} ic={ic} onBeginDragIC={handleBeginDragIC} />
            ))}
          </g>

          <ResistorLayerSvg
            socketRows={socketRows}
            resistorDragStart={
              activeTool === 'resistor' && wireDragActive ? wireCandidate?.terminalId ?? null : null
            }
            resistorDragPoint={activeTool === 'resistor' && wireDragActive ? wireDragPoint : null}
          />

          <WireLayerSvg
            socketRows={socketRows}
            wireDragStart={
              activeTool !== 'resistor' && wireDragActive ? wireCandidate?.terminalId ?? null : null
            }
            wireDragPoint={activeTool !== 'resistor' && wireDragActive ? wireDragPoint : null}
            wireSnapPos={activeTool !== 'resistor' && wireDragActive ? wireSnapPos : null}
          />

          {ghostRect && placingDef && (
            <g pointerEvents="none" opacity={0.8}>
              <rect
                x={ghostRect.x}
                y={ghostRect.y}
                width={ghostRect.w}
                height={ghostRect.h}
                rx={4}
                fill="#0284c7"
                stroke="#38bdf8"
                strokeWidth={2}
                strokeDasharray="4 3"
              />
              <text
                x={ghostRect.x + ghostRect.w / 2}
                y={ghostRect.y + ghostRect.h / 2 + 4}
                textAnchor="middle"
                fontSize={10}
                fontWeight={700}
                fill="#ffffff"
                className="font-mono"
                transform={`rotate(-90 ${ghostRect.x + ghostRect.w / 2} ${ghostRect.y + ghostRect.h / 2})`}
              >
                {placingDef.id}
              </text>
            </g>
          )}
        </g>
      </svg>

      {placingIcType && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-sky-600/95 px-4 py-1.5 text-xs font-medium text-white shadow-lg">
          Click any Universal IC Socket to insert <span className="font-bold">{placingIcType}</span> (Esc to cancel)
        </div>
      )}

      {activeTool === 'resistor' && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-amber-600/95 px-4 py-1.5 text-xs font-medium text-white shadow-lg">
          Drag between +5V (or GND) and any pin/net to insert a 4.7kΩ pull-up/pull-down resistor
        </div>
      )}

      {activeTool === 'probe' && (
        <div className="pointer-events-none absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full border border-slate-300 bg-white/95 px-4 py-1.5 text-xs font-semibold shadow-lg dark:border-slate-700 dark:bg-slate-900/95">
          <span>Logic Probe:</span>
          {probeStatus ? (
            <>
              <span
                className={`rounded px-2 py-0.5 font-mono font-bold ${
                  probeStatus.level === '1'
                    ? 'bg-red-500 text-white'
                    : probeStatus.level === '0'
                      ? 'bg-blue-600 text-white'
                      : probeStatus.level === 'Z'
                        ? 'bg-slate-500 text-white'
                        : 'bg-amber-500 text-slate-900'
                }`}
              >
                {probeStatus.level === '1'
                  ? 'H (1)'
                  : probeStatus.level === '0'
                    ? 'L (0)'
                    : probeStatus.level}
              </span>
              {probeStatus.pulse && (
                <span className="rounded bg-emerald-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  PULSE
                </span>
              )}
              <span className="text-slate-500">(Click pin to add to Logic Analyzer)</span>
            </>
          ) : (
            <span className="text-slate-500">Hover any pin or socket (click to probe in Analyzer)</span>
          )}
        </div>
      )}
    </div>
  );
};
