import React from 'react';
import { useApp } from '../context/AppContext';
import { CheckCircle, Info } from 'lucide-react';

export const Toast: React.FC = () => {
  const { toastMessage } = useApp();

  if (!toastMessage) return null;

  return (
    <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[90%] pointer-events-none animate-in fade-in slide-in-from-top-4 duration-200">
      <div className="bg-gray-900/95 backdrop-blur-md text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-xl border border-gray-700 flex items-center gap-2">
        <CheckCircle size={16} className="text-emerald-400 shrink-0" />
        <span className="leading-snug">{toastMessage}</span>
      </div>
    </div>
  );
};
