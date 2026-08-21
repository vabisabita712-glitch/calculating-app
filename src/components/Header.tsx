import React from 'react';
import { useApp } from '../context/AppContext';
import { formatDateDMY, getTodayDateString } from '../utils/calculations';
import { Lock, Unlock, RefreshCw, Share2, Calendar, ShieldCheck, UserCheck } from 'lucide-react';

export const Header: React.FC = () => {
  const {
    db,
    isAdmin,
    selectedDate,
    setSelectedDate,
    setShowAdminLogin,
    logoutAdmin,
    refreshData,
    loading,
    showToast,
    setActiveTab,
  } = useApp();

  const todayStr = getTodayDateString();
  const storageName = db?.settings?.coldStorageName || 'মা তারা কোল্ড স্টোরেজ';

  const handleShareApp = async () => {
    const url = window.location.origin;
    const shareText = `🥔 ${storageName}\nদৈনিক লেবার ও ভাগা হিসাব দেখতে নিচের লিঙ্কে চাপুন:\n${url}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: storageName,
          text: shareText,
          url: url,
        });
      } catch (err) {
        // Fallback to clipboard
        navigator.clipboard.writeText(shareText);
        showToast('✓ অ্যাপের লিঙ্ক কপি করা হয়েছে!');
      }
    } else {
      navigator.clipboard.writeText(shareText);
      showToast('✓ অ্যাপের লিঙ্ক কপি করা হয়েছে (হোয়াটসঅ্যাপে পেস্ট করুন)');
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-emerald-700 text-white shadow-md">
      <div className="max-w-4xl mx-auto px-3.5 py-2.5">
        {/* Top line: App Title & Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-800 border border-emerald-600 flex items-center justify-center font-bold text-emerald-200 text-base shadow-inner">
              🥔
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight leading-tight line-clamp-1">
                {storageName}
              </h1>
              <p className="text-[11px] text-emerald-100 font-medium">
                লেবার ও দৈনিক ভাগা হিসাব
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5">
            {/* Share link button */}
            <button
              onClick={handleShareApp}
              title="হোয়াটসঅ্যাপে শেয়ার করুন"
              className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition active:scale-95 flex items-center gap-1 text-xs font-semibold px-2"
            >
              <Share2 size={15} />
              <span className="hidden sm:inline">লিঙ্ক পাঠান</span>
            </button>

            {/* Refresh button */}
            <button
              onClick={() => refreshData()}
              title="রিফ্রেশ করুন"
              className="p-1.5 rounded-lg bg-emerald-800/80 hover:bg-emerald-800 text-emerald-100 transition active:scale-95"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>

            {/* Admin status toggle */}
            {isAdmin ? (
              <button
                onClick={logoutAdmin}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 text-gray-900 font-bold text-xs shadow-sm hover:bg-amber-400 active:scale-95"
                title="অ্যাডমিন থেকে বের হন"
              >
                <ShieldCheck size={14} className="text-gray-900" />
                <span>অ্যাডমিন</span>
              </button>
            ) : (
              <button
                onClick={() => setShowAdminLogin(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-800/90 border border-emerald-600 text-emerald-100 hover:text-white hover:bg-emerald-600 text-xs font-medium transition active:scale-95"
              >
                <Lock size={13} />
                <span>অ্যাডমিন লগইন</span>
              </button>
            )}
          </div>
        </div>

        {/* Date quick selection bar */}
        <div className="mt-2 pt-2 border-t border-emerald-600/70 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar">
            <span className="text-emerald-200 text-[11px] font-medium whitespace-nowrap">
              তারিখ:
            </span>
            <button
              onClick={() => setSelectedDate(todayStr)}
              className={`px-2.5 py-0.5 rounded-full font-semibold transition whitespace-nowrap ${
                selectedDate === todayStr
                  ? 'bg-white text-emerald-800 shadow-sm'
                  : 'bg-emerald-800/80 text-emerald-100 hover:bg-emerald-600'
              }`}
            >
              আজ ({formatDateDMY(todayStr)})
            </button>
          </div>

          <div className="flex items-center gap-1 text-[11px] text-emerald-200">
            {isAdmin ? (
              <span className="flex items-center gap-1 text-amber-300 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                সম্পাদনা মোড
              </span>
            ) : (
              <span className="flex items-center gap-1 text-emerald-100">
                <UserCheck size={12} />
                কর্মী ভিউ (রিড-অনলি)
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
