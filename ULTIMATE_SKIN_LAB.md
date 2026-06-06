# Ultimate Dino Skin Lab

This is the one-file handoff for the Dino Skin Designer project. In new chats, read this file first and treat it as the canonical source of truth. Older split-out files live in `skin-lab/archive/` for history only.

## Fast Start

The user sends a screenshot, environment, species, or skin idea. Return:

1. A short skin name.
2. One paste-ready JSON block.
3. A brief expected-result note only if useful.

Do not over-explain unless the user asks for design reasoning. The user likes glitch-informed skins, but if camouflage is the goal, environment match matters more than flashy glitch.

After giving a new experimental skin, add it to the Experiment Ledger in this file with name, status, species target, settings, environment, goal, result if tested, next adjustment, and JSON. Promote to Favorites only after the user likes it or it tests especially well.

## Skin Fields

```json
{
  "bIsFemale": false,
  "SkinVariation": 0,
  "PatternIndex": 0,
  "MaleDisplayColor": { "R": 0, "G": 0, "B": 0, "A": 1 },
  "MarkingsColor": { "R": 0, "G": 0, "B": 0, "A": 1 },
  "BodyColor": { "R": 0, "G": 0, "B": 0, "A": 1 },
  "FlankColor": { "R": 0, "G": 0, "B": 0, "A": 1 },
  "UnderbellyColor": { "R": 0, "G": 0, "B": 0, "A": 1 },
  "Detail1Color": { "R": 0, "G": 0, "B": 0, "A": 1 },
  "EyesColor": { "R": 0, "G": 0, "B": 0, "A": 1 }
}
```

## Color Rules

- RGB fields can use normal values or extreme glitch values.
- Negative values usually turn that channel black/off.
- Positive values activate that RGB channel.
- R + G = yellow/gold.
- R + B = magenta/purple.
- G + B = cyan/teal.
- R + G + B = white/bright neutral.
- Balanced RGB can turn gray/chalky quickly.
- Huge positive and negative values, especially with weird alpha values, can create shimmer, void-black areas, pixel artifacts, and camera-angle effects.
- Do not normalize alpha values for glitch skins.

## Pattern / Variation Combos

- `SkinVariation: 7`, `PatternIndex: 2`: best proven Carnotaurus camo pattern. Strong mottled/blotchy breakup.
- `SkinVariation: 7`, `PatternIndex: 3`: strong show-glitch/pixel sparkle direction. Used by the favorite purple/blue void skin.
- `SkinVariation: 5`, `PatternIndex: 8`: strongest static/speckle setup so far. Good for Omniraptor and Beipiaosaurus show-glitch, but can become too cyan/bright when G+B are high.

## Style Rules

### Natural Camo

Use mostly normal values from about `0.03` to `1.3`. Avoid huge positives. Match the environment first.

### All-Weather Camo

Avoid crushed pure black unless the environment has true black shadows. Use dark brown/green markings instead of pure black. Keep midtones slightly brighter than the ground so the silhouette does not flatten at night.

### Camo-Glitch

Use a dark or environment-colored base, then add controlled speckles in environment colors. Keep bright channels low enough that the skin does not become a show skin.

### Show Glitch

Use a void-black base, huge positive channels, preserved weird alpha, and `PatternIndex: 3` or `PatternIndex: 8`.

## Environment Rules

### Dry Grass / Leaf Litter

- Use R slightly above G.
- Keep B very low.
- Dark brown/olive markings work better than pure black.
- Avoid balanced RGB because it gets chalky.

### Jungle / Dense Foliage

- Use dark green, olive, brown, and black.
- Keep B low unless intentionally making a show skin.
- Avoid cyan.
- Bright green gets too visible quickly.

### Water / Swamp

- The target water often reads as muted slate blue-gray, not bright cyan.
- For Beipi, G+B amplifies hard into cyan.
- Use normal dark blue-gray body values for water camo.
- Put green into grassy mottling or detail, not the whole body.
- Avoid pale underbelly values if limbs/feet are turning white.

## Species Notes

### Carnotaurus

Main tested species for camo. Most tests were nightvision off, with daylight/rain/nightvision comparisons.

