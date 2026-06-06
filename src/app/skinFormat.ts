import type { ColorRGBA, IsleSkin } from '../skinGenerator';

export function fmtNum(v: number): string {
  if (v !== 0 && Math.abs(v) < 1) return v.toString();
  return v.toFixed(1);
}

export function skinToJSON(skin: IsleSkin): string {
  const fmt = (c: ColorRGBA) =>
    `{\n      "R": ${fmtNum(c.R)},\n      "G": ${fmtNum(c.G)},\n      "B": ${fmtNum(c.B)},\n      "A": ${fmtNum(c.A)}\n    }`;
  return `{
  "bIsFemale": ${skin.bIsFemale},
  "SkinVariation": ${fmtNum(skin.SkinVariation)},
  "PatternIndex": ${fmtNum(skin.PatternIndex)},
  "MaleDisplayColor": ${fmt(skin.MaleDisplayColor)},
  "MarkingsColor": ${fmt(skin.MarkingsColor)},
  "BodyColor": ${fmt(skin.BodyColor)},
  "FlankColor": ${fmt(skin.FlankColor)},
  "UnderbellyColor": ${fmt(skin.UnderbellyColor)},
  "Detail1Color": ${fmt(skin.Detail1Color)},
  "EyesColor": ${fmt(skin.EyesColor)}
}`;
}

export async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
}

export function downloadJSON(text: string, seed: number) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `isle-skin-${seed}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadFile(text: string, filename: string) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function timeAgo(ts: number): string {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
