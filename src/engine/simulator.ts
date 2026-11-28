import type { ICDefinition, LogicLevel, PinLevelMap, PinVoltageMap } from '../ics/schema';
import { icPinTerminalId } from './breadboard';
import { toStrongDriver } from './logic';
import { compileNetlist, type CompiledNetlist } from './netlistCompiler';
import { resolveAllNets, type DriverKind, type NetDriver } from './netResolver';
import { DelayEventQueue } from './scheduler';
import type {
  CircuitSpec,
  Diagnostic,
  FloatingNetMode,
  NetId,
  PlacedIC,
  SimulationSnapshot,
  WaveformTransition,
} from './types';

const MAX_DELTA_CYCLES = 256;
const MAX_TRANSITION_HISTORY = 2000;

interface ICRuntime {
  state: Record<string, unknown>;
  prevInputs: PinLevelMap;
  lastOutputs: PinLevelMap;
  wasPowered: boolean;
}

function stableOutputsEqual(a: PinLevelMap, b: PinLevelMap): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const k of keysA) {
    const num = Number(k);
    if (a[num] !== b[num]) return false;
  }
  return true;
}

function getOutputPinNumbers(def: ICDefinition): number[] {
  return def.pins
    .filter((p) => p.type === 'output' || p.type === 'open-collector' || p.type === 'tristate')
    .map((p) => p.number);
}

function pinTypeToDriverKind(type: string): DriverKind {
  if (type === 'open-collector') return 'open-collector';
  if (type === 'tristate') return 'tristate';
  return 'push-pull';
}

function effectiveInputLevel(netLevel: LogicLevel | undefined, floatingMode: FloatingNetMode): LogicLevel {
  if (netLevel === undefined || netLevel === 'Z') {
    return floatingMode === '1' ? '1' : 'X';
  }
  return netLevel;
}

/**
 * Pure TypeScript, event-driven digital circuit simulation engine.
 * Supports zero-delay delta stabilization and propagation-delay timeline stepping.
 */
export class SimulationEngine {
  private icLookup: (id: string) => ICDefinition | undefined;
  private circuit: CircuitSpec;
  private netlist: CompiledNetlist;
  private runtimeByIc = new Map<string, ICRuntime>();
  private netLevels: Record<NetId, LogicLevel> = {};
  private netVoltages: Record<NetId, number | undefined> = {};
  private diagnostics: Diagnostic[] = [];
  private unpoweredIcIds: string[] = [];
  private timeNs = 0;
  private transitionHistory: WaveformTransition[] = [];
  private delayQueue = new DelayEventQueue();

  constructor(initialCircuit: CircuitSpec, icLookup: (id: string) => ICDefinition | undefined) {
    this.icLookup = icLookup;
    this.circuit = initialCircuit;
    this.netlist = compileNetlist(initialCircuit, icLookup);
    this.syncRuntimeWithCircuit();
    this.evaluate();
  }

  setCircuit(nextCircuit: CircuitSpec, recompileTopology = true): SimulationSnapshot {
    const prevMode = this.circuit.simulationMode;
    this.circuit = nextCircuit;
    if (recompileTopology) {
      this.netlist = compileNetlist(nextCircuit, this.icLookup);
    }
    this.syncRuntimeWithCircuit();
    if (prevMode !== nextCircuit.simulationMode) {
      this.delayQueue.clear();
    }
    return this.evaluate();
  }

  resetSimulationState(): SimulationSnapshot {
    this.runtimeByIc.clear();
    this.delayQueue.clear();
    this.transitionHistory = [];
    this.timeNs = 0;
    this.syncRuntimeWithCircuit();
    return this.evaluate();
  }