Slot behavior:
- `BodyColor`: main base and lower body.
- `FlankColor`: dorsal/top/back/tail tone or energy band.
- `UnderbellyColor`: belly/lower highlight.
- `MarkingsColor`: spots, blotches, and pattern breakup.
- `Detail1Color`: accent/speckle layer; subtle unless extreme.
- `MaleDisplayColor`: head/display/horn-ish sparkle or dorsal accent.
- `EyesColor`: often not obvious from side/top screenshots.

Carnotaurus lessons:
- For dry grass, use R slightly above G with very low B.
- Too much G turns belly/head green.
- Too much B or G+B turns jungle skins cyan/frosty.
- Dark markings should often be dark brown/green rather than pure black.

### Omniraptor

Tested for scary red/purple show-glitch.

Lessons:
- `SkinVariation: 7`, `PatternIndex: 3` produced cool black/purple but weak red and weak glitch.
- `SkinVariation: 5`, `PatternIndex: 8` gave stronger static/sparkle.
- Red can become too broad/orange under warm lighting.
- Purple can easily dominate if blue is too high.

### Beipiaosaurus

Active species for water/grass and duck-like shoreline skins.

Lessons:
- Beipi strongly amplifies G+B into bright cyan.
- Void Aurora Static became mostly black, cyan/blue, and pale white on limbs.
- To blend with water, use normal dark slate blue-gray values instead of extreme cyan.
- For water/grass camo-glitch, use dark blue-gray body, grassy green mottling, and controlled blue/green detail static.

### Untested / Needs Notes

Herbivores: Diabloceratops, Dryosaurus, Hypsilophodon, Maiasaura, Pachycephalosaurus, Stegosaurus, Tenontosaurus, Triceratops.

Carnivores: Ceratosaurus, Deinosuchus, Dilophosaurus, Herrerasaurus, Pteranodon, Troodon.

Omnivores: Gallimimus.

Expected differences:
- Pteranodon wings may make colors much louder.
- Stegosaurus plates/spikes may exaggerate detail/display colors.
- Deinosuchus needs top-down water, mud, shore, and night testing.
- Small dinosaurs can make high-contrast patterns noisy.

## Favorites

### Favorite Purple/Blue Glitch

Status: user favorite.

Species tested: likely Carnotaurus.

Style: bright show glitch / void predator.

Notes:
- Black void body.
- Electric violet/blue lower flank.
- Magenta pixel sparkle across body.
- Camera rotation makes pixels appear and disappear.

```json
{
  "bIsFemale": false,
  "SkinVariation": 7,
  "PatternIndex": 3,
  "MaleDisplayColor": { "R": 888888888, "G": 0, "B": 444444444, "A": -99999 },
  "MarkingsColor": { "R": -77777777, "G": -55555, "B": -9999999, "A": -555 },
  "BodyColor": { "R": -999999999, "G": -999999999, "B": -88888888, "A": -999 },
  "FlankColor": { "R": 2, "G": 0, "B": 8, "A": -888 },
  "UnderbellyColor": { "R": 0.2, "G": 0.0, "B": 1.0, "A": -1000 },
  "Detail1Color": { "R": -99999999, "G": -7777777, "B": -555555555, "A": -777 },
  "EyesColor": { "R": 0.7, "G": 0.0, "B": 1.0, "A": 33000 }
}
```

### Deadgrass Ghost

Status: best tested dry-grass Carnotaurus camo.

Style: natural/all-weather camo, low glitch.

Notes:
- Warm tan/olive with dark mottled breakup.
- Best dry grass and leaf-litter match in daylight/no nightvision.
- In rain/dark, gets stealthy but remains readable from golden highlights.
- Weakness: can be too golden for pale gray-green blade plants.

```json
{
  "bIsFemale": false,
  "SkinVariation": 7,
  "PatternIndex": 2,
  "MaleDisplayColor": { "R": 1.02, "G": 0.76, "B": 0.18, "A": -999.0 },
  "MarkingsColor": { "R": 0.07, "G": 0.045, "B": 0.015, "A": -999.0 },
  "BodyColor": { "R": 0.88, "G": 0.70, "B": 0.14, "A": -999.0 },
  "FlankColor": { "R": 0.27, "G": 0.20, "B": 0.055, "A": -999.0 },
  "UnderbellyColor": { "R": 1.16, "G": 0.88, "B": 0.24, "A": -999.0 },
  "Detail1Color": { "R": 0.92, "G": 0.38, "B": 0.12, "A": -999.0 },
  "EyesColor": { "R": 1.7, "G": 0.82, "B": 0.04, "A": -999.0 }
}
```

