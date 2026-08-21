import React from 'react';
import { useApp } from '../context/AppContext';
import {
  calculateWeeklyWorkerSummaries,
  formatCurrency,
  formatDateDMY,
  formatDateWithBengaliDay,
} from '../utils/calculations';
import {
  X,
  Calendar,
  Wallet,
  CheckCircle2,
  Share2,
  PlusCircle,
  TrendingDown,
  Coins,
  Receipt,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

interface WorkerDetailModalProps {
  workerId: string;
  onClose: () => void;
  onAddAdvance?: (workerId: string) => void;
}

export const WorkerDetailModal: React.FC<WorkerDetailModalProps> = ({ workerId, onClose, onAddAdvance }) => {
  const { db, isAdmin, showToast } = useApp();

  if (!db) return null;

  const worker = db.workers.find(w => w.id === workerId);
  if (!worker) return null;

  const activeWeek = db.weeklyPeriods.find(w => w.status === 'active') || db.weeklyPeriods[0];
  if (!activeWeek) return null;

  const summaries = calculateWeeklyWorkerSummaries(
    activeWeek,
    db.workers,
    db.dailyRecords,
    db.advancePayments,
    db.settings
  );

  const summary = summaries.find(s => s.workerId === workerId);
  if (!summary) return null;

  // Map advances by date for this worker
  const advancesByDate: Record<string, { total: number; reasons: string[] }> = {};
  summary.advances.forEach(adv => {
    if (!advancesByDate[adv.date]) {
      advancesByDate[adv.date] = { total: 0, reasons: [] };
    }
    advancesByDate[adv.date].total += Number(adv.amount) || 0;
    if (adv.reason) {
      advancesByDate[adv.date].reasons.push(adv.reason);
    }
  });

  const handleShareWorkerSlip = () => {
    const storageName = db.settings.coldStorageName || 'মা তারা কোল্ড স্টোরেজ';
    const weekTitle = `${formatDateWithBengaliDay(activeWeek.startDate, true)} হতে ${formatDateWithBengaliDay(activeWeek.endDate, true)}`;

    let slip = `🥔 *${storageName}*\n`;
    slip += `👤 *কর্মীর নাম:* ${worker.name}\n`;
    slip += `📅 *সপ্তাহ:* ${weekTitle}\n`;
    slip += `━━━━━━━━━━━━━━━━━━━━━━\n`;
    slip += `⭐ *১. মোট কাজের ভাগা:* ${formatCurrency(summary.totalEarnedShare)} (${summary.daysWorkedCount} দিন কাজ | ${summary.totalContributionUnits.toFixed(1)} পয়েন্ট)\n`;
    slip += `🔻 *২. মোট হাত খরচ নেওয়া:* - ${formatCurrency(summary.totalAdvanceTaken)}\n`;
    slip += `🎯 *৩. এখন অবধি মোট বাকি পাওনা:* *${formatCurrency(summary.remainingPayable)}*\n`;
    slip += `━━━━━━━━━━━━━━━━━━━━━━\n`;
    slip += `📋 *প্রতিদিনের কাজের ও হাত খরচের খতিয়ান:*\n`;

    summary.dailyBreakdown.forEach(d => {
      const dateStr = formatDateWithBengaliDay(d.date, true);
      const advInfo = advancesByDate[d.date];
      const advText = advInfo && advInfo.total > 0 ? ` | 🔻 হাত খরচ: -${formatCurrency(advInfo.total)}` : '';

      if (d.contribution === null) {
        slip += `• ${dateStr}: হিসাব বাকি (—)${advText}\n`;
      } else if (d.contribution === 0) {
        slip += `• ${dateStr}: অনুপস্থিত (₹0)${advText}\n`;
      } else {
        const symbol = d.contribution === 1 ? '১.০ দিন' : `${d.contribution} দিন`;
        slip += `• ${dateStr}: (${symbol}) = ${formatCurrency(d.earned)}${advText}\n`;
      }
    });

    if (summary.advances.length > 0) {
      slip += `━━━━━━━━━━━━━━━━━━━━━━\n`;
      slip += `💵 *হাত খরচ নেওয়ার তালিকা:*\n`;
      summary.advances.forEach(adv => {
        slip += `• ${formatDateWithBengaliDay(adv.date, true)}: -${formatCurrency(adv.amount)} (${adv.reason || 'হাত খরচ'})\n`;
      });
    }

    const webUrl = window.location.origin;
    slip += `━━━━━━━━━━━━━━━━━━━━━━\nলাইভ হিসাবের লিঙ্ক:\n${webUrl}`;

    if (navigator.share) {
      navigator.share({ title: `${worker.name} - কাজের হিসাব`, text: slip }).catch(() => {
        navigator.clipboard.writeText(slip);
        showToast('✓ কর্মীর স্লিপ কপি করা হয়েছে!');
      });
    } else {
      navigator.clipboard.writeText(slip);
      showToast('✓ কর্মীর স্লিপ কপি হয়েছে (হোয়াটসঅ্যাপে পাঠান)');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-lg max-h-[94vh] rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-bottom duration-200">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center font-black text-lg text-emerald-200 shadow-inner">
              {worker.name.charAt(0)}
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black leading-tight line-clamp-1">
                {worker.name}
              </h3>
              <p className="text-[11px] text-emerald-200/90 font-medium">
                {formatDateWithBengaliDay(activeWeek.startDate, true)} হতে {formatDateWithBengaliDay(activeWeek.endDate, true)}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition active:scale-95"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 space-y-3 overflow-y-auto max-h-[calc(94vh-120px)]">
          {/* SINGLE CLEAN SUMMARY BAR - 3 Non-Repetitive Pillars */}
          <div className="grid grid-cols-3 gap-2 text-center">
            {/* 1. মোট ভাগা (Blue) */}
            <div className="bg-blue-50/80 border border-blue-200/80 rounded-2xl p-2.5 shadow-2xs">
              <span className="text-[11px] font-bold text-blue-700 block">
                মোট ভাগা
              </span>
              <span className="text-sm sm:text-base font-black text-blue-950 mt-0.5 block">
                {formatCurrency(summary.totalEarnedShare)}
              </span>
              <span className="text-[10px] text-blue-600 font-medium block mt-0.5">
                {summary.daysWorkedCount} দিন ({summary.totalContributionUnits.toFixed(1)} পয়েন্ট)
              </span>
            </div>

            {/* 2. খরচা নিয়েছে (Rose) */}
            <div className="bg-rose-50/80 border border-rose-200/80 rounded-2xl p-2.5 shadow-2xs">
              <span className="text-[11px] font-bold text-rose-700 block">
                খরচা নিয়েছে
              </span>
              <span className={`text-sm sm:text-base font-black mt-0.5 block ${
                summary.totalAdvanceTaken > 0 ? 'text-rose-700' : 'text-gray-400'
              }`}>
                {summary.totalAdvanceTaken > 0 ? `- ${formatCurrency(summary.totalAdvanceTaken)}` : '₹০'}
              </span>
              <span className="text-[10px] text-rose-600 font-medium block mt-0.5">
                {summary.advances.length > 0 ? `${summary.advances.length} বার নেওয়া` : 'কোনো খরচ নেই'}
              </span>
            </div>

            {/* 3. বাকি পাওনা (Emerald Highlight) */}
            <div className="bg-emerald-50/90 border border-emerald-300 rounded-2xl p-2.5 shadow-2xs">
              <span className="text-[11px] font-bold text-emerald-800 block">
                বাকি পাওনা
              </span>
              <span className={`text-sm sm:text-base font-black mt-0.5 block ${
                summary.remainingPayable > 0 ? 'text-emerald-900' : 'text-gray-500'
              }`}>
                {formatCurrency(summary.remainingPayable)}
              </span>
              <span className="text-[10px] text-emerald-700 font-bold block mt-0.5">
                হাতে পাবে
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleShareWorkerSlip}
              className="flex-1 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition active:scale-98"
            >
              <Share2 size={14} />
              <span>হোয়াটসঅ্যাপে স্লিপ পাঠান</span>
            </button>

            {isAdmin && onAddAdvance && (
              <button
                onClick={() => {
                  onClose();
                  onAddAdvance(workerId);
                }}
                className="py-2.5 px-3 bg-amber-400 hover:bg-amber-300 text-gray-900 font-bold rounded-2xl text-xs flex items-center justify-center gap-1 shadow-xs transition active:scale-98 whitespace-nowrap"
              >
                <PlusCircle size={14} />
                <span>+ হাত খরচ দিন</span>
              </button>
            )}
          </div>

          {/* Unified Daily Ledger Table with Both Work Share AND Hand Expense in Each Row */}
          <div className="bg-white border border-gray-200/90 rounded-3xl p-3 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between pb-1 border-b border-gray-100">
              <div>
                <h4 className="text-xs font-black text-gray-900 flex items-center gap-1">
                  <Calendar size={14} className="text-emerald-700" />
                  প্রতিদিনের কাজের ও হাত খরচের খতিয়ান
                </h4>
                <p className="text-[10px] text-gray-500">
                  তারিখ অনুযায়ী পয়েন্ট, ভাগা ও কত খরচ নিয়েছে তার তালিকা
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                মোট: {summary.totalContributionUnits.toFixed(1)} পয়েন্ট
              </span>
            </div>

            {/* Table Header: 1. Date, 2. Middle Hand Expense (Pink/Red), 3. Work Share */}
            <div className="bg-gray-100/90 px-3 py-1.5 rounded-xl grid grid-cols-12 gap-2 text-[10px] sm:text-[11px] font-bold text-gray-600 border border-gray-200">
              <div className="col-span-5 sm:col-span-5 flex items-center text-gray-800">
                <span>১. তারিখ ও হাজিরা</span>
              </div>
              <div className="col-span-3 sm:col-span-3 text-center">
                <span className="text-rose-800 bg-rose-100/90 px-2 py-0.5 rounded-md font-extrabold border border-rose-200">
                  ২. হাত খরচ
                </span>
              </div>
              <div className="col-span-4 sm:col-span-4 text-right pr-1">
                <span className="text-blue-900 bg-blue-100/80 px-2 py-0.5 rounded-md font-extrabold border border-blue-200">
                  ৩. কাজের ভাগা
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              {summary.dailyBreakdown.map(day => {
                const isPending = day.contribution === null;
                const isAbsent = day.contribution === 0;
                const isFull = day.contribution === 1;

                const dayAdvance = advancesByDate[day.date];
                const hasAdvance = dayAdvance && dayAdvance.total > 0;

                // Day net: earned minus advance on that day
                const dayEarned = day.earned || 0;
                const dayAdvanceAmount = dayAdvance?.total || 0;
                const dayNet = dayEarned - dayAdvanceAmount;

                return (
                  <div
                    key={day.date}
                    className={`p-2.5 rounded-2xl border text-xs grid grid-cols-12 gap-2 items-center transition ${
                      hasAdvance
                        ? 'bg-rose-50/30 border-rose-200'
                        : isAbsent
                        ? 'bg-gray-50/70 border-gray-200/80'
                        : isFull
                        ? 'bg-emerald-50/30 border-emerald-200/80'
                        : isPending
                        ? 'bg-gray-50 border-gray-200/80'
                        : 'bg-blue-50/30 border-blue-200/80'
                    }`}
                  >
                    {/* ZONE 1 (Left): Date + Bengali Day + Points */}
                    <div className="col-span-5 sm:col-span-5">
                      <span className="font-black text-gray-900 text-xs block leading-tight truncate">
                        {formatDateWithBengaliDay(day.date, true)}
                      </span>
                      <span className="text-[10px] text-gray-500 font-medium">
                        {isPending ? (
                          <span className="text-gray-400">এন্ট্রি বাকি</span>
                        ) : isAbsent ? (
                          <span className="text-rose-600 font-bold">অনুপস্থিত (০ পয়েন্ট)</span>
                        ) : isFull ? (
                          <span className="text-emerald-700 font-bold">পুরো কাজ (১.০ পয়েন্ট)</span>
                        ) : (
                          <span className="text-blue-700 font-bold">আংশিক ({day.contribution} পয়েন্ট)</span>
                        )}
                      </span>
                    </div>

                    {/* ZONE 2 (Middle): Hand Expense / Advance in Pink / Red */}
                    <div className="col-span-3 sm:col-span-3 text-center">
                      {hasAdvance ? (
                        <span className="inline-block bg-rose-100 text-rose-800 border border-rose-300 text-[11px] font-black px-2 py-0.5 rounded-lg shadow-2xs">
                          - {formatCurrency(dayAdvance.total)}
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold text-gray-400">
                          ₹০
                        </span>
                      )}
                    </div>

                    {/* ZONE 3 (Right): Work Earned Share & Net */}
                    <div className="col-span-4 sm:col-span-4 text-right pr-1">
                      <span className="font-black text-blue-950 text-xs block">
                        {isPending ? '—' : isAbsent ? '₹0' : formatCurrency(dayEarned)}
                      </span>
                      <span
                        className={`text-[10px] font-bold ${
                          dayNet > 0
                            ? 'text-emerald-700'
                            : dayNet < 0
                            ? 'text-rose-700'
                            : 'text-gray-400'
                        }`}
                      >
                        নিট: {isPending ? '—' : formatCurrency(dayNet)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Itemized Advance Breakdown List (If any advances exist) */}
          <div className="bg-white border border-gray-200/90 rounded-3xl p-3 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-gray-900 flex items-center gap-1">
                <Wallet size={14} className="text-rose-700" />
                তারিখ অনুযায়ী হাত খরচ নেওয়ার তালিকা
              </h4>
              <span className="text-xs font-bold text-rose-800 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200">
                মোট খরচ: {formatCurrency(summary.totalAdvanceTaken)}
              </span>
            </div>

            {summary.advances.length === 0 ? (
              <div className="text-center py-3 text-gray-400 text-xs bg-gray-50 rounded-2xl">
                এই সপ্তাহে কোনো হাত খরচ বা অগ্রিম নেওয়া হয়নি।
              </div>
            ) : (
              <div className="space-y-1.5">
                {summary.advances.map(adv => (
                  <div
                    key={adv.id}
                    className="flex items-center justify-between p-2.5 rounded-2xl bg-rose-50/70 border border-rose-200 text-xs"
                  >
                    <div>
                      <span className="font-black text-gray-900 block">
                        {formatDateWithBengaliDay(adv.date, true)}
                      </span>
                      <span className="text-[10px] text-gray-600 font-medium">
                        {adv.reason || 'হাত খরচ / অগ্রিম'}
                      </span>
                    </div>
                    <span className="font-black text-rose-900 bg-white px-2.5 py-1 rounded-xl border border-rose-200 shadow-2xs">
                      - {formatCurrency(adv.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-3 bg-gray-50 border-t border-gray-100 flex justify-end">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-gray-900 hover:bg-black text-white font-black rounded-2xl text-xs transition active:scale-98"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
};

