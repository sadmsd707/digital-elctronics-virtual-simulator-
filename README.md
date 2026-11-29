# 74-Series Digital IC Simulator & Virtual Logic Trainer Kit

Interactive browser-based digital electronics trainer kit built with React, TypeScript, Vite, Tailwind CSS, Zustand, and a pure TypeScript net-based simulation engine tested with Vitest.

*Created by SSE*

## Features
- **33 74-Series ICs** with datasheet-verified pinouts & function tables:
  - **Basic (13)**: `74LS00`, `74LS02`, `74LS03` (OC), `74LS04`, `74LS05` (OC), `74LS08`, `74LS10`, `74LS11`, `74LS14` (Schmitt), `74LS20`, `74LS21`, `74LS27`, `74LS32`
  - **Advanced (20)**: `74LS30`, `74LS38` (OC), `74LS74`, `74LS76` (Master-Slave JK), `74LS83`, `74LS85`, `74LS86`, `74LS90`, `74LS93`, `74LS95`, `74HC191`, `74LS191`, `74HC194`, `74LS194`, `74LS195`, `74LS132` (Schmitt), `74LS138`, `74LS139`, `74LS151`, `74LS153`
- **Virtual Trainer Kit Faceplate**:
  - Universal 16-pin ZIF IC Sockets (4 sockets default, expandable up to 36 sockets)
  - 10 logic input toggle switches (`SW0–SW9`), 2 debounced push buttons (`BTN0`, `BTN1`), clock generator (`0.5 Hz – 1 kHz` + manual step), and `V_IN` analog slider (`0–5 V`)
  - 10 red output LEDs (`L0–L9`), 2 single-digit 7-segment displays (`BCD` / `RAW` modes), `+5V` / `GND` power rails, pull-up/pull-down resistors, and Logic Probe
- **Tools & Inspection**:
  - Pin Inspector, interactive Datasheet & DIP Pinout modal, auto-generated truth tables, 8-channel Logic Analyzer with instant & propagation-delay (`ns`) stepping, JSON save/load, shareable URLs, PNG export, and 7 built-in example circuits.

## Commands
```bash
npm install
npm run dev           # Start Vite dev server
npm run test          # Run Vitest unit & IC datasheet tests
npm run test:coverage # Run Vitest with V8 coverage report
npm run lint          # Run ESLint
npm run build         # TypeScript check + production build
```
