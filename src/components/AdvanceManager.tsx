import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { formatCurrency, formatDateDMY, getTodayDateString } from '../utils/calculations';
import {
  Wallet,
  Save,
  CheckCircle2,
  Calendar,
  Search,
  RotateCcw,
  Sparkles,
  Trash2,
  AlertCircle,
  History,
  TrendingDown,
} from 'lucide-react';

interface AdvanceManagerProps {
  initialWorkerId?: string | null;
  onClose?: () => void;
}

export const AdvanceManager: React.FC<AdvanceManagerProps> = ({ onClose }) => {
  const {
    db,
    saveBatchAdvances,
    deleteAdvancePayment,
    isAdmin,
    showToast,
  } = useApp();

  const [date, setDate] = useState<string>(getTodayDateString());
  const [searchTerm, setSearchTerm] = useState('');
  const [advanceAmounts, setAdvanceAmounts] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [activeView, setActiveView] = useState<'entry' | 'history'>('entry');

  const workers = db?.workers || [];
  const activeWorkers = workers.filter(w => w.active);
  const advances = db?.advancePayments || [];

  // Load existing advances for the selected date
  useEffect(() => {
    if (!db) return;
    const initialMap: Record<string, string> = {};
    const existingForDate = (db.advancePayments || []).filter(a => a.date === date);

    existingForDate.forEach(adv => {
      if (adv.amount > 0) {
        initialMap[adv.workerId] = String(adv.amount);
      }
    });

    setAdvanceAmounts(initialMap);
  }, [date, db]);

  if (!db) return null;

  // Handle amount change for a worker
  const handleAmountChange = (workerId: string, value: string) => {
    setAdvanceAmounts(prev => ({
      ...prev,
      [workerId]: value,
    }));
  };

  // Clear a worker's amount
  const handleClearWorker = (workerId: string) => {
    setAdvanceAmounts(prev => {
      const updated = { ...prev };
      delete updated[workerId];
      return updated;
    });
  };

  // Calculate live total for the date
  const totalEnteredAmount: number = Object.values(advanceAmounts).reduce<number>(
    (sum: number, val: unknown) => sum + (Number(val) || 0),
    0
  );

  const workersWithAdvanceCount = Object.values(advanceAmounts).filter(
    (val: unknown) => (Number(val) || 0) > 0
  ).length;

  // Batch Save all advance entries for the selected date
  const handleBatchSave = async () => {
    const entries: { workerId: string; amount: number }[] = [];

    activeWorkers.forEach(w => {
      const amtStr = advanceAmounts[w.id];
      const numAmt = Number(amtStr) || 0;
      if (numAmt > 0) {
        entries.push({
          workerId: w.id,
          amount: numAmt,
        });
      }
    });

    setIsSaving(true);
    const success = await saveBatchAdvances(date, entries);
    setIsSaving(false);
  };

  // Filtered workers by search
  const filteredWorkers = activeWorkers.filter(w =>
    w.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // History list for all dates
  const historyAdvances = [...advances].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const totalAllTimeAdvances = advances.reduce((sum: number, a) => sum + (Number(a.amount) || 0), 0);

  return (
    <div className="space-y-4 pb-24 pt-2 px-3 max-w-2xl mx-auto">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-4 border border-gray-200/90 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-800 flex items-center justify-center font-bold">
              <Wallet size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">
                হাত খরচ / অগ্রিম খাতা
              </h2>
              <p className="text-[11px] text-gray-500">
                হাজিরার মতো সরাসরি প্রতিটি কর্মীর পাশে হাত খরচের টাকার অঙ্ক লিখুন
              </p>
            </div>
          </div>
        </div>

        {/* View Switcher: Entry Ledger vs History */}
        <div className="flex items-center bg-gray-100 p-1 rounded-xl self-start sm:self-auto text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveView('entry')}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeView === 'entry'
                ? 'bg-white text-rose-900 shadow-2xs font-extrabold'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            এন্ট্রি খাতা
          </button>
          <button
            type="button"
            onClick={() => setActiveView('history')}
            className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1 ${
              activeView === 'history'
                ? 'bg-white text-rose-900 shadow-2xs font-extrabold'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <History size={13} />
            <span>ইতিহাস</span>
          </button>
        </div>
      </div>

      {activeView === 'entry' ? (
        <>
          {/* Date Selector & Total Summary Bar */}
          <div className="bg-white rounded-2xl p-3.5 border border-rose-200 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar size={16} className="text-rose-700" />
                <span className="text-xs font-bold text-gray-700">তারিখ নির্বাচন:</span>
                <input
                  type="date"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  className="px-3 py-1.5 bg-rose-50/50 border border-rose-200 rounded-xl text-xs font-bold text-gray-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-gray-500">
                  {workersWithAdvanceCount} জন কর্মী টাকা পাচ্ছে
                </span>
                <span className="text-xs font-black text-rose-800 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-xl">
                  মোট: {formatCurrency(totalEnteredAmount)}
                </span>
              </div>
            </div>

            {/* Quick Helper Banner */}
            <div className="bg-rose-950 text-rose-100 p-2.5 rounded-xl text-[11px] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles size={14} className="text-amber-400 shrink-0" />
                <span>
                  <strong>নিয়ম:</strong> যার যার হাত খরচ লাগবে তার নামের পাশে ৩ বা ৪ অঙ্কের টাকা লিখুন (যেমন: ২০০, ৫০০, ১০০০)। যাদের ঘর খালি রাখবেন তাদের স্বয়ংক্রিয়ভাবে <strong>০</strong> ধরা হবে।
                </span>
              </div>
            </div>
          </div>

          {/* Search Worker if large roster */}
          {activeWorkers.length > 6 && (
            <div className="relative">
              <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
              <input
                type="text"
                placeholder="কর্মীর নাম দিয়ে খুঁজুন..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-800 focus:bg-white"
              />
            </div>
          )}

          {/* 2-COLUMN LEDGER TABLE: Left = Worker Name, Right = Amount Input (₹) */}
          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-2xs divide-y divide-gray-200">
            {/* Table Header */}
            <div className="bg-gray-100 px-3 py-2.5 grid grid-cols-12 gap-2 text-xs font-bold text-gray-700">
              <div className="col-span-6 sm:col-span-6 flex items-center">
                <span>কর্মীর নাম</span>
              </div>
              <div className="col-span-6 sm:col-span-6 text-right pr-2">
                <span>হাত খরচের পরিমাণ (টাকা ₹)</span>
              </div>
            </div>

            {/* Table Rows */}
            {filteredWorkers.map((worker, idx) => {
              const currentVal = advanceAmounts[worker.id] || '';
              const numVal = Number(currentVal) || 0;
              const hasAdvance = numVal > 0;

              return (
                <div
                  key={worker.id}
                  className={`px-3 py-2.5 grid grid-cols-12 gap-2 items-center transition ${
                    hasAdvance ? 'bg-rose-50/50 hover:bg-rose-50/80' : 'bg-white hover:bg-gray-50'
                  }`}
                >
                  {/* COLUMN 1: Worker Serial & Name */}
                  <div className="col-span-6 sm:col-span-6 pr-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-gray-400 w-4 shrink-0">
                        {idx + 1}.
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                        {worker.name}
                      </span>
                    </div>
                    {/* Status hint badge */}
                    <div className="pl-5 text-[10px] mt-0.5">
                      {hasAdvance ? (
                        <span className="font-extrabold text-rose-800 bg-rose-100 px-1.5 py-0.2 rounded">
                          নেওয়া হাত খরচ: {formatCurrency(numVal)}
                        </span>
                      ) : (
                        <span className="text-gray-400 font-medium">হাত খরচ নেই (০)</span>
                      )}
                    </div>
                  </div>

                  {/* COLUMN 2: Direct Amount Input Field with Currency Prefix */}
                  <div className="col-span-6 sm:col-span-6 flex items-center justify-end gap-1.5">
                    {/* Numeric Input - Clean manual box */}
                    <div className="relative w-32 sm:w-40">
                      <span className="absolute left-2.5 top-2 text-xs font-bold text-gray-400">
                        ₹
                      </span>
                      <input
                        type="number"
                        min="0"
                        placeholder="০"
                        value={currentVal}
                        onChange={e => handleAmountChange(worker.id, e.target.value)}
                        className={`w-full pl-6 pr-3 py-2 rounded-xl text-sm font-black text-right transition border focus:outline-hidden focus:ring-2 ${
                          hasAdvance
                            ? 'bg-rose-50 border-rose-400 text-rose-950 ring-2 ring-rose-400'
                            : 'bg-white border-gray-300 text-gray-800 focus:border-rose-400 focus:ring-rose-400'
                        }`}
                      />
                    </div>

                    {/* Reset / Clear Button */}
                    {hasAdvance && (
                      <button
                        type="button"
                        onClick={() => handleClearWorker(worker.id)}
                        className="p-2 text-gray-400 hover:text-rose-600 rounded-xl hover:bg-rose-100 transition"
                        title="০ করুন"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sticky Save Button Bar */}
          <div className="bg-gray-900 text-white rounded-2xl p-4 shadow-md space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] text-gray-400 block">
                  {formatDateDMY(date)} তারিখের মোট হাত খরচ
                </span>
                <span className="text-xl font-black text-rose-400">
                  {formatCurrency(totalEnteredAmount)}
                </span>
              </div>
              <div className="text-right text-xs">
                <span className="text-gray-300 block font-medium">
                  {workersWithAdvanceCount} জনের টাকা দেওয়া হচ্ছে
                </span>
                <span className="text-[10px] text-gray-400">
                  বাকি {activeWorkers.length - workersWithAdvanceCount} জনের ₹০
                </span>
              </div>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={handleBatchSave}
                disabled={isSaving}
                className="w-full py-3 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-black rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg transition"
              >
                <Save size={17} />
                <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : 'এক ক্লিকে সব হাত খরচ সংরক্ষণ করুন'}</span>
              </button>
            )}
          </div>
        </>
      ) : (
        /* History View */
        <div className="bg-white rounded-2xl p-4 border border-gray-200/90 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2">
            <h3 className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
              <History size={15} className="text-rose-700" />
              পূর্বের হাত খরচের সকল এন্ট্রি
            </h3>
            <span className="text-xs font-black text-rose-800 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-200">
              সর্বমোট: {formatCurrency(totalAllTimeAdvances)}
            </span>
          </div>

          {historyAdvances.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-xs">
              কোনো হাত খরচের রেকর্ড পাওয়া যায়নি।
            </div>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {historyAdvances.map(adv => {
                const worker = workers.find(w => w.id === adv.workerId);
                return (
                  <div
                    key={adv.id}
                    className="bg-gray-50 border border-gray-200/80 rounded-xl p-2.5 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-800 font-bold flex items-center justify-center text-xs">
                        ₹
                      </div>
                      <div>
                        <span className="font-bold text-gray-900 block leading-tight">
                          {worker?.name || 'কর্মী'}
                        </span>
                        <span className="text-[10px] text-gray-500">
                          {formatDateDMY(adv.date)} • {adv.reason || 'হাত খরচ'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-rose-800 text-sm">
                        {formatCurrency(adv.amount)}
                      </span>

                      {isAdmin && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm('আপনি কি নিশ্চিত এই হাত খরচের রেকর্ডটি মুছে ফেলতে চান?')) {
                              await deleteAdvancePayment(adv.id);
                            }
                          }}
                          className="p-1 text-gray-400 hover:text-rose-600 rounded transition"
                          title="মুছুন"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