  getSnapshot(): SimulationSnapshot {
    const pinLevels: Record<string, LogicLevel> = {};
    for (const ic of this.circuit.ics) {
      const def = this.icLookup(ic.icType);
      if (!def) continue;
      for (const pin of def.pins) {
        const netId = this.netlist.terminalToNet[icPinTerminalId(ic.id, pin.number)];
        pinLevels[`${ic.id}:${pin.number}`] = netId ? (this.netLevels[netId] ?? 'Z') : 'Z';
      }
    }

    const ledLevels: Record<number, LogicLevel> = {};
    for (const led of this.circuit.leds) {
      const netId = this.netlist.terminalToNet[`led:${led.id}`];
      const raw = netId ? (this.netLevels[netId] ?? 'Z') : 'Z';
      ledLevels[led.id] = raw;
    }

    const sevenSegLevels: Record<number, LogicLevel[]> = {};
    for (const seg of this.circuit.sevenSegments) {
      const pins: LogicLevel[] = [];
      for (let p = 0; p < 8; p++) {
        const netId = this.netlist.terminalToNet[`seg:${seg.id}:${p}`];
        pins.push(netId ? (this.netLevels[netId] ?? 'Z') : 'Z');
      }
      sevenSegLevels[seg.id] = pins;
    }

    return {
      timeNs: this.timeNs,
      powerOn: this.circuit.powerOn,
      netLevels: { ...this.netLevels },
      netVoltages: { ...this.netVoltages },
      terminalToNet: { ...this.netlist.terminalToNet },
      nets: this.netlist.nets,
      pinLevels,
      ledLevels,
      sevenSegLevels,
      unpoweredIcIds: [...this.unpoweredIcIds],
      diagnostics: [...this.diagnostics],
      recentTransitions: [...this.transitionHistory],
      pendingEventCount: this.delayQueue.size,
    };
  }

  /**
   * Evaluates the circuit according to the active simulationMode ('instant' or 'delay').
   */
  evaluate(): SimulationSnapshot {
    if (this.circuit.simulationMode === 'delay') {
      return this.evaluateDelayPhase();
    }
    return this.evaluateInstant();
  }

  /**
   * Advances propagation-delay timeline to the next scheduled event batch.
   */
  stepDelayEvent(): SimulationSnapshot {
    if (this.delayQueue.size === 0) {
      return this.evaluateDelayPhase();
    }
    const batch = this.delayQueue.popAllAtNextTimestamp();
    if (batch.length === 0) return this.getSnapshot();

    this.timeNs = batch[0]!.timeNs;
    for (const ev of batch) {
      const runtime = this.runtimeByIc.get(ev.icId);
      if (!runtime) continue;
      runtime.lastOutputs = { ...ev.outputs };
      runtime.state = ev.nextState;
    }

    return this.evaluateDelayPhase();
  }

  /**
   * Advances propagation-delay timeline up to targetTimeNs (for real-time timed replay).
   */
  advanceDelayBy(deltaNs: number): SimulationSnapshot {
    const targetTime = this.timeNs + Math.max(0, deltaNs);
    while (this.delayQueue.peek() && this.delayQueue.peek()!.timeNs <= targetTime) {
      this.stepDelayEvent();
    }
    this.timeNs = targetTime;
    return this.getSnapshot();
  }

  private syncRuntimeWithCircuit(): void {
    const activeIds = new Set(this.circuit.ics.map((ic) => ic.id));
    for (const existingId of this.runtimeByIc.keys()) {
      if (!activeIds.has(existingId)) {
        this.runtimeByIc.delete(existingId);
      }
    }
    for (const ic of this.circuit.ics) {
      if (!this.runtimeByIc.has(ic.id)) {
        const def = this.icLookup(ic.icType);
        this.runtimeByIc.set(ic.id, {
          state: def?.createInitialState ? def.createInitialState() : {},
          prevInputs: {},
          lastOutputs: this.buildUnknownOutputs(def),
          wasPowered: false,
        });
      }
    }
  }

  private buildUnknownOutputs(def: ICDefinition | undefined): PinLevelMap {
    const out: PinLevelMap = {};
    if (!def) return out;
    for (const pinNum of getOutputPinNumbers(def)) {
      out[pinNum] = 'X';
    }
    return out;
  }

