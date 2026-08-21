import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  calculateDailyWorkerShares,
  formatCurrency,
  formatNumber,
  formatDateDMY,
  formatDateWithBengaliDay,
  getBengaliDayName,
  getTodayDateString,
  getYesterdayDateString,
  getDatesInRange,
} from '../utils/calculations';
import {
  Truck,
  PackageOpen,
  Users,
  Wallet,
  ChevronDown,
  ChevronUp,
  Share2,
  Edit3,
  Calendar,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Search,
  ChevronRight,
  ChevronLeft,
  Clock,
} from 'lucide-react';

export const TodayDashboard: React.FC = () => {
  const {
    db,
    selectedDate,
    setSelectedDate,
    isAdmin,
    setActiveTab,
    setSelectedWorkerId,
    showToast,
  } = useApp();

  const [showKhalsiDetails, setShowKhalsiDetails] = useState(true);
  const [workerSearch, setWorkerSearch] = useState('');
  const [workerFilter, setWorkerFilter] = useState<'all' | 'worked' | 'absent' | 'full' | 'partial'>('all');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const todayStr = getTodayDateString();
  const yesterdayStr = getYesterdayDateString();

  const record = db?.dailyRecords?.[selectedDate];
  const workers = db?.workers || [];
  const activeWorkers = workers.filter(w => w.active);
  const settings = db?.settings;

  const {
    dailyTotal,
    totalUnits,
    perUnitRate,
    workedCount,
    absentCount,
    fullCount,
    partialCount,
    workerShares,
  } = calculateDailyWorkerShares(record, workers, settings?.distributionMode);

  // Generate all available dates: active weekly period, historical daily records, and past 14 days
  const availableDates = useMemo(() => {
    const dateSet = new Set<string>();

    // 1. Add all dates from active week period
    const activeWeek = db?.weeklyPeriods?.find(w => w.status === 'active') || db?.weeklyPeriods?.[0];
    if (activeWeek) {
      getDatesInRange(activeWeek.startDate, activeWeek.endDate).forEach(d => dateSet.add(d));
    }

    // 2. Add all recorded dates in database
    if (db?.dailyRecords) {
      Object.keys(db.dailyRecords).forEach(d => dateSet.add(d));
    }

    // 3. Add past 14 days up to today
    const curr = new Date();
    for (let i = 0; i < 14; i++) {
      const d = new Date(curr);
      d.setDate(d.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      dateSet.add(`${yyyy}-${mm}-${dd}`);
    }

    // Always include selectedDate
    if (selectedDate) {
      dateSet.add(selectedDate);
    }

    // Sort descending (latest date first)
    return Array.from(dateSet).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  }, [db?.weeklyPeriods, db?.dailyRecords, selectedDate]);

  // Scroll active date into view smoothly
  useEffect(() => {
    if (scrollContainerRef.current) {
      const selectedEl = scrollContainerRef.current.querySelector(`[data-date="${selectedDate}"]`);
      if (selectedEl) {
        selectedEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  }, [selectedDate]);

  const scrollDates = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = direction === 'left' ? -220 : 220;
      scrollContainerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Map advances for the selected date
  const todayAdvancesMap = useMemo(() => {
    const map: Record<string, number> = {};
    (db?.advancePayments || [])
      .filter(a => a.date === selectedDate)
      .forEach(a => {
        map[a.workerId] = (map[a.workerId] || 0) + (Number(a.amount) || 0);
      });
    return map;
  }, [db?.advancePayments, selectedDate]);

  // Filtered workers list
  const filteredShares = workerShares.filter(s => {
    const matchesSearch = s.workerName.toLowerCase().includes(workerSearch.toLowerCase());
    if (!matchesSearch) return false;

    if (workerFilter === 'worked') return s.contribution > 0;
    if (workerFilter === 'absent') return s.contribution === 0;
    if (workerFilter === 'full') return s.contribution >= 1;
    if (workerFilter === 'partial') return s.contribution > 0 && s.contribution < 1;
    return true;
  });

  const handleShareToWhatsApp = () => {
    const storageName = settings?.coldStorageName || 'মা তারা কোল্ড স্টোরেজ';
    const dateFormatted = formatDateWithBengaliDay(selectedDate);
    
    let text = `🥔 *${storageName}*\n📅 *তারিখ ও বার:* ${dateFormatted}\n━━━━━━━━━━━━━━━━━━\n`;
    text += `📦 *আনলোডিং:* ${formatNumber(record?.unloadingPackets || 0)} প্যাকেট (${formatCurrency(record?.unloadingTotal || 0)})\n`;
    text += `🚛 *খালাসি:* ${record?.khalsiVehicles?.length || 0} গাড়ি (${formatCurrency(record?.khalsiTotal || 0)})\n`;
    text += `💰 *মোট কাজ:* ${formatCurrency(dailyTotal)}\n`;
    text += `👥 *উপস্থিত:* ${workedCount} জন (${totalUnits.toFixed(1)} পয়েন্ট) | *অনুপস্থিত:* ${absentCount} জন\n`;
    if (totalUnits > 0) {
      text += `🎯 *১ জনের পুরো ভাগা (১.০):* ${formatCurrency(perUnitRate)}\n`;
    }
    text += `━━━━━━━━━━━━━━━━━━\n`;
    text += `📋 *কর্মী ভাগা তালিকা:*\n`;

    workerShares
      .filter(w => w.contribution > 0)
      .forEach(w => {
        const symbol = w.contribution === 1 ? '✓ ১.০' : `${w.contribution}`;
        text += `• ${w.workerName}: (${symbol}) = ${formatCurrency(w.earnedAmount)}\n`;
      });

    if (absentCount > 0) {
      text += `\n❌ *অনুপস্থিত (${absentCount} জন):* `;
      const absentNames = workerShares.filter(w => w.contribution === 0).map(w => w.workerName).join(', ');
      text += `${absentNames} (ভাগা ₹০)\n`;
    }

    const webUrl = window.location.origin;
    text += `━━━━━━━━━━━━━━━━━━\nবিস্তারিত ও নিজের হিসাব দেখতে:\n${webUrl}`;

    if (navigator.share) {
      navigator.share({ title: `${storageName} - ${dateFormatted}`, text }).catch(() => {
        navigator.clipboard.writeText(text);
        showToast('✓ হোয়াটসঅ্যাপ রিপোর্ট কপি করা হয়েছে!');
      });
    } else {
      navigator.clipboard.writeText(text);
      showToast('✓ হোয়াটসঅ্যাপ রিপোর্ট কপি হয়েছে (গ্রুপে পেস্ট করুন)');
    }
  };

  return (
    <div className="space-y-3.5 pb-20 pt-2 px-3 max-w-xl mx-auto">
      {/* Interactive Date & Weekday Carousel Navigator with Smooth Scrolling & Left/Right Arrows */}
      <div className="bg-white rounded-2xl p-3 border border-gray-200 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Calendar size={15} className="text-emerald-700" />
            <span className="text-xs font-black text-gray-800">
              তারিখ ও বারের তালিকা (স্ক্রল করুন)
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Scroll Navigation Arrows */}
            <button
              onClick={() => scrollDates('left')}
              title="বামে সরান"
              className="p-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition active:scale-95 border border-gray-300"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={() => scrollDates('right')}
              title="ডানে সরান"
              className="p-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition active:scale-95 border border-gray-300"
            >
              <ChevronRight size={14} />
            </button>

            {/* Custom Date Picker */}
            <div className="relative ml-1">
              <input
                type="date"
                value={selectedDate}
                onChange={e => e.target.value && setSelectedDate(e.target.value)}
                className="opacity-0 absolute inset-0 w-full h-full cursor-pointer z-10"
              />
              <button className="flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 px-2 py-1 rounded-lg text-[11px] font-bold border border-emerald-300 transition">
                <Calendar size={12} className="text-emerald-700" />
                <span>ক্যালেন্ডার</span>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Horizontal Date Carousel (Won't squeeze or wrap) */}
        <div
          ref={scrollContainerRef}
          className="flex items-center gap-2 overflow-x-auto pb-2 pt-1 scroll-smooth snap-x snap-mandatory"
          style={{ WebkitOverflowScrolling: 'touch', scrollbarWidth: 'thin' }}
        >
          {availableDates.map(dateStr => {
            const isSel = dateStr === selectedDate;
            const isTodayItem = dateStr === todayStr;
            const isYesterdayItem = dateStr === yesterdayStr;
            const dayName = getBengaliDayName(dateStr, true);
            const dateObj = new Date(dateStr + 'T12:00:00');
            const dayNum = dateObj.getDate();
            const monthShort = dateObj.toLocaleString('en-US', { month: 'short' });

            const dayRecord = db?.dailyRecords?.[dateStr];
            const hasWork = dayRecord && ((dayRecord.unloadingTotal || 0) + (dayRecord.khalsiTotal || 0)) > 0;
            const dayTotalWork = hasWork ? (dayRecord.unloadingTotal || 0) + (dayRecord.khalsiTotal || 0) : 0;

            return (
              <button
                key={dateStr}
                data-date={dateStr}
                onClick={() => setSelectedDate(dateStr)}
                className={`shrink-0 flex flex-col items-center justify-center w-[84px] py-2 px-1.5 rounded-2xl border transition-all active:scale-95 text-center snap-start ${
                  isSel
                    ? 'bg-emerald-800 text-white border-emerald-950 shadow-md ring-2 ring-emerald-500/60'
                    : hasWork
                    ? 'bg-emerald-50/80 border-emerald-200 hover:bg-emerald-100 text-gray-800'
                    : 'bg-gray-50 border-gray-200 hover:bg-gray-100 text-gray-600'
                }`}
              >
                {/* Day of week (বার) */}
                <span className={`text-[10px] font-black uppercase tracking-tight truncate w-full ${isSel ? 'text-emerald-200' : 'text-emerald-800'}`}>
                  {isTodayItem ? 'আজ (আজকে)' : isYesterdayItem ? 'গতকাল' : dayName}
                </span>

                {/* Date number */}
                <span className={`text-base font-black leading-tight my-0.5 ${isSel ? 'text-white' : 'text-gray-900'}`}>
                  {dayNum} {monthShort}
                </span>

                {/* Status or work money */}
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md truncate max-w-[76px] ${
                    isSel
                      ? 'bg-emerald-950/70 text-emerald-200'
                      : hasWork
                      ? 'bg-emerald-100 text-emerald-900 font-black'
                      : 'text-gray-400 bg-gray-100'
                  }`}
                >
                  {hasWork ? formatCurrency(dayTotalWork) : 'কাজ নেই'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Date Indicator Banner */}
        <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-gray-500 font-medium">নির্বাচিত তারিখ:</span>
            <span className="font-black text-gray-900 bg-gray-100 px-2 py-0.5 rounded-md text-xs">
              {formatDateWithBengaliDay(selectedDate)}
            </span>
          </div>

          <div>
            {record?.status === 'completed' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                <CheckCircle2 size={12} className="text-emerald-600" />
                হিসাব সম্পন্ন
              </span>
            ) : record?.status === 'partial' ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                <AlertCircle size={12} className="text-amber-600" />
                আংশিক এন্ট্রি
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-600 border border-gray-300">
                হিসাব বাকি
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Hero: Daily Total Work Card */}
      <div className="bg-gradient-to-br from-emerald-800 to-teal-900 text-white rounded-3xl p-4 shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-6 -mt-6 w-32 h-32 bg-white/5 rounded-full blur-xl pointer-events-none" />
        
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">
              {formatDateWithBengaliDay(selectedDate, true)} এর মোট কাজ
            </span>
            <div className="text-3xl sm:text-4xl font-black tracking-tight mt-1 text-white flex items-baseline gap-1">
              <span>{formatCurrency(dailyTotal)}</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center backdrop-blur-xs border border-white/10 text-emerald-300">
            <TrendingUp size={26} />
          </div>
        </div>

        {/* Per-Unit Share Breakdown */}
        <div className="mt-3.5 pt-3 border-t border-emerald-600/50 grid grid-cols-2 gap-2 text-xs">
          <div className="bg-emerald-950/40 rounded-xl p-2.5 border border-emerald-700/50">
            <span className="text-emerald-300 block text-[11px] font-medium">উপস্থিত কর্মী</span>
            <span className="text-base font-black text-white">
              {workedCount} জন
            </span>
            <span className="text-[10px] text-emerald-300 ml-1 font-bold">
              ({totalUnits.toFixed(1)} পয়েন্ট)
            </span>
          </div>

          <div className="bg-emerald-950/40 rounded-xl p-2.5 border border-emerald-700/50">
            <span className="text-emerald-300 block text-[11px] font-medium">১ জনের পুরো ভাগা (১.০)</span>
            <span className="text-base font-black text-amber-300">
              {totalUnits > 0 ? formatCurrency(perUnitRate) : '₹0'}
            </span>
          </div>
        </div>

        {/* Admin Edit Prompt if in Admin Mode */}
        {isAdmin && (
          <button
            onClick={() => setActiveTab('admin')}
            className="mt-3 w-full py-2 bg-amber-400 hover:bg-amber-300 text-gray-900 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-98"
          >
            <Edit3 size={14} />
            <span>এই তারিখের কাজ এডিট / এন্ট্রি করুন</span>
          </button>
        )}
      </div>

      {/* Two Source Cards: Unloading vs Khalsi */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Unloading Card */}
        <div className="bg-white rounded-2xl p-3.5 border border-gray-200/90 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-gray-500 mb-1">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1">
                <PackageOpen size={15} className="text-emerald-600" />
                আনলোডিং
              </span>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-bold">
                @ {formatCurrency(record?.unloadingRate || settings?.unloadingRate || 10)}
              </span>
            </div>
            <div className="text-xl font-black text-gray-900 mt-1">
              {formatCurrency(record?.unloadingTotal || 0)}
            </div>
          </div>
          <div className="mt-2 text-xs text-gray-500 font-medium">
            প্যাকেট: <span className="font-bold text-gray-800">{formatNumber(record?.unloadingPackets || 0)}</span>
          </div>
        </div>

        {/* Khalsi Card */}
        <div className="bg-white rounded-2xl p-3.5 border border-gray-200/90 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-gray-500 mb-1">
              <span className="text-xs font-bold text-gray-700 flex items-center gap-1">
                <Truck size={15} className="text-blue-600" />
                খালাসি
              </span>
              <span className="text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded font-bold">
                গাড়ি ভিত্তিক
              </span>
            </div>
            <div className="text-xl font-black text-gray-900 mt-1">
              {formatCurrency(record?.khalsiTotal || 0)}
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-gray-500 font-medium">
            <span>গাড়ি: <span className="font-bold text-gray-800">{record?.khalsiVehicles?.length || 0} টি</span></span>
            <button
              onClick={() => setShowKhalsiDetails(!showKhalsiDetails)}
              className="text-blue-600 hover:text-blue-800 font-bold text-[11px] flex items-center"
            >
              {showKhalsiDetails ? 'লুকান' : 'বিস্তারিত'}
              {showKhalsiDetails ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
          </div>
        </div>
      </div>

      {/* Khalsi Vehicle Details Section (Collapsible) */}
      {showKhalsiDetails && (record?.khalsiVehicles?.length || 0) > 0 && (
        <div className="bg-blue-50/70 rounded-2xl p-3.5 border border-blue-200/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-blue-900 flex items-center gap-1">
              <Truck size={14} className="text-blue-700" />
              গাড়ি অনুযায়ী খালাসির তালিকা
            </span>
            <span className="text-xs font-black text-blue-800">
              মোট: {formatCurrency(record?.khalsiTotal || 0)}
            </span>
          </div>

          <div className="space-y-1.5">
            {record?.khalsiVehicles?.map((v, idx) => (
              <div
                key={v.id || idx}
                className="bg-white rounded-xl p-2.5 border border-blue-100 flex items-center justify-between text-xs shadow-2xs"
              >
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 font-bold text-[10px] flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="font-bold text-gray-800">
                    {v.vehicleNumber || `গাড়ি ${idx + 1}`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-500 font-medium">
                    {formatNumber(v.packetCount)} প্যাকেট
                  </span>
                  <span className="font-black text-blue-900 bg-blue-50 px-2 py-0.5 rounded-md">
                    {formatCurrency(v.paidAmount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WhatsApp Share Daily Report Button */}
      <button
        onClick={handleShareToWhatsApp}
        className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition active:scale-98"
      >
        <Share2 size={17} />
        <span>হোয়াটসঅ্যাপে এই দিনের হিসাব পাঠান ({formatDateWithBengaliDay(selectedDate, true)})</span>
      </button>

      {/* Workers Roster for the day */}
      <div className="bg-white rounded-2xl p-3.5 border border-gray-200/90 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
              <Users size={16} className="text-emerald-700" />
              কর্মীদের ভাগা ও উপস্থিতির তালিকা
            </h2>
            <p className="text-[11px] text-gray-500 font-medium">
              বিস্তারিত খতিয়ান দেখতে নামের ওপর চাপুন
            </p>
          </div>
          <span className="text-xs bg-emerald-50 text-emerald-800 px-2.5 py-0.5 rounded-full font-black border border-emerald-200">
            {filteredShares.length} জন
          </span>
        </div>

        {/* Worker Search & Filter */}
        <div className="space-y-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              placeholder="কর্মীর নাম খুঁজুন..."
              value={workerSearch}
              onChange={e => setWorkerSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-emerald-500 font-medium"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
            <button
              onClick={() => setWorkerFilter('all')}
              className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap ${
                workerFilter === 'all' ? 'bg-gray-900 text-white shadow-2xs' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              সবাই ({activeWorkers.length})
            </button>
            <button
              onClick={() => setWorkerFilter('worked')}
              className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap ${
                workerFilter === 'worked' ? 'bg-emerald-700 text-white shadow-2xs' : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              উপস্থিত ({workedCount})
            </button>
            <button
              onClick={() => setWorkerFilter('absent')}
              className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap ${
                workerFilter === 'absent' ? 'bg-rose-700 text-white shadow-2xs' : 'bg-rose-50 text-rose-800 hover:bg-rose-100'
              }`}
            >
              অনুপস্থিত ({absentCount})
            </button>
            {fullCount > 0 && (
              <button
                onClick={() => setWorkerFilter('full')}
                className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap ${
                  workerFilter === 'full' ? 'bg-teal-700 text-white shadow-2xs' : 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                }`}
              >
                ফুল কাজ ({fullCount})
              </button>
            )}
            {partialCount > 0 && (
              <button
                onClick={() => setWorkerFilter('partial')}
                className={`px-2.5 py-1 rounded-lg font-bold transition whitespace-nowrap ${
                  workerFilter === 'partial' ? 'bg-blue-700 text-white shadow-2xs' : 'bg-blue-50 text-blue-800 hover:bg-blue-100'
                }`}
              >
                আংশিক ({partialCount})
              </button>
            )}
          </div>
        </div>

        {/* Table Column Headers: (1) Name, (2) Middle: Hand Expense (Pink/Red), (3) Work Share */}
        <div className="bg-gray-100/90 px-3 py-2 rounded-xl grid grid-cols-12 gap-2 text-[11px] font-bold text-gray-600 border border-gray-200">
          <div className="col-span-5 sm:col-span-5 flex items-center gap-1 text-gray-800">
            <span>১. কর্মীর নাম</span>
          </div>
          <div className="col-span-3 sm:col-span-3 text-center">
            <span className="text-rose-800 bg-rose-100/90 px-2 py-0.5 rounded-md font-extrabold border border-rose-200">
              ২. হাত খরচ
            </span>
          </div>
          <div className="col-span-4 sm:col-span-4 text-right pr-1">
            <span className="text-emerald-900 bg-emerald-100/80 px-2 py-0.5 rounded-md font-extrabold border border-emerald-200">
              ৩. কাজের ভাগা
            </span>
          </div>
        </div>

        {/* Worker Cards List */}
        <div className="space-y-1.5">
          {filteredShares.length === 0 ? (
            <div className="text-center py-6 text-gray-400 text-xs">
              কোনো কর্মী তথ্য পাওয়া যায়নি।
            </div>
          ) : (
            filteredShares.map((w, idx) => {
              const isFull = w.isFull;
              const isAbsent = w.isAbsent;
              const advanceOnDate = todayAdvancesMap[w.workerId] || 0;
              const hasAdvanceOnDate = advanceOnDate > 0;

              return (
                <div
                  key={w.workerId}
                  onClick={() => setSelectedWorkerId(w.workerId)}
                  className={`border rounded-2xl p-2.5 grid grid-cols-12 gap-2 items-center cursor-pointer transition active:scale-99 shadow-2xs ${
                    hasAdvanceOnDate
                      ? 'bg-rose-50/30 border-rose-200/90 hover:bg-rose-50/70 hover:border-rose-300'
                      : isAbsent
                      ? 'bg-gray-50/70 border-gray-200/60 hover:bg-rose-50/40 hover:border-rose-200'
                      : isFull
                      ? 'bg-emerald-50/40 border-emerald-200/80 hover:bg-emerald-50/80 hover:border-emerald-300'
                      : 'bg-blue-50/40 border-blue-200/80 hover:bg-blue-50/80 hover:border-blue-300'
                  }`}
                  title="সম্পূর্ণ বিস্তারিত খতিয়ান দেখতে চাপ দিন"
                >
                  {/* ZONE 1: Worker Serial, Name & Attendance (Col 1-5) */}
                  <div className="col-span-5 sm:col-span-5 flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-400 w-3.5 shrink-0 text-center">
                      {idx + 1}
                    </span>
                    <div className="truncate">
                      <span className="text-xs sm:text-sm font-black text-gray-900 block leading-tight truncate">
                        {w.workerName}
                      </span>
                      <span className="text-[10px] block truncate">
                        {isAbsent ? (
                          <span className="text-rose-600 font-bold">অনুপস্থিত (০)</span>
                        ) : isFull ? (
                          <span className="text-emerald-700 font-bold">পুরো কাজ (১.০)</span>
                        ) : (
                          <span className="text-blue-700 font-bold">আংশিক ({w.contribution})</span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* ZONE 2 (MIDDLE): Hand Expense / Advance in Pink / Red styling (Col 6-8) */}
                  <div className="col-span-3 sm:col-span-3 text-center">
                    {hasAdvanceOnDate ? (
                      <span className="inline-block bg-rose-100 text-rose-800 border border-rose-300 text-[11px] font-black px-2 py-0.5 rounded-lg shadow-2xs">
                        - {formatCurrency(advanceOnDate)}
                      </span>
                    ) : (
                      <span className="text-[11px] font-bold text-gray-400">
                        ₹০
                      </span>
                    )}
                  </div>

                  {/* ZONE 3: Work Share Money & Points (Col 9-12) */}
                  <div className="col-span-4 sm:col-span-4 flex items-center justify-end gap-1.5">
                    <div className="text-right">
                      {isAbsent ? (
                        <span className="text-xs font-bold text-gray-400">₹0</span>
                      ) : (
                        <span className="text-xs sm:text-sm font-black text-emerald-800">
                          {formatCurrency(w.earnedAmount)}
                        </span>
                      )}
                    </div>

                    <div className="shrink-0 text-center">
                      {isAbsent ? (
                        <span className="inline-block px-1.5 py-0.2 bg-rose-100 text-rose-700 text-[9px] font-extrabold rounded-md">
                          ০
                        </span>
                      ) : isFull ? (
                        <span className="inline-block px-1.5 py-0.2 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-md">
                          ✓
                        </span>
                      ) : (
                        <span className="inline-block px-1.5 py-0.2 bg-blue-100 text-blue-800 text-[9px] font-black rounded-md">
                          {w.contribution}
                        </span>
                      )}
                    </div>

                    <ChevronRight size={13} className="text-gray-400 shrink-0" />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
