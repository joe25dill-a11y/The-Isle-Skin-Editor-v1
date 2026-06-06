import type { PreviewBackground } from './DinoPreview';

const BG_CSS: Record<PreviewBackground, string> = {
  dark: '#0a0e17',
  grass: 'linear-gradient(to bottom, #2d4a1e 0%, #3d6b28 60%, #4a7a30 100%)',
  swamp: 'linear-gradient(to bottom, #1a2e1a 0%, #1e3a28 50%, #243d2c 100%)',
  desert: 'linear-gradient(to bottom, #8c6d3f 0%, #a67c50 50%, #c49060 100%)',
  night: 'linear-gradient(to bottom, #050810 0%, #0a1020 60%, #0c1428 100%)',
};

function paintBackground(ctx: CanvasRenderingContext2D, w: number, h: number, bg: PreviewBackground) {
  const css = BG_CSS[bg];
  if (css.startsWith('linear-gradient')) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (bg === 'grass') {
      grad.addColorStop(0, '#2d4a1e');
      grad.addColorStop(0.6, '#3d6b28');
      grad.addColorStop(1, '#4a7a30');
    } else if (bg === 'swamp') {
      grad.addColorStop(0, '#1a2e1a');
      grad.addColorStop(0.5, '#1e3a28');
      grad.addColorStop(1, '#243d2c');
    } else if (bg === 'desert') {
      grad.addColorStop(0, '#8c6d3f');
      grad.addColorStop(0.5, '#a67c50');
      grad.addColorStop(1, '#c49060');
    } else {
      grad.addColorStop(0, '#050810');
      grad.addColorStop(0.6, '#0a1020');
      grad.addColorStop(1, '#0c1428');
    }
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = css;
  }
  ctx.fillRect(0, 0, w, h);
}

export function exportDinoToPNG(
  container: HTMLElement,
  seed: number,
  dinoName: string,
  rarity: string,
  rarityColor: string,
  previewBackground: PreviewBackground = 'dark',
  onError?: (message: string) => void,
) {
  const svgElement = container.querySelector('svg');
  if (!svgElement) {
    onError?.('No preview available to export');
    return;
  }
  const W = 800;
  const H = 520;
  const PAD = 32;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  paintBackground(ctx, W, H - 100, previewBackground);

  ctx.strokeStyle = rarityColor + '40';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(1, 1, W - 2, H - 2);

  const svgStr = new XMLSerializer().serializeToString(svgElement);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();

  img.onerror = () => {
    URL.revokeObjectURL(url);
    onError?.('Failed to render preview for export');
  };

  img.onload = () => {
    ctx.drawImage(img, PAD, PAD, W - PAD * 2, 340);
    URL.revokeObjectURL(url);

    ctx.fillStyle = '#111827';
    ctx.fillRect(0, H - 100, W, 100);
    ctx.fillStyle = '#ffffff10';
    ctx.fillRect(0, H - 101, W, 1);

    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'left';
    ctx.fillText(dinoName, PAD, H - 62);

    ctx.font = '12px monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText(`Seed: ${seed}`, PAD, H - 40);

    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = rarityColor;
    ctx.textAlign = 'right';
    ctx.fillText(rarity.toUpperCase(), W - PAD, H - 58);

    ctx.font = '10px system-ui, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText('ISLE SKIN LAB', W - PAD, H - 36);

    canvas.toBlob(blob => {
      if (!blob) {
        onError?.('Failed to create PNG file');
        return;
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `isle-skin-${seed}.png`;
      a.click();
    });
  };
  img.src = url;
}