### Allweather Deadgrass

Status: proposed balanced day/rain/night version.

Species target: Carnotaurus.

```json
{
  "bIsFemale": false,
  "SkinVariation": 7,
  "PatternIndex": 2,
  "MaleDisplayColor": { "R": 1.04, "G": 0.76, "B": 0.17, "A": -999.0 },
  "MarkingsColor": { "R": 0.095, "G": 0.065, "B": 0.022, "A": -999.0 },
  "BodyColor": { "R": 0.88, "G": 0.68, "B": 0.14, "A": -999.0 },
  "FlankColor": { "R": 0.28, "G": 0.205, "B": 0.055, "A": -999.0 },
  "UnderbellyColor": { "R": 1.12, "G": 0.84, "B": 0.24, "A": -999.0 },
  "Detail1Color": { "R": 0.91, "G": 0.37, "B": 0.11, "A": -999.0 },
  "EyesColor": { "R": 1.45, "G": 0.74, "B": 0.04, "A": -999.0 }
}
```

### Leafstatic Wraith

Status: cool but too bright/cyan for jungle camo.

Lesson: reduce blue and cyan hard for jungle. Keep green darker and more olive.

```json
{
  "bIsFemale": false,
  "SkinVariation": 5,
  "PatternIndex": 8,
  "MaleDisplayColor": { "R": 0.0, "G": 999999999999, "B": 99999999, "A": -9999 },
  "MarkingsColor": { "R": -55555555, "G": -7777777, "B": -8888888, "A": -555 },
  "BodyColor": { "R": -999999999, "G": -999999999, "B": -77777777, "A": -999 },
  "FlankColor": { "R": 0.8, "G": 9.0, "B": 3.0, "A": -888 },
  "UnderbellyColor": { "R": 0.28, "G": 0.85, "B": 0.22, "A": -1000 },
  "Detail1Color": { "R": -888888888, "G": -9999999, "B": -77777777, "A": -777 },
  "EyesColor": { "R": 0.5, "G": 1.0, "B": 0.25, "A": 33000 }
}
```

## Active / Recent Recipes

### Marshsignal Beipi

Status: proposed Beipi water/grass camo-glitch.

Species target: Beipiaosaurus.

Goal: blend with dark blue-gray water and grass while keeping controlled blue/green glitch sparkle.

```json
{
  "bIsFemale": true,
  "SkinVariation": 5,
  "PatternIndex": 8,
  "MaleDisplayColor": { "R": 0.16, "G": 0.28, "B": 0.36, "A": -99999 },
  "MarkingsColor": { "R": 0.06, "G": 0.22, "B": 0.09, "A": -555 },
  "BodyColor": { "R": 0.11, "G": 0.17, "B": 0.23, "A": -999 },
  "FlankColor": { "R": 0.08, "G": 0.22, "B": 0.31, "A": -888 },
  "UnderbellyColor": { "R": 0.12, "G": 0.20, "B": 0.25, "A": -9999 },
  "Detail1Color": { "R": -888888888, "G": 444444444, "B": 555555555, "A": -777 },
  "EyesColor": { "R": 0.18, "G": 0.58, "B": 0.75, "A": 33000 }
}
```

### Chromabreak Cataclysm

Status: proposed maximum-glitch rainbow chaos skin.

Species target: Beipiaosaurus or any extreme show-glitch species.

Goal: as many glitch colors as possible with no camo goal.

```json
{
  "bIsFemale": true,
  "SkinVariation": 5,
  "PatternIndex": 8,
  "MaleDisplayColor": { "R": 999999999999, "G": 777777777777, "B": 999999999999, "A": -99999 },
  "MarkingsColor": { "R": 888888888, "G": -7777777, "B": 999999999, "A": -555 },
  "BodyColor": { "R": -999999999, "G": -9999999999, "B": -777777777, "A": -999 },
  "FlankColor": { "R": 9.0, "G": 13.0, "B": 20.0, "A": -888 },
  "UnderbellyColor": { "R": 4.0, "G": 18.0, "B": 7.0, "A": -9999 },
  "Detail1Color": { "R": 999999999999, "G": 999999999999, "B": -888888888, "A": -777 },
  "EyesColor": { "R": 1.0, "G": 0.2, "B": 1.0, "A": 33000 }
}
```

