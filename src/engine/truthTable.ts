import type { ICDefinition, LogicLevel, PinLevelMap } from '../ics/schema';

export interface TruthTableColumn {
  pinNumber: number;
  name: string;
  direction: 'input' | 'output';
}

export interface TruthTableSection {
  title: string;
  columns: TruthTableColumn[];
  rows: LogicLevel[][];
}

const MAX_ENUMERABLE_INPUTS = 8; // 256 rows max for interactive tables

function evaluateForInputPins(
  ic: ICDefinition,
  inputPins: number[],
  outputPins: number[],
): TruthTableSection {
  const inputCols: TruthTableColumn[] = inputPins.map((pinNum) => {
    const pin = ic.pins.find((p) => p.number === pinNum);
    return {
      pinNumber: pinNum,
      name: pin?.name ?? `P${pinNum}`,
      direction: 'input',
    };
  });
  const outputCols: TruthTableColumn[] = outputPins.map((pinNum) => {
    const pin = ic.pins.find((p) => p.number === pinNum);
    return {
      pinNumber: pinNum,
      name: pin?.name ?? `P${pinNum}`,
      direction: 'output',
    };
  });

  const rows: LogicLevel[][] = [];
  const rowCount = 1 << inputPins.length;

  for (let mask = 0; mask < rowCount; mask++) {
    const inputs: PinLevelMap = {};
    // Default all other inputs on the IC to '0'
    for (const pin of ic.pins) {
      if (pin.type === 'input') {
        inputs[pin.number] = '0';
      }
    }
    const inputVals: LogicLevel[] = [];
    for (let bit = 0; bit < inputPins.length; bit++) {
      const shift = inputPins.length - 1 - bit;
      const val: LogicLevel = (mask >> shift) & 1 ? '1' : '0';
      const pinNum = inputPins[bit]!;
      inputs[pinNum] = val;
      inputVals.push(val);
    }

    const initialState = ic.createInitialState ? ic.createInitialState() : {};
    const result = ic.evaluate(inputs, initialState, inputs, { timeNs: 0 });
    const outputVals = outputPins.map((pinNum) => result.outputs[pinNum] ?? 'X');
    rows.push([...inputVals, ...outputVals]);
  }

  return {
    title: `${ic.id} Truth Table`,
    columns: [...inputCols, ...outputCols],
    rows,
  };
}

/**
 * Generates truth table sections for a combinational IC.
 * Uses gateGroups when defined (e.g., Gate A of quad NAND) to avoid redundant 2^8 expansion,
 * or full IC inputs when <= 8 inputs.
 */
export function generateTruthTables(ic: ICDefinition): TruthTableSection[] {
  if (ic.datasheet?.isCombinational === false) {
    return [];
  }

  if (ic.datasheet?.gateGroups && ic.datasheet.gateGroups.length > 0) {
    const firstGroup = ic.datasheet.gateGroups[0]!;
    const section = evaluateForInputPins(ic, firstGroup.inputPins, firstGroup.outputPins);
    section.title = `${ic.id} — ${firstGroup.label}`;
    return [section];
  }

  const inputPins = ic.pins.filter((p) => p.type === 'input').map((p) => p.number);
  const outputPins = ic.pins
    .filter((p) => p.type === 'output' || p.type === 'open-collector' || p.type === 'tristate')
    .map((p) => p.number);

  if (inputPins.length === 0 || inputPins.length > MAX_ENUMERABLE_INPUTS) {
    return [];
  }

  return [evaluateForInputPins(ic, inputPins, outputPins)];
}
