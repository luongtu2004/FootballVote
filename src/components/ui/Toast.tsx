'use client';

import { useEffect, useState, useCallback } from 'react';
import { CheckCircle, XCircle, Info, AlertTriangle, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

// Singleton event emitter for global toast
type ToastListener = (toast: Toast) => void;
const listeners: ToastListener[] = [];

export const toast = {
  show(type: ToastType, message: string, duration = 4000) {
    const id = Math.random().toString(36).slice(2);
    const t: Toast = { id, type, message, duration };
    listeners.forEach((l) => l(t));
  },
  success: (msg: string, dur?: number) => toast.show('success', msg, dur),
  error: (msg: string, dur?: number) => toast.show('error', msg, dur),
  info: (msg: string, dur?: number) => toast.show('info', msg, dur),
  warning: (msg: string, dur?: number) => toast.show('warning', msg, dur),
};

const iconMap = {
  success: <CheckCircle size={18} />,
  error: <XCircle size={18} />,
  info: <Info size={18} />,
  warning: <AlertTriangle size={18} />,
};

const colorMap = {
  success: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400',
  error: 'border-red-500/50 bg-red-500/10 text-red-400',
  info: 'border-blue-500/50 bg-blue-500/10 text-blue-400',
  warning: 'border-amber-500/50 bg-amber-500/10 text-amber-400',
};

function ToastItem({ toast: t, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(t.id), t.duration || 4000);
    return () => clearTimeout(timer);
  }, [t, onRemove]);

  return (
    <div
      className={`flex items-start gap-3 px-4 py-3 rounded-xl border backdrop-blur-md shadow-xl
        animate-in slide-in-from-right-full fade-in duration-300
        ${colorMap[t.type]}`}
    >
      <span className="mt-0.5 flex-shrink-0">{iconMap[t.type]}</span>
      <p className="text-sm font-medium text-white flex-1">{t.message}</p>
      <button
        onClick={() => onRemove(t.id)}
        className="flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity"
      >
        <X size={14} />
      </button>
    </div>
  );
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((t: Toast) => {
    setToasts((prev) => [...prev.slice(-4), t]); // keep max 5
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    listeners.push(addToast);
    return () => {
      const idx = listeners.indexOf(addToast);
      if (idx > -1) listeners.splice(idx, 1);
    };
  }, [addToast]);

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)]">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onRemove={removeToast} />
      ))}
    </div>
  );
}
