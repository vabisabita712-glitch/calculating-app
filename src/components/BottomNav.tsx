import React from 'react';
import { useApp } from '../context/AppContext';
import { LayoutDashboard, ReceiptText, History, Shield } from 'lucide-react';

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, isAdmin } = useApp();

  const navItems: { id: 'today' | 'weekly' | 'history' | 'admin'; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
    { id: 'today', label: 'আজকের হিসাব', icon: LayoutDashboard },
    { id: 'weekly', label: 'সপ্তাহের হিসাব', icon: ReceiptText },
    { id: 'history', label: 'ইতিহাস', icon: History },
    { id: 'admin', label: 'অ্যাডমিন', icon: Shield },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-gray-200 shadow-lg">
      <div className="max-w-md mx-auto flex items-center justify-around px-1 py-1.5 safe-bottom">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl min-w-[68px] min-h-[50px] transition-all active:scale-95 ${
                isActive
                  ? 'text-emerald-700 font-bold bg-emerald-50'
                  : 'text-gray-600 hover:text-gray-900 font-medium'
              }`}
            >
              <div className="relative">
                <Icon size={20} className={isActive ? 'text-emerald-700 stroke-[2.5]' : 'text-gray-500'} />
                {item.id === 'admin' && isAdmin && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white"></span>
                )}
              </div>
              <span className={`text-[11px] mt-0.5 whitespace-nowrap ${isActive ? 'text-emerald-800 font-bold' : 'text-gray-600'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