### Bloodviolet Static

Status: proposed purple/red variant based on user's cyan-static reference.

Species target: Omniraptor.

```json
{
  "bIsFemale": true,
  "SkinVariation": 5,
  "PatternIndex": 8,
  "MaleDisplayColor": { "R": 999999999999, "G": -9999999, "B": 999999999, "A": -99999 },
  "MarkingsColor": { "R": -55555555, "G": -7777777, "B": -8888888, "A": -555 },
  "BodyColor": { "R": -999999999, "G": -9999999999, "B": -77777777, "A": -999 },
  "FlankColor": { "R": 8.0, "G": 0.0, "B": 13.0, "A": -888 },
  "UnderbellyColor": { "R": 1.1, "G": -9500, "B": 2.6, "A": -9999 },
  "Detail1Color": { "R": 999999999, "G": -9999999, "B": 555555555, "A": -777 },
  "EyesColor": { "R": 1.0, "G": 0.0, "B": 0.35, "A": 33000 }
}
```

### Hellrift Starvein

Status: proposed balanced black/red/purple sparkly Omniraptor revision.

Goal: black base with mixed purple glow, red fracture sparks, and visible glitch/static without turning into a full red/orange body.

```json
{
  "bIsFemale": false,
  "SkinVariation": 5,
  "PatternIndex": 8,
  "MaleDisplayColor": { "R": 555555555, "G": -9999999, "B": 999999999, "A": -99999 },
  "MarkingsColor": { "R": 777777777, "G": -7777777, "B": 222222222, "A": -555 },
  "BodyColor": { "R": -999999999, "G": -999999999, "B": -999999999, "A": -999 },
  "FlankColor": { "R": 2.2, "G": 0.0, "B": 3.8, "A": -888 },
  "UnderbellyColor": { "R": 0.55, "G": 0.0, "B": 2.4, "A": -1000 },
  "Detail1Color": { "R": 999999999, "G": -9999999, "B": 888888888, "A": -777 },
  "EyesColor": { "R": 1.0, "G": 0.0, "B": 0.12, "A": 33000 }
}
```

### Prismveil Bloom

Status: tested on Allosaurus in rain; cool but not glitchy enough.

Species target: Beipiaosaurus or any species where bright show-glitch is desired.

Goal: purple/magenta as the main glow, black void breakup, with cyan, green, blue, yellow, and white-ish sparkles layered in through static/detail channels.

Result:
- On Allosaurus in rain it looked cool, but rain muted the glitch.
- It read mostly black/white with subtle purple.
- Needs less white static and stronger visible magenta/cyan/purple glitch.

```json
{
  "bIsFemale": true,
  "SkinVariation": 5,
  "PatternIndex": 8,
  "MaleDisplayColor": { "R": 999999999999, "G": -9999999, "B": 999999999999, "A": -99999 },
  "MarkingsColor": { "R": 888888888, "G": 444444444, "B": 999999999, "A": -555 },
  "BodyColor": { "R": -999999999, "G": -9999999999, "B": -999999999, "A": -999 },
  "FlankColor": { "R": 4.8, "G": 0.35, "B": 11.0, "A": -888 },
  "UnderbellyColor": { "R": 1.1, "G": 0.6, "B": 3.4, "A": -9999 },
  "Detail1Color": { "R": 999999999, "G": 999999999, "B": 555555555, "A": -777 },
  "EyesColor": { "R": 0.85, "G": 0.1, "B": 1.0, "A": 33000 }
}
```

### Rainfracture Prism

Status: tested on Allosaurus; strong magenta/black but still not glitchy enough.

Species target: Allosaurus.

Goal: keep the black/purple look from Prismveil Bloom, but make the glitch louder in rain with stronger magenta, violet, cyan, and blue static instead of pale white speckles.

Result:
- In clearer lighting it became a strong black/magenta Allosaurus.
- Cool look, but still mostly two-color rather than chaotic glitch.
- Need more broken multicolor sparkle: cyan, green, yellow-white, and purple separated across slots.

