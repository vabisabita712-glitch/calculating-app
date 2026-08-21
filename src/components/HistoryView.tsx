import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  calculateWeeklyWorkerSummaries,
  formatCurrency,
  formatNumber,
  formatDateDMY,
  formatDateWithBengaliDay,
  getBengaliDayName,
  getDatesInRange,
} from '../utils/calculations';
import { WeeklyPeriod } from '../types';
import {
  History,
  Calendar,
  Search,
  ChevronDown,
  ChevronUp,
  Share2,
  ReceiptText,
  CheckCircle2,
  Clock,
  ArrowRight,
  Truck,
  PackageOpen,
  Wallet,
  Users,
  Copy,
  Filter,
  ChevronRight,
} from 'lucide-react';

export const HistoryView: React.FC = () => {
  const { db, setSelectedWorkerId, showToast } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'closed'>('all');
  const [expandedWeekId, setExpandedWeekId] = useState<string | null>(null);

  if (!db) return null;

  const weeklyPeriods = db.weeklyPeriods || [];

  // Filtered weekly periods
  const filteredWeeks = useMemo(() => {
    return weeklyPeriods.filter(week => {
      const matchesStatus =
        statusFilter === 'all' ? true : week.status === statusFilter;
      const matchesSearch =
        week.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        week.startDate.includes(searchTerm) ||
        week.endDate.includes(searchTerm);
      return matchesStatus && matchesSearch;
    });
  }, [weeklyPeriods, searchTerm, statusFilter]);

  // Overall lifetime/historical aggregates
  const historyStats = useMemo(() => {
    let totalWork = 0;
    let totalAdvance = 0;
    let totalPayable = 0;
    let totalPackets = 0;
    let totalVehicles = 0;

    weeklyPeriods.forEach(week => {
      const summaries = calculateWeeklyWorkerSummaries(
        week,
        db.workers,
        db.dailyRecords,
        db.advancePayments,
        db.settings
      );

      const weekEarned = summaries.reduce((sum, s) => sum + s.totalEarnedShare, 0);
      const weekAdvance = summaries.reduce((sum, s) => sum + s.totalAdvanceTaken, 0);
      const weekPayable = summaries.reduce((sum, s) => sum + s.remainingPayable, 0);

      totalWork += weekEarned;
      totalAdvance += weekAdvance;
      totalPayable += weekPayable;

      const dates = getDatesInRange(week.startDate, week.endDate);
      dates.forEach(d => {
        const rec = db.dailyRecords[d];
        if (rec) {
          totalPackets += rec.unloadingPackets || 0;
          totalVehicles += rec.khalsiVehicles?.length || 0;
        }
      });
    });

    return {
      totalWeeksCount: weeklyPeriods.length,
      totalWork,
      totalAdvance,
      totalPayable,
      totalPackets,
      totalVehicles,
    };
  }, [weeklyPeriods, db.workers, db.dailyRecords, db.advancePayments, db.settings]);

  const handleShareWeek = (week: WeeklyPeriod) => {
    const storageName = db.settings.coldStorageName || 'মা তারা কোল্ড স্টোরেজ';
    const weekTitle = `${formatDateWithBengaliDay(week.startDate, true)} হতে ${formatDateWithBengaliDay(week.endDate, true)}`;

    const summaries = calculateWeeklyWorkerSummaries(
      week,
      db.workers,
      db.dailyRecords,
      db.advancePayments,
      db.settings
    );

    const totalEarned = summaries.reduce((sum, s) => sum + s.totalEarnedShare, 0);
    const totalAdvance = summaries.reduce((sum, s) => sum + s.totalAdvanceTaken, 0);
    const totalPayable = summaries.reduce((sum, s) => sum + s.remainingPayable, 0);

    let text = `🥔 *${storageName} — সাপ্তাহিক হিসাব হিস্ট্রি*\n`;
    text += `📅 *সপ্তাহ:* ${weekTitle}\n`;
    text += `🏷️ *স্ট্যাটাস:* ${week.status === 'active' ? 'চলতি সপ্তাহ' : 'পরিশোধিত ও সমাপ্ত'}\n`;
    text += `━━━━━━━━━━━━━━━━━━\n`;
    text += `💰 *মোট কাজের টাকা:* ${formatCurrency(totalEarned)}\n`;
    text += `🔻 *মোট হাত খরচ (অগ্রিম):* ${formatCurrency(totalAdvance)}\n`;
    text += `🎯 *নিট প্রদেয় / পরিশোধিত:* ${formatCurrency(totalPayable)}\n`;
    text += `━━━━━━━━━━━━━━━━━━\n`;
    text += `📋 *কর্মীদের কাজের ও পাওনা হিসাব:*\n`;

    summaries
      .filter(s => s.daysWorkedCount > 0 || s.totalEarnedShare > 0)
      .forEach(s => {
        text += `• ${s.workerName}: (${s.daysWorkedCount} দিন) ভাগা ${formatCurrency(s.totalEarnedShare)} - খরচ ${formatCurrency(s.totalAdvanceTaken)} = *হাতে পাবে ${formatCurrency(s.remainingPayable)}*\n`;
      });

    const webUrl = window.location.origin;
    text += `━━━━━━━━━━━━━━━━━━\nলাইভ হিসাব লিঙ্ক:\n${webUrl}`;

    if (navigator.share) {
      navigator.share({ title: `${week.title} - কাজের হিসাব`, text }).catch(() => {
        navigator.clipboard.writeText(text);
        showToast('✓ সাপ্তাহিক হিসাব কপি হয়েছে!');
      });
    } else {
      navigator.clipboard.writeText(text);
      showToast('✓ সাপ্তাহিক হিসাব কপি হয়েছে (হোয়াটসঅ্যাপে পাঠান)');
    }
  };

  return (
    <div className="space-y-4 pb-20 pt-2 px-3 max-w-xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-gray-900 to-emerald-950 text-white rounded-3xl p-4 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-emerald-800/80 border border-emerald-600 flex items-center justify-center text-emerald-200">
              <History size={22} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white leading-tight">
                কাজের ইতিহাস ও সাপ্তাহিক আর্কাইভ
              </h2>
              <p className="text-[11px] text-emerald-300 font-medium">
                সকল সপ্তাহের সম্পূর্ণ ডেটা, ভাগা ও হাত খরচের খতিয়ান
              </p>
            </div>
          </div>
          <span className="text-xs bg-emerald-800/90 text-emerald-200 px-2.5 py-1 rounded-xl font-bold border border-emerald-600">
            {weeklyPeriods.length} সপ্তাহ রেকর্ড
          </span>
        </div>

        {/* Lifetime Historical Aggregates */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-emerald-800/60 text-center">
          <div className="bg-emerald-950/60 p-2.5 rounded-2xl border border-emerald-800/60">
            <span className="text-[10px] font-medium text-emerald-300 block">মোট কাজের টাকা</span>
            <span className="text-sm sm:text-base font-black text-amber-300 mt-0.5 block">
              {formatCurrency(historyStats.totalWork)}
            </span>
          </div>
          <div className="bg-emerald-950/60 p-2.5 rounded-2xl border border-emerald-800/60">
            <span className="text-[10px] font-medium text-rose-300 block">মোট হাত খরচ</span>
            <span className="text-sm sm:text-base font-black text-rose-200 mt-0.5 block">
              {formatCurrency(historyStats.totalAdvance)}
            </span>
          </div>
          <div className="bg-emerald-950/60 p-2.5 rounded-2xl border border-emerald-800/60">
            <span className="text-[10px] font-medium text-emerald-200 block">নিট পরিশোধিত</span>
            <span className="text-sm sm:text-base font-black text-emerald-300 mt-0.5 block">
              {formatCurrency(historyStats.totalPayable)}
            </span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-3 border border-gray-200 shadow-xs space-y-2.5">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
          <input
            type="text"
            placeholder="সপ্তাহ বা তারিখ খুঁজুন (যেমন: আগস্ট, 2026)..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-emerald-500 font-medium"
          />
        </div>

        <div className="flex items-center justify-between gap-1 overflow-x-auto text-xs">
          <span className="text-[11px] font-bold text-gray-500 shrink-0">ফিল্টার:</span>
          <div className="flex gap-1.5 shrink-0">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-xl font-bold text-[11px] transition ${
                statusFilter === 'all'
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              সব সপ্তাহ ({weeklyPeriods.length})
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`px-3 py-1 rounded-xl font-bold text-[11px] transition ${
                statusFilter === 'active'
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              চলতি সপ্তাহ
            </button>
            <button
              onClick={() => setStatusFilter('closed')}
              className={`px-3 py-1 rounded-xl font-bold text-[11px] transition ${
                statusFilter === 'closed'
                  ? 'bg-emerald-700 text-white shadow-2xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              সমাপ্ত / আর্কাইভ
            </button>
          </div>
        </div>
      </div>

      {/* Week Cards List */}
      <div className="space-y-3">
        {filteredWeeks.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-3xl border border-gray-200 text-gray-500 space-y-2">
            <History size={36} className="mx-auto text-gray-300" />
            <p className="text-xs font-bold">কোনো হিসাবের সপ্তাহ পাওয়া যায়নি।</p>
          </div>
        ) : (
          filteredWeeks.map((week, index) => {
            const isExpanded = expandedWeekId === week.id;
            const isActive = week.status === 'active';

            // Calculate weekly worker summaries
            const summaries = calculateWeeklyWorkerSummaries(
              week,
              db.workers,
              db.dailyRecords,
              db.advancePayments,
              db.settings
            );

            const weekEarned = summaries.reduce((sum, s) => sum + s.totalEarnedShare, 0);
            const weekAdvance = summaries.reduce((sum, s) => sum + s.totalAdvanceTaken, 0);
            const weekPayable = summaries.reduce((sum, s) => sum + s.remainingPayable, 0);

            // Daily records breakdown for this week
            const dates = getDatesInRange(week.startDate, week.endDate);
            let weekPackets = 0;
            let weekVehicles = 0;
            let weekUnloadingTotal = 0;
            let weekKhalsiTotal = 0;
            let weekWorkTotal = 0;
            let weekAdvTotal = 0;

            const daysData = dates.map(dateStr => {
              const rec = db.dailyRecords[dateStr];
              const uMoney = rec?.unloadingTotal || 0;
              const kMoney = rec?.khalsiTotal || 0;
              const uPackets = rec?.unloadingPackets || 0;
              const kVehicles = rec?.khalsiVehicles?.length || 0;
              const dayWork = uMoney + kMoney;

              const dayAdv = (db.advancePayments || [])
                .filter(a => a.date === dateStr)
                .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);

              const dayNet = dayWork - dayAdv;

              weekPackets += uPackets;
              weekVehicles += kVehicles;
              weekUnloadingTotal += uMoney;
              weekKhalsiTotal += kMoney;
              weekWorkTotal += dayWork;
              weekAdvTotal += dayAdv;

              return {
                date: dateStr,
                record: rec,
                unloadingMoney: uMoney,
                khalsiMoney: kMoney,
                unloadingPackets: uPackets,
                khalsiVehicles: kVehicles,
                dayWork,
                dayAdv,
                dayNet,
              };
            });

            const weekNetCash = weekWorkTotal - weekAdvTotal;

            return (
              <div
                key={week.id}
                className={`bg-white rounded-3xl border transition-all shadow-xs overflow-hidden ${
                  isActive
                    ? 'border-emerald-400/90 ring-1 ring-emerald-400/50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                {/* Week Header */}
                <div className="p-3.5 sm:p-4 bg-gray-50/60 border-b border-gray-100">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-gray-900">
                          {week.title || `সপ্তাহ ${index + 1}`}
                        </span>
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                            চলতি সপ্তাহ
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-200 text-gray-700">
                            <CheckCircle2 size={11} className="text-gray-600" />
                            পরিশোধিত ও সমাপ্ত
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-bold text-emerald-800 mt-1 flex items-center gap-1">
                        <Calendar size={13} className="text-emerald-700" />
                        <span>
                          {formatDateWithBengaliDay(week.startDate, true)} হতে {formatDateWithBengaliDay(week.endDate, true)}
                        </span>
                      </p>
                    </div>

                    <button
                      onClick={() => handleShareWeek(week)}
                      className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition active:scale-95 text-xs font-bold flex items-center gap-1"
                      title="হোয়াটসঅ্যাপে পাঠান"
                    >
                      <Share2 size={14} />
                      <span className="hidden sm:inline">শেয়ার</span>
                    </button>
                  </div>

                  {/* Summary Metric Strip */}
                  <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                    <div className="bg-emerald-50/70 p-2 rounded-xl border border-emerald-100">
                      <span className="text-[10px] font-bold text-emerald-800 block">মোট কাজ</span>
                      <span className="text-xs sm:text-sm font-black text-emerald-950 block mt-0.5">
                        {formatCurrency(weekWorkTotal)}
                      </span>
                    </div>

                    <div className="bg-rose-50/70 p-2 rounded-xl border border-rose-100">
                      <span className="text-[10px] font-bold text-rose-800 block">মোট হাত খরচ</span>
                      <span className="text-xs sm:text-sm font-black text-rose-900 block mt-0.5">
                        - {formatCurrency(weekAdvTotal)}
                      </span>
                    </div>

                    <div className="bg-amber-50/80 p-2 rounded-xl border border-amber-200">
                      <span className="text-[10px] font-bold text-amber-900 block">হাতে পরিশোধ/বাকি</span>
                      <span className="text-xs sm:text-sm font-black text-amber-950 block mt-0.5">
                        {formatCurrency(weekNetCash)}
                      </span>
                    </div>
                  </div>

                  {/* Toggle Detailed View Button */}
                  <button
                    onClick={() => setExpandedWeekId(isExpanded ? null : week.id)}
                    className="mt-3 w-full py-2 px-3 rounded-xl bg-white hover:bg-gray-100 border border-gray-200 text-gray-800 text-xs font-black flex items-center justify-center gap-1.5 transition active:scale-98 shadow-2xs"
                  >
                    <span>{isExpanded ? 'বিস্তারিত হিসাব লুকান' : 'বিস্তারিত দেখুন ও পুরো হিসাব খুলুন'}</span>
                    {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>
                </div>

                {/* Expanded Full Week Ledger Details */}
                {isExpanded && (
                  <div className="p-3.5 sm:p-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200 bg-white">
                    {/* Master Formula Box */}
                    <div className="bg-emerald-950 text-white p-3 rounded-2xl border border-emerald-800 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-emerald-200">
                        <span>আনলোডিং + খালাসি = মোট কাজ:</span>
                        <span className="font-extrabold text-white">
                          {formatCurrency(weekUnloadingTotal)} + {formatCurrency(weekKhalsiTotal)} = {formatCurrency(weekWorkTotal)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-rose-300">
                        <span>মোট দেওয়া হাত খরচ:</span>
                        <span className="font-extrabold text-rose-300">- {formatCurrency(weekAdvTotal)}</span>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-emerald-800 text-amber-300 font-black">
                        <span>শনিবারের চূড়ান্ত নিট ক্যাশ:</span>
                        <span className="text-sm text-amber-300">{formatCurrency(weekNetCash)}</span>
                      </div>
                    </div>

                    {/* 1. Daily Breakdown for this week */}
                    <div>
                      <h4 className="text-xs font-black text-gray-900 mb-2 flex items-center gap-1.5">
                        <Calendar size={14} className="text-emerald-700" />
                        <span>সপ্তাহের প্রতিদিনের কাজের খতিয়ান</span>
                      </h4>

                      <div className="space-y-1.5">
                        {daysData.map(d => {
                          const hasWork = d.dayWork > 0;
                          const hasAdv = d.dayAdv > 0;

                          return (
                            <div
                              key={d.date}
                              className={`p-2.5 rounded-2xl text-xs border grid grid-cols-12 gap-1 items-center ${
                                hasWork || hasAdv
                                  ? 'bg-emerald-50/30 border-emerald-200/80'
                                  : 'bg-gray-50/60 border-gray-200/60 text-gray-400'
                              }`}
                            >
                              <div className="col-span-5">
                                <span className="font-bold text-gray-900 block truncate">
                                  {formatDateWithBengaliDay(d.date, true)}
                                </span>
                                <span className="text-[10px] text-gray-500 block truncate">
                                  আন: {formatNumber(d.unloadingPackets)} প্যা. ({formatCurrency(d.unloadingMoney)})
                                </span>
                              </div>

                              <div className="col-span-3 text-center">
                                <span className="text-[11px] font-bold text-gray-800 block">
                                  খালাসি: {formatCurrency(d.khalsiMoney)}
                                </span>
                                <span className="text-[9px] text-gray-500 block">
                                  {d.khalsiVehicles} গাড়ি
                                </span>
                              </div>

                              <div className="col-span-4 text-right pr-1">
                                <span className="font-black text-emerald-950 block text-xs">
                                  কাজ: {formatCurrency(d.dayWork)}
                                </span>
                                {hasAdv ? (
                                  <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-1 py-0.2 rounded border border-rose-200 inline-block mt-0.5">
                                    খরচ: - {formatCurrency(d.dayAdv)}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-gray-400 block">
                                    খরচ: ₹০
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. Worker-by-worker list for this week */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-xs font-black text-gray-900 flex items-center gap-1.5">
                          <Users size={14} className="text-emerald-700" />
                          <span>কর্মীভিত্তিক পাওনা ও অগ্রিম তালিকা</span>
                        </h4>
                        <span className="text-[10px] text-gray-500">
                          (নামে চাপ দিলে কর্মীর স্লিপ দেখা যাবে)
                        </span>
                      </div>

                      <div className="space-y-2">
                        {summaries.map((s, idx) => (
                          <div
                            key={s.workerId}
                            onClick={() => setSelectedWorkerId(s.workerId)}
                            className="bg-gray-50/70 hover:bg-emerald-50/40 border border-gray-200/90 rounded-2xl p-2.5 cursor-pointer transition active:scale-99 shadow-2xs space-y-2"
                          >
                            {/* Top: Worker Name + Attendance */}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-gray-400 w-4 text-center">
                                  {idx + 1}
                                </span>
                                <span className="text-xs sm:text-sm font-black text-gray-900">
                                  {s.workerName}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] font-semibold text-gray-600 bg-white border border-gray-200 px-2 py-0.5 rounded-md">
                                  হাজিরা: {s.daysWorkedCount} দিন
                                </span>
                                <ChevronRight size={13} className="text-gray-400" />
                              </div>
                            </div>

                            {/* 3 Highlighted Key Pillars */}
                            <div className="grid grid-cols-3 gap-1.5 text-center">
                              {/* 1. মোট ভাগা */}
                              <div className="bg-blue-50/90 border border-blue-200/90 p-1.5 rounded-xl">
                                <span className="text-[9px] font-bold text-blue-700 block">
                                  মোট ভাগা
                                </span>
                                <span className="text-xs font-black text-blue-900 block mt-0.5">
                                  {formatCurrency(s.totalEarnedShare)}
                                </span>
                              </div>

                              {/* 2. খরচা নিয়েছে */}
                              <div className="bg-rose-50/90 border border-rose-200/90 p-1.5 rounded-xl">
                                <span className="text-[9px] font-bold text-rose-700 block">
                                  খরচা নিয়েছে
                                </span>
                                <span className={`text-xs font-black block mt-0.5 ${
                                  s.totalAdvanceTaken > 0 ? 'text-rose-700' : 'text-gray-500'
                                }`}>
                                  {s.totalAdvanceTaken > 0 ? `- ${formatCurrency(s.totalAdvanceTaken)}` : '₹০'}
                                </span>
                              </div>

                              {/* 3. বাকি পাওনা */}
                              <div className="bg-emerald-50/90 border border-emerald-300 p-1.5 rounded-xl">
                                <span className="text-[9px] font-bold text-emerald-800 block">
                                  বাকি পাওনা
                                </span>
                                <span className={`text-xs font-black block mt-0.5 ${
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
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