  private checkICPower(ic: PlacedIC, def: ICDefinition): boolean {
    if (!this.circuit.powerOn) return false;
    const vccNetId = this.netlist.terminalToNet[icPinTerminalId(ic.id, def.vccPin)];
    const gndNetId = this.netlist.terminalToNet[icPinTerminalId(ic.id, def.gndPin)];
    const vccNet = vccNetId ? this.netlist.nets[vccNetId] : undefined;
    const gndNet = gndNetId ? this.netlist.nets[gndNetId] : undefined;
    return Boolean(
      vccNet?.hasPowerRail &&
        !vccNet.hasGndRail &&
        gndNet?.hasGndRail &&
        !gndNet.hasPowerRail,
    );
  }

  private collectExternalDrivers(): Map<NetId, NetDriver[]> {
    const drivers = new Map<NetId, NetDriver[]>();
    const addDriver = (netId: NetId | undefined, driver: NetDriver) => {
      if (!netId) return;
      let list = drivers.get(netId);
      if (!list) {
        list = [];
        drivers.set(netId, list);
      }
      list.push(driver);
    };

    if (this.circuit.powerOn) {
      addDriver(this.netlist.powerNetId, {
        sourceId: 'rail:vcc',
        kind: 'power',
        strength: 'strong1',
        voltage: 5.0,
      });
    }
    addDriver(this.netlist.gndNetId, {
      sourceId: 'rail:gnd',
      kind: 'gnd',
      strength: 'strong0',
      voltage: 0.0,
    });

    if (this.circuit.powerOn) {
      for (const sw of this.circuit.switches) {
        const netId = this.netlist.terminalToNet[`sw:${sw.id}`];
        addDriver(netId, {
          sourceId: `sw:${sw.id}`,
          kind: 'input-source',
          strength: sw.high ? 'strong1' : 'strong0',
          voltage: sw.high ? 5.0 : 0.0,
        });
      }

      for (const btn of this.circuit.buttons) {
        const netId = this.netlist.terminalToNet[`btn:${btn.id}`];
        addDriver(netId, {
          sourceId: `btn:${btn.id}`,
          kind: 'input-source',
          strength: btn.pressed ? 'strong1' : 'strong0',
          voltage: btn.pressed ? 5.0 : 0.0,
        });
      }

      for (const analog of this.circuit.analogSources) {
        const netId = this.netlist.terminalToNet[`analog:${analog.id}`];
        const v = Math.max(0, Math.min(5, analog.voltage));
        addDriver(netId, {
          sourceId: `analog:${analog.id}`,
          kind: 'input-source',
          strength: v >= 2.0 ? 'strong1' : v <= 0.8 ? 'strong0' : 'strongX',
          voltage: v,
        });
      }

      const clkNetId = this.netlist.terminalToNet['clk:out'];
      addDriver(clkNetId, {
        sourceId: 'clk:out',
        kind: 'input-source',
        strength: this.circuit.clock.level === '1' ? 'strong1' : 'strong0',
        voltage: this.circuit.clock.level === '1' ? 5.0 : 0.0,
      });
    }

    return drivers;
  }

  private appendIcDrivers(drivers: Map<NetId, NetDriver[]>): void {
    for (const ic of this.circuit.ics) {
      const def = this.icLookup(ic.icType);
      const runtime = this.runtimeByIc.get(ic.id);
      if (!def || !runtime) continue;

      for (const pin of def.pins) {
        if (pin.type !== 'output' && pin.type !== 'open-collector' && pin.type !== 'tristate') {
          continue;
        }
        const netId = this.netlist.terminalToNet[icPinTerminalId(ic.id, pin.number)];
        if (!netId) continue;

        const level = runtime.lastOutputs[pin.number] ?? 'X';
        let list = drivers.get(netId);
        if (!list) {
          list = [];
          drivers.set(netId, list);
        }
        list.push({
          sourceId: `ic:${ic.id}:${pin.number}`,
          kind: pinTypeToDriverKind(pin.type),
          strength: toStrongDriver(level),
          icId: ic.id,
          pinNumber: pin.number,
        });
      }
    }
  }

