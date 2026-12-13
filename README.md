# Smart Drip Monitor

A responsive React + Vite web application for monitoring hospital ward IV drip infusions in real time using browser `localStorage` (no backend required).

> **Disclaimer:** Student demo, not for clinical use.

## Features

- **Add & Validate IV Beds**: Enter Bed Number, Fluid Name (with quick presets), Volume (ml), Infusion Time (minutes), and Drop Factor (`10`, `15`, `20`, or `60` gtt/ml) with inline input validation and duplicate-bed protection.
- **Automatic Drip Rate Calculation**: Calculates and displays `drops/min = (volume × drop factor) ÷ time` both live in the form preview and on each bed card.
- **Live Countdown & Animated IV Bottle**:
  - Real-time `MM:SS` / `HH:MM:SS` countdown sorted automatically by shortest time remaining.
  - Custom animated SVG IV bag showing live liquid fill level, surface wave, falling drip droplets, and estimated remaining volume (`ml` and `%`).
- **Color-Coded Status Indicators**:
  - **Green**: Running (`> 5` minutes remaining)
  - **Yellow**: Warning (`5` minutes or less remaining)
  - **Red**: Finished (`00:00` remaining)
- **Sound & Visual Alerts with Stop Control**:
  - Plays Web Audio API alert tones and displays a prominent alert banner at **5 minutes remaining** and upon **infusion completion**.
  - Includes a **Stop Alert** button on both the alert banner and the alarming bed card, plus a **Test Alert Sound** button in the header.
- **Persistent State & Controls**:
  - **Restart** resets a bed's infusion timer and volume back to 100%.
  - **Delete** removes a bed from monitoring.
  - Uses epoch timestamps in `localStorage` so countdowns stay accurate after browser refreshes.
- **Hospital White & Blue Theme**: Mobile-responsive clinical dashboard layout.

## Tech Stack

- React 19 + Vite
- Web Audio API (built-in clinical alert chimes)
- Browser `localStorage`
- Vitest + React Testing Library

## Local Development

```bash
npm install
npm run dev
```

## Testing & Production Build

```bash
npm test
npm run lint
npm run build
```
