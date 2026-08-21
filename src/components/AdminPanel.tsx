import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { DailyWorkEntry } from './DailyWorkEntry';
import { AdvanceManager } from './AdvanceManager';
import { AdminSettings } from './AdminSettings';
import { WorkerManagerModal } from './WorkerManagerModal';
import {
  Shield,
  Edit3,
  Wallet,
  Users,
  Settings,
  ReceiptText,
  Lock,
  ArrowLeft,
  CheckCircle2,
  Calendar,
  Sparkles,
} from 'lucide-react';

export const AdminPanel: React.FC = () => {
  const { isAdmin, setShowAdminLogin, setActiveTab, selectedDate } = useApp();
  const [adminView, setAdminView] = useState<'hub' | 'daily' | 'advance' | 'settings'>('hub');
  const [showWorkerModal, setShowWorkerModal] = useState(false);

  if (!isAdmin) {
    return (
      <div className="pb-20 pt-6 px-4 max-w-md mx-auto text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto shadow-sm">
          <Lock size={32} />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-gray-900">অ্যাডমিন প্যানেলে প্রবেশ করুন</h2>
          <p className="text-xs text-gray-500">
            দৈনিক কাজের হিসাব এন্ট্রি, কর্মীদের হাজিরা, খালাসি গাড়ি যোগ ও অগ্রিম টাকা নিয়ন্ত্রণের জন্য ৪ সংখ্যার পিন দিয়ে লগইন করুন।
          </p>
        </div>

        <button
          onClick={() => setShowAdminLogin(true)}
          className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold rounded-2xl text-sm shadow-md transition active:scale-98"
        >
          অ্যাডমিন পিন দিয়ে লগইন করুন
        </button>
      </div>
    );
  }

  // If inside sub-view, render sub-view with Back button
  if (adminView === 'daily') {
    return (
      <div>
        <div className="max-w-xl mx-auto px-3 pt-2">
          <button
            onClick={() => setAdminView('hub')}
            className="flex items-center gap-1 text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 active:scale-95 transition"
          >
            <ArrowLeft size={14} />
            <span>অ্যাডমিন ড্যাশবোর্ডে ফিরুন</span>
          </button>
        </div>
        <DailyWorkEntry />
      </div>
    );
  }

  if (adminView === 'advance') {
    return (
      <div>
        <div className="max-w-xl mx-auto px-3 pt-2">
          <button
            onClick={() => setAdminView('hub')}
            className="flex items-center gap-1 text-xs font-bold text-rose-800 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200 active:scale-95 transition"
          >
            <ArrowLeft size={14} />
            <span>অ্যাডমিন ড্যাশবোর্ডে ফিরুন</span>
          </button>
        </div>
        <AdvanceManager />
      </div>
    );
  }

  if (adminView === 'settings') {
    return (
      <div>
        <div className="max-w-xl mx-auto px-3 pt-2">
          <button
            onClick={() => setAdminView('hub')}
            className="flex items-center gap-1 text-xs font-bold text-gray-800 bg-gray-100 px-3 py-1.5 rounded-xl border border-gray-200 active:scale-95 transition"
          >
            <ArrowLeft size={14} />
            <span>অ্যাডমিন ড্যাশবোর্ডে ফিরুন</span>
          </button>
        </div>
        <AdminSettings onOpenWorkerManager={() => setShowWorkerModal(true)} />
        {showWorkerModal && <WorkerManagerModal onClose={() => setShowWorkerModal(false)} />}
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20 pt-2 px-3 max-w-xl mx-auto">
      {/* Admin Hub Banner */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 text-white rounded-2xl p-4 shadow-md flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-amber-300 text-xs font-bold mb-1">
            <Shield size={16} />
            <span>অ্যাডমিন নিয়ন্ত্রণ কেন্দ্র</span>
          </div>
          <h2 className="text-lg font-bold text-white leading-tight">
            সহজ ব্যবস্থাপনা ও দৈনিক এন্ট্রি
          </h2>
          <p className="text-[11px] text-emerald-200 mt-0.5">
            যে কোনো কাজ করতে নিচের বোতামগুলোতে চাপ দিন
          </p>
        </div>
      </div>

      {/* Large Admin Action Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {/* 1. Daily Work Entry */}
        <button
          onClick={() => setAdminView('daily')}
          className="bg-white hover:bg-emerald-50/60 p-4 rounded-2xl border-2 border-emerald-600/30 hover:border-emerald-600 text-left transition shadow-xs active:scale-98 flex items-start gap-3.5"
        >
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xl shrink-0 shadow-inner">
            📝
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 leading-tight">
              দৈনিক কাজ ও হাজিরা এন্ট্রি
            </h3>
            <p className="text-[11px] text-gray-500 mt-1 leading-snug">
              আনলোডিং প্যাকেট, খালাসি গাড়ি এবং কর্মীদের ভাগা পয়েন্ট দিন।
            </p>
          </div>
        </button>

        {/* 2. Advance Payments */}
        <button
          onClick={() => setAdminView('advance')}
          className="bg-white hover:bg-rose-50/60 p-4 rounded-2xl border border-gray-200 hover:border-rose-300 text-left transition shadow-xs active:scale-98 flex items-start gap-3.5"
        >
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-800 flex items-center justify-center font-bold text-xl shrink-0 shadow-inner">
            💰
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 leading-tight">
              অগ্রিম / হাত খরচের টাকা দিন
            </h3>
            <p className="text-[11px] text-gray-500 mt-1 leading-snug">
              কর্মীদের দেওয়া হাত খরচ যুক্ত করুন বা সংশোধন করুন।
            </p>
          </div>
        </button>

        {/* 3. Worker Roster Management */}
        <button
          onClick={() => setShowWorkerModal(true)}
          className="bg-white hover:bg-blue-50/60 p-4 rounded-2xl border border-gray-200 hover:border-blue-300 text-left transition shadow-xs active:scale-98 flex items-start gap-3.5"
        >
          <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xl shrink-0 shadow-inner">
            👥
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 leading-tight">
              কর্মী তালিকা পরিচালনা
            </h3>
            <p className="text-[11px] text-gray-500 mt-1 leading-snug">
              নতুন কর্মী যোগ করুন, নাম পরিবর্তন বা বন্ধ করুন।
            </p>
          </div>
        </button>

        {/* 4. Weekly Close & Archive */}
        <button
          onClick={() => setActiveTab('weekly')}
          className="bg-white hover:bg-amber-50/60 p-4 rounded-2xl border border-gray-200 hover:border-amber-300 text-left transition shadow-xs active:scale-98 flex items-start gap-3.5"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xl shrink-0 shadow-inner">
            📅
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 leading-tight">
              সপ্তাহের হিসাব ও সমাপ্তি
            </h3>
            <p className="text-[11px] text-gray-500 mt-1 leading-snug">
              সাপ্তাহিক হিসাব চূড়ান্ত করুন এবং সপ্তাহ শেষ করে নতুন সপ্তাহ শুরু করুন।
            </p>
          </div>
        </button>

        {/* 5. Settings & Rate */}
        <button
          onClick={() => setAdminView('settings')}
          className="bg-white hover:bg-gray-50 p-4 rounded-2xl border border-gray-200 hover:border-gray-400 text-left transition shadow-xs active:scale-98 flex items-start gap-3.5 sm:col-span-2"
        >
          <div className="w-12 h-12 rounded-2xl bg-gray-100 text-gray-800 flex items-center justify-center font-bold text-xl shrink-0 shadow-inner">
            ⚙️
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900 leading-tight">
              আনলোডিং রেট ও অ্যাপ সেটিংস
            </h3>
            <p className="text-[11px] text-gray-500 mt-1 leading-snug">
              প্রতি প্যাকেট রেট বদলান, কোল্ড স্টোরেজের নাম ঠিক করুন বা পিন পরিবর্তন করুন।
            </p>
          </div>
        </button>
      </div>

      {showWorkerModal && <WorkerManagerModal onClose={() => setShowWorkerModal(false)} />}
    </div>
  );
};
