import { create } from 'zustand';
import type { TerminalId, WireColor } from '../engine/types';

export type ActiveTool = 'select' | 'wire' | 'resistor' | 'probe' | 'delete';
export type ThemeMode = 'dark' | 'light';

export interface InspectedPin {
  terminalId: TerminalId;
  icId?: string;
  pinNumber?: number;
  label: string;
}

export interface UIStoreState {
  theme: ThemeMode;
  activeTool: ActiveTool;
  placingIcType: string | null;
  selectedIcId: string | null;
  selectedWireId: string | null;
  selectedWireColor: WireColor;
  inspectedPin: InspectedPin | null;
  hoveredTerminalId: TerminalId | null;
  datasheetIcId: string | null;
  showAnalyzer: boolean;
  paletteOpen: boolean;
  zoom: number;
  pan: { x: number; y: number };
  socketRows: number;

  toggleTheme: () => void;
  setActiveTool: (tool: ActiveTool) => void;
  setPlacingIcType: (icType: string | null) => void;
  selectIc: (icId: string | null) => void;
  selectWire: (wireId: string | null) => void;
  setSelectedWireColor: (color: WireColor) => void;
  setInspectedPin: (pin: InspectedPin | null) => void;
  setHoveredTerminalId: (id: TerminalId | null) => void;
  setDatasheetIcId: (icId: string | null) => void;
  toggleAnalyzer: () => void;
  togglePalette: () => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  setSocketRows: (rows: number) => void;
  resetView: () => void;
  clearSelection: () => void;
}

export const useUIStore = create<UIStoreState>((set) => ({
  theme: 'light',
  activeTool: 'select',
  placingIcType: null,
  selectedIcId: null,
  selectedWireId: null,
  selectedWireColor: 'blue',
  inspectedPin: null,
  hoveredTerminalId: null,
  datasheetIcId: null,
  showAnalyzer: false,
  paletteOpen: true,
  zoom: 1,
  pan: { x: 0, y: 0 },
  socketRows: 1,

  toggleTheme: () =>
    set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),

  setActiveTool: (tool) =>
    set({ activeTool: tool, placingIcType: null }),

  setPlacingIcType: (icType) =>
    set({
      placingIcType: icType,
      activeTool: 'select',
      selectedWireId: null,
    }),

  selectIc: (icId) =>
    set({ selectedIcId: icId, selectedWireId: null, placingIcType: null }),

  selectWire: (wireId) =>
    set({ selectedWireId: wireId, selectedIcId: null, placingIcType: null }),

  setSelectedWireColor: (color) => set({ selectedWireColor: color }),

  setInspectedPin: (pin) => set({ inspectedPin: pin }),

  setHoveredTerminalId: (id) => set({ hoveredTerminalId: id }),

  setDatasheetIcId: (icId) => set({ datasheetIcId: icId }),

  toggleAnalyzer: () => set((s) => ({ showAnalyzer: !s.showAnalyzer })),

  togglePalette: () => set((s) => ({ paletteOpen: !s.paletteOpen })),

  setZoom: (zoom) => set({ zoom: Math.max(0.5, Math.min(2.5, zoom)) }),

  setPan: (pan) => set({ pan }),

  setSocketRows: (rows) => set({ socketRows: Math.max(1, Math.min(9, rows)) }),

  resetView: () => set({ zoom: 1, pan: { x: 0, y: 0 } }),

  clearSelection: () =>
    set({
      placingIcType: null,
      selectedIcId: null,
      selectedWireId: null,
      inspectedPin: null,
    }),
}));
