import { X } from 'lucide-react';
import { Toast, ToastVariant } from './useToast';

const COLORS: Record<ToastVariant, { bg: string; border: string; icon: string }> = {
  success: { bg: 'bg-emerald-500/90', border: 'border-emerald-400/30', icon: '✓' },
  error:   { bg: 'bg-red-500/90',     border: 'border-red-400/30',     icon: '✕' },
  info:    { bg: 'bg-cyan-500/90',    border: 'border-cyan-400/30',    icon: 'i' },
  warning: { bg: 'bg-amber-500/90',   border: 'border-amber-400/30',   icon: '!' },
};

interface ToastStackProps {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => {
        const c = COLORS[t.variant];
        return (
          <div
            key={t.id}
            className={`flex items-center gap-2.5 ${c.bg} backdrop-blur border ${c.border} text-white px-4 py-2.5 rounded-xl shadow-xl text-sm font-medium pointer-events-auto transition-all duration-200 translate-x-0 opacity-100`}
          >
            <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px] font-bold shrink-0">
              {c.icon}
            </span>
            <span className="flex-1">{t.message}</span>
            <button
              onClick={() => onDismiss(t.id)}
              className="text-white/60 hover:text-white transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
