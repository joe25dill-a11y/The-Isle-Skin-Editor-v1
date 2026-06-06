# 3D Dino Assets

Isle Skin Lab does **not** bundle 3D meshes or textures in this repo. You host them yourself and point the app at your public URL.

## Configure

In `.env`:

```
VITE_DINO_ASSET_BASE=https://YOUR_PROJECT.supabase.co/storage/v1/object/public/dino-assets/evrima-dino-assets-v1/species
```

Or any static host/CDN that serves the same folder layout.

## Upload layout

```
evrima-dino-assets-v1/species/
  allosaurus/
    mesh.glb
    pattern-adult-1.png
    pattern-adult-2.png
    pattern-adult-3.png
    pattern-hatchling.png
    pattern-juvenile.png
    detail-mask.png   (optional — not every species has one)
    rac.png
    normal.png
  tyrannosaurus/
    ...
```

Folder names must match `DINO_ASSET_ID` in `src/dinoAssets.ts` (e.g. `tyrannosaurus`, not `Tyrannosaurus Rex`).

## Manifest sync

After uploading, publish a `manifest.json` listing which files exist per species, then regenerate the local file map:

```bash
MANIFEST_URL=https://YOUR_HOST/.../manifest.json npm run sync:species-files
```

This updates `src/speciesFiles.ts` so the 3D loader skips optional files your species don't have.

## Supabase Storage policies

If using Supabase, see `supabase/migrations/20260603120000_create_dino_assets_bucket.sql` for public read-only bucket setup.
