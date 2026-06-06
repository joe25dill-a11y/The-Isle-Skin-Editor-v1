# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Start dev server
npm run build      # Production build (always run after changes to verify)
npm run lint       # ESLint
npm run typecheck  # TypeScript type check without emitting
npm run preview    # Preview the production build
npm run check      # typecheck + lint + test
```

### 3D assets

Meshes/textures load from the URL in `VITE_DINO_ASSET_BASE` when set in `.env`. No assets are bundled in the repo — each deployment hosts its own models. No local `public/dino-assets/species` copy required.

## What This App Does

Isle Skin Lab is a dinosaur skin generator and editor for the game *The Isle: Aftermath*. Users generate skins by seed, preview them, edit colors manually, and export the JSON skin code to paste into the game.

## Architecture

Single-page React + TypeScript app (Vite). No routing. All state lives in `App.tsx`.

### File responsibilities

- **`skinGenerator.ts`** — All generation logic, types, and constants. No React.
- **`App.tsx`** — All state management and UI orchestration.
- **`DinoPreview.tsx`** — SVG-based dinosaur renderer. `DinoPreview` (full), `MiniDinoPreview` (batch/history), `ColorSwatch` (inline swatch).
- **`ColorEditor.tsx`** — `ChannelEditor` component: collapsible RGBA sliders per channel.
- **`presets.ts`** — Hardcoded `SKIN_PRESETS` array. Add new presets here.

### Skin data format (`IsleSkin`)

```ts
{
  bIsFemale: boolean,
  SkinVariation: number,   // 0–10 normal, -999–10 glitch
  PatternIndex: number,    // 0–5 normal, -999–5 glitch
  MaleDisplayColor: ColorRGBA,  // crest/display
  MarkingsColor: ColorRGBA,     // dorsal stripe + spots
  BodyColor: ColorRGBA,
  FlankColor: ColorRGBA,
  UnderbellyColor: ColorRGBA,
  Detail1Color: ColorRGBA,      // spines
  EyesColor: ColorRGBA,
}
```

`ColorRGBA` values: **0–3000** (normal mode, 100-unit steps), **extreme** for glitch (see below).

### Three skin modes

- **normal** — R/G/B/A each 0–3000, steps of 100
- **albino** — All channels share a single `AlbinoTint` (R/G/B 0–9999). Alpha fixed at 9999.
- **glitch** — Per-channel toggle. Glitched channels use `glitchChannel()` which randomly picks from: giga-negative (–999999999), deep negative (–999999 to –10000), standard negative (–9999 to –999), normalized float (0–1), vivid (200–9999), extreme high (10000–999999), giga-positive (1000000–999999999), or zero.

### RNG system

`mulberry32` deterministic PRNG. Each of the 7 color channels gets its own RNG seeded at `base + prime_offset` so toggling one glitch channel never shifts other channels. `base = seed + dinoIndex * 7919`.

### Color rendering (`gameColorToCSS`)

Maps game values (which can be billions) to CSS `rgba()`:
- **0–1**: normalized float → multiply by 255
- **>1**: log10 scale → 0–255 (so billions ≠ white)
- **negative**: log10 of absolute value → 0–180 (dimmer than positives)
- **negative alpha**: semi-transparent glitch effect (opacity 0.15–1.0)

### Two color editing modes

`colorMode: 'generated' | 'manual'`

- **generated**: colors come directly from `generateSkin()` 
- **manual**: colors come from `manualColors` state (a snapshot of generated colors that user edits)

Switching seed or mode while in manual (without a preset active) resets back to generated. Import, preset apply, and gallery load skip this clear via an internal flag. The lock system (`lockedChannels`) preserves specific channels across re-rolls even in generated mode.

### Adding a preset

Add an entry to `SKIN_PRESETS` in `presets.ts`:
```ts
{
  name: string,
  description: string,  // shown as subtitle in sidebar
  tag: string,          // e.g. 'GLITCH', 'LEGENDARY'
  tagColor: string,     // hex color for tag badge
  skin: IsleSkin,       // full IsleSkin object with all 7 channels
}
```

### Dino list

`DINO_OPTIONS` in `skinGenerator.ts` — 23 entries, `as const`. The `dinoIndex` offsets the RNG base so each dino produces a different result from the same seed.

### Import feature

Users can paste a raw game JSON into the Import panel (above the Skin Code section). `parseSkinCode()` in `App.tsx` validates and extracts the 7 channels, then sets `colorMode = 'manual'`.

### URL sharing

Seed, mode, dino, female, and glitch channel selection are all encoded in URL query params and synced via `window.history.replaceState` on every change.