  private readIcInputs(
    ic: PlacedIC,
    def: ICDefinition,
  ): { inputs: PinLevelMap; analogInputs: PinVoltageMap } {
    const inputs: PinLevelMap = {};
    const analogInputs: PinVoltageMap = {};
    for (const pin of def.pins) {
      if (pin.type !== 'input') continue;
      const netId = this.netlist.terminalToNet[icPinTerminalId(ic.id, pin.number)];
      const rawNetLevel = netId ? this.netLevels[netId] : undefined;
      inputs[pin.number] = effectiveInputLevel(rawNetLevel, this.circuit.floatingNetMode);
      analogInputs[pin.number] = netId ? this.netVoltages[netId] : undefined;
    }
    return { inputs, analogInputs };
  }

  private evaluateInstant(): SimulationSnapshot {
    const netIds = Object.keys(this.netlist.nets);
    const prevLevels = { ...this.netLevels };
    let netDiags: Diagnostic[] = [];
    let oscillated = false;

    // Always resolve external drivers + existing IC outputs before delta cycle 0
    // so switches, buttons, clock, and analog slider voltages are visible immediately.
    const initialDrivers = this.collectExternalDrivers();
    this.appendIcDrivers(initialDrivers);
    const initialRes = resolveAllNets(netIds, initialDrivers, this.netlist.bridges);
    this.netLevels = initialRes.netLevels;
    this.netVoltages = initialRes.netVoltages;
    netDiags = initialRes.diagnostics;

    for (let cycle = 0; cycle < MAX_DELTA_CYCLES; cycle++) {
      let anyIcOutputChanged = false;

      for (const ic of this.circuit.ics) {
        const def = this.icLookup(ic.icType);
        const runtime = this.runtimeByIc.get(ic.id);
        if (!def || !runtime) continue;

        const powered = this.checkICPower(ic, def);
        if (!powered) {
          const unknownOut = this.buildUnknownOutputs(def);
          if (!stableOutputsEqual(runtime.lastOutputs, unknownOut) || runtime.wasPowered) {
            anyIcOutputChanged = true;
          }
          runtime.lastOutputs = unknownOut;
          runtime.state = def.createInitialState ? def.createInitialState() : {};
          runtime.prevInputs = {};
          runtime.wasPowered = false;
          continue;
        }

        const { inputs, analogInputs } = this.readIcInputs(ic, def);
        const prev = runtime.wasPowered ? runtime.prevInputs : inputs;
        const result = def.evaluate(inputs, runtime.state, prev, {
          analogInputs,
          timeNs: this.timeNs,
        });

        runtime.prevInputs = { ...inputs };
        runtime.state = result.nextState;
        runtime.wasPowered = true;

        if (!stableOutputsEqual(runtime.lastOutputs, result.outputs)) {
          runtime.lastOutputs = { ...result.outputs };
          anyIcOutputChanged = true;
        }
      }

      const drivers = this.collectExternalDrivers();
      this.appendIcDrivers(drivers);
      const resolved = resolveAllNets(netIds, drivers, this.netlist.bridges);

      let anyNetChanged = false;
      for (const netId of netIds) {
        if (
          this.netLevels[netId] !== resolved.netLevels[netId] ||
          this.netVoltages[netId] !== resolved.netVoltages[netId]
        ) {
          anyNetChanged = true;
          break;
        }
      }

      this.netLevels = resolved.netLevels;
      this.netVoltages = resolved.netVoltages;
      netDiags = resolved.diagnostics;

      if (!anyIcOutputChanged && !anyNetChanged) {
        break;
      }

      if (cycle === MAX_DELTA_CYCLES - 1) {
        oscillated = true;
      }
    }

    this.recordTransitions(prevLevels, this.timeNs);
    this.finalizeDiagnostics(netDiags, oscillated);
    return this.getSnapshot();
  }