```json
{
  "bIsFemale": true,
  "SkinVariation": 5,
  "PatternIndex": 8,
  "MaleDisplayColor": { "R": 999999999999, "G": -7777777, "B": 999999999999, "A": -99999 },
  "MarkingsColor": { "R": 999999999, "G": -8888888, "B": 999999999, "A": -555 },
  "BodyColor": { "R": -999999999, "G": -9999999999, "B": -999999999, "A": -999 },
  "FlankColor": { "R": 6.5, "G": 0.0, "B": 18.0, "A": -888 },
  "UnderbellyColor": { "R": 1.8, "G": 0.0, "B": 5.5, "A": -9999 },
  "Detail1Color": { "R": 777777777, "G": 333333333, "B": 999999999999, "A": -777 },
  "EyesColor": { "R": 0.9, "G": 0.0, "B": 1.0, "A": 33000 }
}
```

### Errorstorm Allo

Status: tested on Allosaurus; colorful but still too solid/painted.

Species target: Allosaurus.

Goal: super glitchy show skin with black void breakup, magenta/purple body energy, cyan static, toxic green sparks, yellow-white artifacts, and hostile neon eyes.

Result:
- Became mostly solid cyan/black/white patches.
- More colorful, but still too painted and not sparkly/glitchy enough.

Next adjustment:
- Switch from `SkinVariation: 5`, `PatternIndex: 8` to `SkinVariation: 7`, `PatternIndex: 3` for finer pixel shimmer.
- Keep broad flank/underbelly darker so display/marking/detail layers create the sparkle.

```json
{
  "bIsFemale": true,
  "SkinVariation": 5,
  "PatternIndex": 8,
  "MaleDisplayColor": { "R": 999999999999, "G": 111111111, "B": 999999999999, "A": -99999 },
  "MarkingsColor": { "R": -77777777, "G": 999999999999, "B": 999999999999, "A": -555 },
  "BodyColor": { "R": -999999999, "G": -9999999999, "B": -999999999, "A": -999 },
  "FlankColor": { "R": 8.0, "G": 2.0, "B": 18.0, "A": -888 },
  "UnderbellyColor": { "R": 3.5, "G": 14.0, "B": 4.5, "A": -9999 },
  "Detail1Color": { "R": 999999999999, "G": 999999999999, "B": -888888888, "A": -777 },
  "EyesColor": { "R": 0.2, "G": 1.0, "B": 0.95, "A": 33000 }
}
```

### Pixelstorm Shatter

Status: proposed fine-sparkle Allosaurus glitch after Errorstorm Allo.

Species target: Allosaurus.

Goal: reduce solid painted color and maximize small sparkly glitch artifacts: void-black base, magenta/cyan/yellow pixel shimmer, and darker body regions so the sparkles pop.

```json
{
  "bIsFemale": true,
  "SkinVariation": 7,
  "PatternIndex": 3,
  "MaleDisplayColor": { "R": 999999999999, "G": 222222222222, "B": 999999999999, "A": -99999 },
  "MarkingsColor": { "R": 888888888888, "G": 999999999999, "B": -77777777, "A": -555 },
  "BodyColor": { "R": -999999999, "G": -9999999999, "B": -999999999, "A": -999 },
  "FlankColor": { "R": 1.2, "G": 0.15, "B": 2.6, "A": -888 },
  "UnderbellyColor": { "R": 0.12, "G": 0.18, "B": 0.32, "A": -9999 },
  "Detail1Color": { "R": 999999999999, "G": -9999999, "B": 999999999999, "A": -777 },
  "EyesColor": { "R": 1.0, "G": 0.0, "B": 1.0, "A": 33000 }
}
```

### Palmfault Static

Status: tested on Ceratosaurus; too bright/cyan and not glitchy enough.

Species target: Allosaurus or other large tropical/cliff species.

Goal: match the tropical cliff environment with charcoal rock breakup, dusty limestone flecks, palm/foliage green, straw-olive undertones, and coral-red glitch cracks.

Result:
- On Ceratosaurus it became very bright pale cyan/blue.
- It did not blend with the cliff-jungle environment.
- It did not show enough glitch behavior.

Next adjustment:
- Avoid G+B high values on Cera because they blow out into cyan.
- Use dark rock/soil body colors, muted olive/straw environment colors, and red/green static cracks.
- Keep glitch accents controlled so the skin is not a highlighter.

