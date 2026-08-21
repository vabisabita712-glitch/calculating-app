import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { calculateWeeklyWorkerSummaries, formatCurrency, formatDateDMY, getDatesInRange } from '../utils/calculations';
import { ReceiptText, Calendar, CheckCircle2, Archive, ChevronRight, AlertTriangle, Sparkles, Share2, Edit3, X, Check, History } from 'lucide-react';
import confetti from 'canvas-confetti';

export const WeeklyLedger: React.FC = () => {
  const { db, isAdmin, closeWeek, updateActiveWeekDates, setSelectedWorkerId, showToast, setActiveTab } = useApp();
  const [selectedWeekId, setSelectedWeekId] = useState<string>('active');
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showDateEditModal, setShowDateEditModal] = useState(false);
  const [newStartDate, setNewStartDate] = useState('');
  const [newEndDate, setNewEndDate] = useState('');

  if (!db) return null;

  const weeklyPeriods = db.weeklyPeriods || [];
  const activePeriod = weeklyPeriods.find(w => w.status === 'active') || weeklyPeriods[0];
  const currentPeriod = selectedWeekId === 'active'
    ? activePeriod
    : weeklyPeriods.find(w => w.id === selectedWeekId) || activePeriod;

  if (!currentPeriod) return null;

  const summaries = calculateWeeklyWorkerSummaries(
    currentPeriod,
    db.workers,
    db.dailyRecords,
    db.advancePayments,
    db.settings
  );

  // Total calculations for this period
  const totalEarned = summaries.reduce((sum, s) => sum + s.totalEarnedShare, 0);
  const totalAdvance = summaries.reduce((sum, s) => sum + s.totalAdvanceTaken, 0);
  const totalPayable = summaries.reduce((sum, s) => sum + s.remainingPayable, 0);

  // Unloading & Khalsi totals in this period
  const periodDates = getDatesInRange(currentPeriod.startDate, currentPeriod.endDate);
  let totalUnloading = 0;
  let totalKhalsi = 0;
  let totalPackets = 0;
  let totalVehicles = 0;

  periodDates.forEach(d => {
    const rec = db.dailyRecords[d];
    if (rec) {
      totalUnloading += rec.unloadingTotal || 0;
      totalKhalsi += rec.khalsiTotal || 0;
      totalPackets += rec.unloadingPackets || 0;
      totalVehicles += rec.khalsiVehicles?.length || 0;
    }
  });

  const handleCloseWeekConfirm = async () => {
    const summary = {
      totalWorkMoney: totalEarned,
      totalUnloading,
      totalKhalsi,
      totalAdvance,
      totalPayable,
      totalWorkers: summaries.filter(s => s.daysWorkedCount > 0).length,
    };

    const success = await closeWeek(currentPeriod.id, summary);
    if (success) {
      setShowCloseModal(false);
      try {
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.6 },
        });
      } catch (e) {}
    }
  };

  const handleSaveWeekDates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStartDate || !newEndDate) {
      showToast('শুরু ও শেষ তারিখ দিন।');
      return;
    }
    const success = await updateActiveWeekDates(newStartDate, newEndDate);
    if (success) {
      setShowDateEditModal(false);
    }
  };

  const handleShareWeeklyReport = () => {
    const storageName = db.settings.coldStorageName || 'মা তারা কোল্ড স্টোরেজ';
    const weekTitle = `${formatDateDMY(currentPeriod.startDate)} - ${formatDateDMY(currentPeriod.endDate)}`;

    let text = `🥔 *${storageName} — সাপ্তাহিক পূর্ণাঙ্গ হিসাব*\n`;
    text += `📅 *সপ্তাহ:* ${weekTitle}\n`;
    text += `━━━━━━━━━━━━━━━━━━\n`;
    text += `📦 *মোট আনলোডিং:* ${totalPackets.toLocaleString('en-IN')} প্যাকেট (${formatCurrency(totalUnloading)})\n`;
    text += `🚛 *মোট খালাসি:* ${totalVehicles} গাড়ি (${formatCurrency(totalKhalsi)})\n`;
    text += `💰 *সপ্তাহের মোট কাজ:* ${formatCurrency(totalEarned)}\n`;
    text += `🔻 *মোট অগ্রিম দেওয়া:* ${formatCurrency(totalAdvance)}\n`;
    text += `🎯 *মোট বাকি পাওনা:* ${formatCurrency(totalPayable)}\n`;
    text += `━━━━━━━━━━━━━━━━━━\n`;
    text += `📋 *কর্মী অনুযায়ী পাওনা টাকা:*\n`;

    summaries
      .filter(s => s.daysWorkedCount > 0 || s.totalEarnedShare > 0)
      .forEach(s => {
        text += `• ${s.workerName}: কাজ ${s.daysWorkedCount} দিন | ভাগা ${formatCurrency(s.totalEarnedShare)} | অগ্রিম ${formatCurrency(s.totalAdvanceTaken)} | *বাকি ${formatCurrency(s.remainingPayable)}*\n`;
      });

    const webUrl = window.location.origin;
    text += `━━━━━━━━━━━━━━━━━━\nলাইভ অ্যাপের লিঙ্ক:\n${webUrl}`;

    if (navigator.share) {
      navigator.share({ title: `${storageName} সাপ্তাহিক হিসাব`, text }).catch(() => {
        navigator.clipboard.writeText(text);
        showToast('✓ সাপ্তাহিক রিপোর্ট কপি হয়েছে!');
      });
    } else {
      navigator.clipboard.writeText(text);
      showToast('✓ সাপ্তাহিক রিপোর্ট কপি হয়েছে (হোয়াটসঅ্যাপে পাঠান)');
    }
  };

  return (
    <div className="space-y-4 pb-20 pt-2 px-3 max-w-xl mx-auto">
      {/* Week Selector / History Pills */}
      <div className="bg-white rounded-2xl p-3 border border-gray-200/90 shadow-xs">
        <div className="flex items-center justify-between gap-1 mb-2">
          <span className="text-xs font-bold text-gray-700 flex items-center gap-1">
            <Archive size={14} className="text-emerald-700" />
            হিসাবের সপ্তাহ নির্বাচন করুন:
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('history')}
              className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-0.5"
            >
              <History size={12} />
              <span>সকল ইতিহাস দেখুন</span>
            </button>
            {isAdmin && currentPeriod.status === 'active' && (
              <button
                onClick={() => {
                  setNewStartDate(currentPeriod.startDate);
                  setNewEndDate(currentPeriod.endDate);
                  setShowDateEditModal(true);
                }}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-0.5"
              >
                <Edit3 size={12} />
                <span>তারিখ বদলান</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {weeklyPeriods.map(week => {
            const isActive = week.status === 'active';
            const isSelected = selectedWeekId === week.id || (selectedWeekId === 'active' && isActive);

            return (
              <button
                key={week.id}
                onClick={() => setSelectedWeekId(week.id)}
                className={`px-3 py-1.5 rounded-xl font-bold transition whitespace-nowrap ${
                  isSelected
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {isActive ? 'চলতি সপ্তাহ' : 'পুরনো সপ্তাহ'} ({formatDateDMY(week.startDate)} - {formatDateDMY(week.endDate)})
              </button>
            );
          })}
        </div>
      </div>

      {/* Week Overview Hero Card - Clean 3 Pillars without Duplication */}
      <div className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-950 text-white rounded-2xl p-4 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-emerald-200 uppercase tracking-wider block">
              {currentPeriod.status === 'active' ? 'চলতি সপ্তাহের মোট বাকি পাওনা' : 'আর্কাইভকৃত সপ্তাহের বাকি পাওনা'}
            </span>
            <div className="text-3xl font-extrabold text-white mt-0.5">
              {formatCurrency(totalPayable)}
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-emerald-300 block">মোট কাজ</span>
            <span className="text-base font-bold text-amber-300">
              {formatCurrency(totalEarned)}
            </span>
          </div>
        </div>

        {/* 3 Clean Summary Stats (No duplicate numbers) */}
        <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-emerald-700/60 text-xs">
          <div className="bg-emerald-950/50 p-2 rounded-xl border border-emerald-800/80 text-center">
            <span className="text-emerald-300 block text-[10px]">আনলোডিং</span>
            <span className="font-bold text-white text-xs">{formatCurrency(totalUnloading)}</span>
          </div>
          <div className="bg-emerald-950/50 p-2 rounded-xl border border-emerald-800/80 text-center">
            <span className="text-emerald-300 block text-[10px]">খালাসি</span>
            <span className="font-bold text-white text-xs">{formatCurrency(totalKhalsi)}</span>
          </div>
          <div className="bg-emerald-950/50 p-2 rounded-xl border border-emerald-800/80 text-center">
            <span className="text-rose-300 block text-[10px]">মোট অগ্রিম/খরচ</span>
            <span className="font-bold text-rose-200 text-xs">{formatCurrency(totalAdvance)}</span>
          </div>
        </div>

        {/* Share Weekly Report button */}
        <button
          onClick={handleShareWeeklyReport}
          className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition active:scale-98"
        >
          <Share2 size={14} />
          <span>হোয়াটসঅ্যাপে সাপ্তাহিক রিপোর্ট পাঠান</span>
        </button>
      </div>

      {/* Master Worker Ledger Table */}
      <div className="bg-white rounded-2xl p-3.5 border border-gray-200/90 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1">
            <ReceiptText size={16} className="text-emerald-700" />
            কর্মীভিত্তিক সাপ্তাহিক বিবরণী
          </h3>
          <span className="text-xs text-gray-500 font-medium">
            মোট কর্মী: {summaries.length} জন
          </span>
        </div>

        <div className="space-y-2">
          {summaries.map((s, idx) => (
            <div
              key={s.workerId}
              onClick={() => setSelectedWorkerId(s.workerId)}
              className="bg-gray-50/70 hover:bg-emerald-50/40 border border-gray-200/90 rounded-2xl p-3 cursor-pointer transition active:scale-99 shadow-2xs space-y-2"
            >
              {/* Top: Worker Name + Attendance */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-400 w-4 text-center">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-black text-gray-900">
                    {s.workerName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-gray-600 bg-white border border-gray-200 px-2 py-0.5 rounded-md">
                    হাজিরা: {s.daysWorkedCount} দিন
                  </span>
                  <ChevronRight size={14} className="text-gray-400" />
                </div>
              </div>

              {/* 3 Highlighted Key Pillars with distinct colors */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                {/* 1. মোট ভাগা (Blue Highlight) */}
                <div className="bg-blue-50/90 border border-blue-200/90 p-1.5 rounded-xl">
                  <span className="text-[10px] font-bold text-blue-700 block">
                    মোট ভাগা
                  </span>
                  <span className="text-xs sm:text-sm font-black text-blue-900 block mt-0.5">
                    {formatCurrency(s.totalEarnedShare)}
                  </span>
                </div>

                {/* 2. কত খরচা নিয়েছে (Rose/Red Highlight) */}
                <div className="bg-rose-50/90 border border-rose-200/90 p-1.5 rounded-xl">
                  <span className="text-[10px] font-bold text-rose-700 block">
                    খরচা নিয়েছে
                  </span>
                  <span className={`text-xs sm:text-sm font-black block mt-0.5 ${
                    s.totalAdvanceTaken > 0 ? 'text-rose-700' : 'text-gray-500'
                  }`}>
                    {s.totalAdvanceTaken > 0 ? `- ${formatCurrency(s.totalAdvanceTaken)}` : '₹০'}
                  </span>
                </div>

                {/* 3. বাকি পাওনা (Emerald Highlight) */}
                <div className="bg-emerald-50/90 border border-emerald-300 p-1.5 rounded-xl">
                  <span className="text-[10px] font-bold text-emerald-800 block">
                    বাকি পাওনা
                  </span>
                  <span className={`text-xs sm:text-sm font-black block mt-0.5 ${
                    s.remainingPayable > 0 ? 'text-emerald-900' : 'text-gray-500'
                  }`}>
                    {formatCurrency(s.remainingPayable)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Admin: Close Week Action Button */}
      {isAdmin && currentPeriod.status === 'active' && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 shadow-xs space-y-2.5 text-center">
          <div className="flex items-center justify-center gap-1.5 text-amber-900 font-bold text-sm">
            <CheckCircle2 size={18} className="text-amber-700" />
            <span>সপ্তাহ শেষ ও নতুন সপ্তাহ শুরু</span>
          </div>
          <p className="text-xs text-amber-800">
            বর্তমান সপ্তাহের হিসাব চুকিয়ে আর্কাইভ করতে এবং পরবর্তী সপ্তাহের জন্য নতুন হিসাব খাতা খুলতে নিচের বোতাম চাপুন।
          </p>
          <button
            onClick={() => setShowCloseModal(true)}
            className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-xs transition active:scale-98"
          >
            সপ্তাহ শেষ করুন (Close & Archive Week)
          </button>
        </div>
      )}

      {/* Close Week Confirmation Modal */}
      {showCloseModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="text-center space-y-1">
              <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto mb-2">
                <AlertTriangle size={24} />
              </div>
              <h3 className="text-base font-bold text-gray-900">
                সপ্তাহ শেষ করার নিশ্চিতকরণ
              </h3>
              <p className="text-xs text-gray-500">
                {formatDateDMY(currentPeriod.startDate)} - {formatDateDMY(currentPeriod.endDate)}
              </p>
            </div>

            <div className="bg-gray-50 p-3 rounded-xl text-xs space-y-1.5 border border-gray-200">
              <div className="flex justify-between">
                <span className="text-gray-500">মোট ভাগা:</span>
                <span className="font-bold text-gray-900">{formatCurrency(totalEarned)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">মোট অগ্রিম বিতরণ:</span>
                <span className="font-bold text-rose-700">{formatCurrency(totalAdvance)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-gray-200">
                <span className="font-bold text-gray-800">নিট বাকি পাওনা:</span>
                <span className="font-extrabold text-emerald-800 text-sm">{formatCurrency(totalPayable)}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowCloseModal(false)}
                className="flex-1 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold rounded-xl text-xs"
              >
                বাতিল
              </button>
              <button
                onClick={handleCloseWeekConfirm}
                className="flex-1 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs"
              >
                ✓ হ্যাঁ, সপ্তাহ শেষ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Week Dates Modal */}
      {showDateEditModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl space-y-4">
            <h3 className="text-sm font-bold text-gray-900">
              চলতি সপ্তাহের সময়সীমা পরিবর্তন
            </h3>

            <form onSubmit={handleSaveWeekDates} className="space-y-3 text-xs">
              <div>
                <label className="text-[11px] font-bold text-gray-600 block mb-1">
                  সপ্তাহ শুরুর তারিখ
                </label>
                <input
                  type="date"
                  value={newStartDate}
                  onChange={e => setNewStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl font-bold text-gray-900"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-gray-600 block mb-1">
                  সপ্তাহ শেষের তারিখ
                </label>
                <input
                  type="date"
                  value={newEndDate}
                  onChange={e => setNewEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl font-bold text-gray-900"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDateEditModal(false)}
                  className="flex-1 py-2 bg-gray-200 text-gray-800 font-bold rounded-xl"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-emerald-700 text-white font-bold rounded-xl"
                >
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