  private evaluateDelayPhase(): SimulationSnapshot {
    const netIds = Object.keys(this.netlist.nets);
    const prevLevels = { ...this.netLevels };

    const drivers = this.collectExternalDrivers();
    this.appendIcDrivers(drivers);
    const resolved = resolveAllNets(netIds, drivers, this.netlist.bridges);
    this.netLevels = resolved.netLevels;
    this.netVoltages = resolved.netVoltages;

    // Schedule IC output changes at timeNs + propagationDelayNs
    for (const ic of this.circuit.ics) {
      const def = this.icLookup(ic.icType);
      const runtime = this.runtimeByIc.get(ic.id);
      if (!def || !runtime) continue;

      const powered = this.checkICPower(ic, def);
      if (!powered) {
        this.delayQueue.cancelIc(ic.id);
        runtime.lastOutputs = this.buildUnknownOutputs(def);
        runtime.state = def.createInitialState ? def.createInitialState() : {};
        runtime.prevInputs = {};
        runtime.wasPowered = false;
        continue;
      }

      const { inputs, analogInputs } = this.readIcInputs(ic, def);
      const prev = runtime.wasPowered ? runtime.prevInputs : inputs;
      const result = def.evaluate(inputs, runtime.state, prev, {
        analogInputs,
        timeNs: this.timeNs,
      });

      runtime.prevInputs = { ...inputs };
      runtime.wasPowered = true;

      if (!stableOutputsEqual(runtime.lastOutputs, result.outputs)) {
        const delayNs = def.propagationDelayNs ?? 10;
        this.delayQueue.schedule(this.timeNs + delayNs, ic.id, { ...result.outputs }, result.nextState);
      } else {
        this.delayQueue.cancelIc(ic.id);
        runtime.state = result.nextState;
      }
    }

    this.recordTransitions(prevLevels, this.timeNs);
    this.finalizeDiagnostics(resolved.diagnostics, false);
    return this.getSnapshot();
  }

  private recordTransitions(prevLevels: Record<NetId, LogicLevel>, timeNs: number): void {
    for (const netId of Object.keys(this.netLevels)) {
      const curr = this.netLevels[netId];
      if (curr && prevLevels[netId] !== curr) {
        this.transitionHistory.push({ timeNs, netId, level: curr });
      }
    }
    if (this.transitionHistory.length > MAX_TRANSITION_HISTORY) {
      this.transitionHistory = this.transitionHistory.slice(-MAX_TRANSITION_HISTORY);
    }
  }

  private finalizeDiagnostics(netDiags: Diagnostic[], oscillated: boolean): void {
    const diags: Diagnostic[] = [...netDiags];
    const unpowered: string[] = [];

    if (!this.circuit.powerOn) {
      diags.push({
        code: 'POWER_OFF',
        severity: 'info',
        message: 'Trainer power supply is turned OFF (+5V rail unpowered).',
      });
    }

    if (oscillated) {
      diags.push({
        code: 'OSCILLATION',
        severity: 'warning',
        message: 'Unstable feedback loop detected (did not settle within 256 delta cycles).',
      });
    }

    for (const ic of this.circuit.ics) {
      const def = this.icLookup(ic.icType);
      if (!def) {
        diags.push({
          code: 'UNKNOWN_IC',
          severity: 'error',
          icId: ic.id,
          message: `Unknown IC type "${ic.icType}".`,
        });
        continue;
      }

      const powered = this.checkICPower(ic, def);
      if (!powered) {
        unpowered.push(ic.id);
        if (this.circuit.powerOn) {
          diags.push({
            code: 'NO_POWER',
            severity: 'warning',
            icId: ic.id,
            message: `${ic.label ?? def.id} has no power (wire pin ${def.vccPin} to +5V and pin ${def.gndPin} to GND).`,
          });
        }
        continue;
      }

      // Check floating inputs on powered ICs
      if (this.circuit.floatingNetMode === 'X') {
        for (const pin of def.pins) {
          if (pin.type !== 'input') continue;
          const netId = this.netlist.terminalToNet[icPinTerminalId(ic.id, pin.number)];
          const level = netId ? this.netLevels[netId] : 'Z';
          if (level === 'Z') {
            diags.push({
              code: 'FLOATING_INPUT',
              severity: 'warning',
              icId: ic.id,
              pinNumber: pin.number,
              netId,
              message: `${ic.label ?? def.id} pin ${pin.number} (${pin.name}) is floating (Z).`,
            });
          }
        }
      }
    }

    this.unpoweredIcIds = unpowered;
    this.diagnostics = diags;
  }
}