```json
{
  "bIsFemale": true,
  "SkinVariation": 7,
  "PatternIndex": 3,
  "MaleDisplayColor": { "R": 777777777, "G": 222222222, "B": -9999999, "A": -99999 },
  "MarkingsColor": { "R": -77777777, "G": 888888888, "B": 222222222, "A": -555 },
  "BodyColor": { "R": -999999999, "G": -9999999999, "B": -777777777, "A": -999 },
  "FlankColor": { "R": 0.34, "G": 1.45, "B": 0.38, "A": -888 },
  "UnderbellyColor": { "R": 0.76, "G": 0.68, "B": 0.42, "A": -9999 },
  "Detail1Color": { "R": 999999999, "G": -9999999, "B": -88888888, "A": -777 },
  "EyesColor": { "R": 1.0, "G": 0.18, "B": 0.04, "A": 33000 }
}
```

### Cliffmoss Faultline

Status: proposed Ceratosaurus cliff-jungle camo-glitch after Palmfault Static failed.

Species target: Ceratosaurus.

Goal: blend into tropical rock, palm shade, dry grass, and olive foliage while keeping visible red/green glitch cracks. Avoid bright cyan/highlighter behavior.

```json
{
  "bIsFemale": true,
  "SkinVariation": 5,
  "PatternIndex": 8,
  "MaleDisplayColor": { "R": 333333333, "G": 777777777, "B": -9999999, "A": -99999 },
  "MarkingsColor": { "R": 0.055, "G": 0.075, "B": 0.035, "A": -555 },
  "BodyColor": { "R": 0.075, "G": 0.080, "B": 0.065, "A": -999 },
  "FlankColor": { "R": 0.18, "G": 0.32, "B": 0.12, "A": -888 },
  "UnderbellyColor": { "R": 0.46, "G": 0.40, "B": 0.24, "A": -9999 },
  "Detail1Color": { "R": 999999999, "G": -9999999, "B": -88888888, "A": -777 },
  "EyesColor": { "R": 0.95, "G": 0.18, "B": 0.04, "A": 33000 }
}
```

### Thornphase Rift

Status: tested on Ceratosaurus; way too highlighter green.

Species target: Ceratosaurus.

Goal: dark green jungle/rock camo base with much stronger purple static and red glitch cracks. Keep it environmental, but not boring.

Result:
- On Ceratosaurus the green became a bright highlighter body.
- The huge green marking channel and stronger green flank were too broad for Cera.

Next adjustment:
- Cut all huge green channels.
- Use dark rock/olive body values.
- Keep green muted and environmental.
- Put glitch energy into purple/red sparkle/crack layers instead of green body paint.

```json
{
  "bIsFemale": true,
  "SkinVariation": 5,
  "PatternIndex": 8,
  "MaleDisplayColor": { "R": 999999999, "G": -9999999, "B": 888888888, "A": -99999 },
  "MarkingsColor": { "R": -77777777, "G": 999999999, "B": -8888888, "A": -555 },
  "BodyColor": { "R": 0.055, "G": 0.145, "B": 0.055, "A": -999 },
  "FlankColor": { "R": 0.18, "G": 0.48, "B": 0.11, "A": -888 },
  "UnderbellyColor": { "R": 0.34, "G": 0.28, "B": 0.16, "A": -9999 },
  "Detail1Color": { "R": 999999999, "G": -9999999, "B": 222222222, "A": -777 },
  "EyesColor": { "R": 1.0, "G": 0.0, "B": 0.28, "A": 33000 }
}
```

### Shadowvine Rift

Status: proposed darker Ceratosaurus camo-glitch after Thornphase Rift highlighter failure.

Species target: Ceratosaurus.

Goal: dark rock/olive camo base with muted grass green, purple static shimmer, and red fracture sparks. Glitchy but not neon green.

```json
{
  "bIsFemale": true,
  "SkinVariation": 7,
  "PatternIndex": 3,
  "MaleDisplayColor": { "R": 444444444, "G": -9999999, "B": 999999999, "A": -99999 },
  "MarkingsColor": { "R": 0.035, "G": 0.070, "B": 0.032, "A": -555 },
  "BodyColor": { "R": 0.045, "G": 0.072, "B": 0.046, "A": -999 },
  "FlankColor": { "R": 0.080, "G": 0.135, "B": 0.070, "A": -888 },
  "UnderbellyColor": { "R": 0.24, "G": 0.22, "B": 0.13, "A": -9999 },
  "Detail1Color": { "R": 999999999, "G": -9999999, "B": 333333333, "A": -777 },
  "EyesColor": { "R": 1.0, "G": 0.0, "B": 0.20, "A": 33000 }
}
```

