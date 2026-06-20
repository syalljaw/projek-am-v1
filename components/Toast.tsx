'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertTriangle, XCircle, Info, Loader2, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading';

export interface ToastMessage {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

interface ToastContextType {
  toast: {
    success: (msg: string, duration?: number) => void;
    error: (msg: string, duration?: number) => void;
    warning: (msg: string, duration?: number) => void;
    info: (msg: string, duration?: number) => void;
    loading: (msg: string) => string; // Mengembalikan ID untuk dimanupulasi
    dismiss: (id: string) => void;
  };
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((type: ToastType, message: string, duration = 3500) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message, duration }]);
    
    if (type !== 'loading' && duration > 0) {
      setTimeout(() => {
        dismiss(id);
      }, duration);
    }
    return id;
  }, [dismiss]);

  const toast = {
    success: (msg: string, dur?: number) => { addToast('success', msg, dur); },
    error: (msg: string, dur?: number) => { addToast('error', msg, dur); },
    warning: (msg: string, dur?: number) => { addToast('warning', msg, dur); },
    info: (msg: string, dur?: number) => { addToast('info', msg, dur); },
    loading: (msg: string) => addToast('loading', msg, 0),
    dismiss,
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-3 pointer-events-none max-w-sm w-full sm:w-[380px]">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.2 } }}
              className="pointer-events-auto w-full"
            >
              <ToastItem item={t} onDismiss={dismiss} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast harus digunakan di dalam ToastProvider');
  }
  return context.toast;
}

function ToastItem({ item, onDismiss }: { item: ToastMessage; onDismiss: (id: string) => void }) {
  const { id, type, message } = item;

  const styles = {
    success: {
      bg: 'bg-green-950/40 backdrop-blur-md border-green-500/50 shadow-green-950/40',
      text: 'text-green-200',
      icon: <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />,
    },
    error: {
      bg: 'bg-red-950/40 backdrop-blur-md border-red-500/50 shadow-red-950/40',
      text: 'text-red-200',
      icon: <XCircle className="w-5 h-5 text-red-400 shrink-0" />,
    },
    warning: {
      bg: 'bg-amber-950/40 backdrop-blur-md border-amber-500/50 shadow-amber-950/40',
      text: 'text-amber-200',
      icon: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />,
    },
    info: {
      bg: 'bg-slate-900/60 backdrop-blur-md border-purple-500/50 shadow-purple-950/40',
      text: 'text-purple-100',
      icon: <Info className="w-5 h-5 text-purple-400 shrink-0" />,
    },
    loading: {
      bg: 'bg-slate-900/70 backdrop-blur-md border-blue-500/40 shadow-blue-950/30',
      text: 'text-blue-100',
      icon: <Loader2 className="w-5 h-5 text-blue-400 animate-spin shrink-0" />,
    },
  }[type];

  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-xl border-1.5 shadow-xl transition-all duration-300 ${styles.bg}`}
    >
      <div className="mt-0.5">{styles.icon}</div>
      <div className="flex-1 text-sm font-medium leading-relaxed font-sans text-neutral-200">
        {message}
      </div>
      <button
        onClick={() => onDismiss(id)}
        className="text-neutral-400 hover:text-white transition-colors cursor-pointer shrink-0 mt-0.5"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
