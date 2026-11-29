import type { CircuitSpec } from '../engine/types';
import { MAX_IO_PINS, createDefaultCircuit } from '../store/circuitStore';

export interface SerializedCircuitPayload {
  version: 1;
  name?: string;
  circuit: CircuitSpec;
}

export function serializeCircuitToJson(circuit: CircuitSpec, name?: string): string {
  const payload: SerializedCircuitPayload = {
    version: 1,
    name,
    circuit,
  };
  return JSON.stringify(payload, null, 2);
}

export function deserializeCircuitFromJson(jsonText: string): CircuitSpec {
  const raw = JSON.parse(jsonText) as Partial<SerializedCircuitPayload> | Partial<CircuitSpec>;
  const candidate =
    'circuit' in raw && raw.circuit && typeof raw.circuit === 'object'
      ? raw.circuit
      : (raw as Partial<CircuitSpec>);

  const base = createDefaultCircuit();
  if (!Array.isArray(candidate.ics) || !Array.isArray(candidate.wires)) {
    throw new Error('Invalid circuit file: missing "ics" or "wires" array.');
  }

  const switches =
    Array.isArray(candidate.switches) && candidate.switches.length > 0
      ? candidate.switches.slice(0, MAX_IO_PINS).map((sw, i) => ({
          id: i,
          label: typeof sw?.label === 'string' ? sw.label : `SW${i}`,
          high: Boolean(sw?.high),
        }))
      : base.switches;
  const leds =
    Array.isArray(candidate.leds) && candidate.leds.length > 0
      ? candidate.leds.slice(0, MAX_IO_PINS).map((led, i) => ({
          id: i,
          label: typeof led?.label === 'string' ? led.label : `LED${i}`,
          color: led?.color === 'green' ? ('green' as const) : ('red' as const),
        }))
      : base.leds;

  return {
    ...base,
    ...candidate,
    ics: candidate.ics,
    wires: candidate.wires,
    resistors: Array.isArray(candidate.resistors) ? candidate.resistors : [],
    switches,
    buttons: Array.isArray(candidate.buttons) ? candidate.buttons : base.buttons,
    analogSources: Array.isArray(candidate.analogSources)
      ? candidate.analogSources
      : base.analogSources,
    leds,
    sevenSegments: Array.isArray(candidate.sevenSegments)
      ? candidate.sevenSegments
      : base.sevenSegments,
    clock: candidate.clock ?? base.clock,
  };
}

export function encodeCircuitToHash(circuit: CircuitSpec): string {
  const json = serializeCircuitToJson(circuit);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return `#circuit=${encodeURIComponent(btoa(binary))}`;
}

export function decodeCircuitFromHash(hash: string): CircuitSpec | null {
  if (!hash.startsWith('#circuit=')) return null;
  try {
    const encoded = decodeURIComponent(hash.slice('#circuit='.length));
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return deserializeCircuitFromJson(json);
  } catch {
    return null;
  }
}

export function exportSvgElementAsPng(svgElement: SVGSVGElement, filename = 'circuit.png'): void {
  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(svgElement);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  const img = new Image();
  img.onload = () => {
    const viewBox = svgElement.viewBox.baseVal;
    const width = viewBox?.width || 1280;
    const height = viewBox?.height || 740;
    const canvas = document.createElement('canvas');
    canvas.width = width * 2;
    canvas.height = height * 2;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) return;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(pngBlob);
        a.download = filename;
        a.click();
        URL.revokeObjectURL(a.href);
      }, 'image/png');
    }
    URL.revokeObjectURL(url);
  };
  img.src = url;
}