## Experiment Ledger

### Pattern Probe

Species: Carnotaurus.

Result:
- `BodyColor` showed as bright green/yellow-green base over most torso and limbs.
- `FlankColor` showed strongly on back/dorsal/tail/head.
- `UnderbellyColor` showed yellow lower/mid mottling.
- `MarkingsColor` negative created black patches.
- `Detail1Color`, `MaleDisplayColor`, and `EyesColor` were less clear.

### Dry-Grass Chain

`Drybrush Ambush`: too pale/gray/lichen. Lesson: balanced RGB turns chalky.

`Thicket Mudhide`: good woodland camo, olive/green dominant, needed more tan/brown for dry grass.

`Strawline Stalker`: warm olive/tan with dark mottling. Best dry grass at that point.

`Deadgrass Ghost`: best tested dry grass camo.

`Reedbed Phantom`: warmer and more golden than Deadgrass Ghost, slightly too yellow/gold in sun.

`Reedshadow Mat`: proposed for pale olive yucca/agave blade clusters, dry grass, and dark cracked soil. Duller dusty olive-gray/tan, less gold than Deadgrass Ghost.

### Open Scrub Chain

`Scrubshadow Loam`: failed first open scrub hillside pass. Too much dark loam/shadow weighting for bright hillside.

`Sunbake Scrub`: proposed follow-up. More dusty straw/olive, less black.

### Water Match Chain

`Mireglass Drift`: too bright and too dark on top. Needed less cyan, lifted dorsal color, flatter blue-gray contrast.

`Stillwater Veil`: proposed second water match. Flatter muted blue-gray.

`Bogveil Evergreen`: tested too green/saturated for water.

`Slatewater Match`: proposed blue-gray water match after Bogveil Evergreen.

### Red / Purple / Black Raptor Chain

`Hellrift Raptor`: cool black/purple, but no red and weak glitch.

`Hellrift Staticbite`: stronger static but too red/orange.

`Hellrift Starvein`: balanced black/red/purple sparkly revision.

`Bloodviolet Static`: based on user cyan-static reference, shifted to purple/red.

### Beipi Glitch Chain

`Void Aurora Static`: black base green/blue/purple sparkle request. On Beipi it became black, bright cyan/blue, and pale white limbs. Green/purple were not very visible.

`Marshsignal Beipi`: proposed correction for dark blue-gray water, grass green, and controlled blue/green glitch.

`Chromabreak Cataclysm`: maximum-glitch rainbow chaos recipe.

`Prismveil Bloom`: tested on Allosaurus in rain. Cool black/white/purple look, but not glitchy enough; rain muted the static.

`Rainfracture Prism`: tested on Allosaurus. Strong black/magenta result, cool but still not glitchy enough.

`Errorstorm Allo`: tested on Allosaurus. Colorful but still solid/painted, mostly cyan/black/white.

`Pixelstorm Shatter`: proposed fine-sparkle Allosaurus glitch using `SkinVariation: 7`, `PatternIndex: 3` to chase smaller pixel shimmer instead of large paint patches.

`Palmfault Static`: tested on Ceratosaurus. Too bright/cyan and not glitchy enough.

`Cliffmoss Faultline`: proposed Cera cliff-jungle camo-glitch with dark rock/soil body, muted olive/straw environment colors, and red/green glitch cracks without highlighter cyan.

`Thornphase Rift`: proposed louder Cera camo-glitch: dark foliage green base, purple static, red fracture sparks, and green glitch without cyan blowout.

`Shadowvine Rift`: proposed darker Cera camo-glitch after Thornphase highlighter failure. Dark rock/olive body, muted grass green, purple shimmer, red sparks, no huge green channel.

## Logging Templates

### New Test Log

```text
Name:
Species:
Growth/size:
Gender:
SkinVariation:
PatternIndex:
Lighting/weather:
Nightvision:
Environment:
Goal:

Result:
What worked:
What failed:
Next adjustment:
Keeper status:
```

### New Favorite

```text
Name:
Status:
Species:
Style family:
Best environment:
Known weaknesses:
Why user likes it:
```
