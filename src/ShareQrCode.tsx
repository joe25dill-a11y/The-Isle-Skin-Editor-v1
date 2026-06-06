import { useState, useEffect } from 'react';

interface ShareQrCodeProps {
  data: string;
  size?: number;
  className?: string;
}

export function ShareQrCode({ data, size = 192, className = 'w-48 h-48 rounded-xl' }: ShareQrCodeProps) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    import('qrcode').then(({ default: QRCode }) =>
      QRCode.toDataURL(data, {
        width: size,
        margin: 2,
        color: { dark: '#0a0e17', light: '#ffffff' },
      })
    )
      .then(url => { if (!cancelled) setSrc(url); })
      .catch(() => { if (!cancelled) setSrc(null); });
    return () => { cancelled = true; };
  }, [data, size]);

  if (!src) {
    return <div className={`${className} bg-white/10 animate-pulse`} aria-hidden />;
  }
  return <img src={src} alt="QR code for share link" className={className} />;
}
