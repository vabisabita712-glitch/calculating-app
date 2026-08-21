import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { KhalsiVehicle, ContributionValue } from '../types';
import {
  formatCurrency,
  formatNumber,
  formatDateDMY,
  getTodayDateString,
  calculateDailyWorkerShares,
} from '../utils/calculations';
import {
  Calendar,
  PackageOpen,
  Truck,
  Users,
  Plus,
  Trash2,
  Check,
  Save,
  CheckCircle2,
  Share2,
  Eye,
  RefreshCw,
  Sparkles,
  ArrowRight,
  UserPlus,
  Search,
  CheckCheck,
  XCircle,
  HelpCircle,
  Edit2,
  X,
} from 'lucide-react';

export const DailyWorkEntry: React.FC = () => {
  const {
    db,
    selectedDate,
    setSelectedDate,
    saveDailyRecord,
    setActiveTab,
    addWorker,
    showToast,
  } = useApp();

  const [date, setDate] = useState<string>(selectedDate || getTodayDateString());
  const [unloadingPackets, setUnloadingPackets] = useState<string>('800');
  const [unloadingRate, setUnloadingRate] = useState<string>('10');
  const [khalsiVehicles, setKhalsiVehicles] = useState<KhalsiVehicle[]>([
    { id: 'v1', vehicleNumber: 'গাড়ি ১', packetCount: 500, paidAmount: 1000 },
    { id: 'v2', vehicleNumber: 'গাড়ি ২', packetCount: 600, paidAmount: 1200 },
  ]);
  const [contributions, setContributions] = useState<Record<string, ContributionValue>>({});
  const [notes, setNotes] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Search & Inline Worker creation states
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddWorkerRow, setShowAddWorkerRow] = useState(false);
  const [newWorkerName, setNewWorkerName] = useState('');
  const [newWorkerPhone, setNewWorkerPhone] = useState('');
  const [isAddingWorker, setIsAddingWorker] = useState(false);

  // Load existing record for selected date or initialize
  useEffect(() => {
    if (!db) return;
    const defaultRate = db.settings?.unloadingRate || 10;
    const existing = db.dailyRecords?.[date];

    if (existing) {
      setUnloadingPackets(String(existing.unloadingPackets || '0'));
      setUnloadingRate(String(existing.unloadingRate || defaultRate));
      setKhalsiVehicles(existing.khalsiVehicles && existing.khalsiVehicles.length > 0 ? existing.khalsiVehicles : []);
      setContributions(existing.workerContributions || {});
      setNotes(existing.notes || '');
    } else {
      // Default new entry
      setUnloadingPackets('0');
      setUnloadingRate(String(defaultRate));
      setKhalsiVehicles([]);
      setNotes('');
      // Set all active workers to null (pending/unfilled)
      const initialContribs: Record<string, ContributionValue> = {};
      db.workers.forEach(w => {
        initialContribs[w.id] = null;
      });
      setContributions(initialContribs);
    }
    setSaveSuccess(false);
  }, [date, db]);

  const workers = db?.workers || [];
  const activeWorkers = workers.filter(w => w.active);

  // Live Unloading Calculation
  const numPackets = Number(unloadingPackets) || 0;
  const numRate = Number(unloadingRate) || 0;
  const unloadingTotal = numPackets * numRate;

  // Live Khalsi Calculation
  const khalsiTotal = khalsiVehicles.reduce((sum, v) => sum + (Number(v.paidAmount) || 0), 0);
  const totalKhalsiPackets = khalsiVehicles.reduce((sum, v) => sum + (Number(v.packetCount) || 0), 0);

  // Live Daily Total Work Money
  const dailyTotal = unloadingTotal + khalsiTotal;

  // Mock record for live calculations
  const liveRecord = {
    id: `temp_${date}`,
    date,
    unloadingPackets: numPackets,
    unloadingRate: numRate,
    unloadingTotal,
    khalsiVehicles,
    khalsiTotal,
    dailyTotal,
    workerContributions: contributions,
    status: 'completed' as const,
    createdAt: '',
    updatedAt: '',
  };

  const { totalUnits, perUnitRate, workedCount, absentCount, pendingCount, workerShares } =
    calculateDailyWorkerShares(liveRecord, workers, db?.settings?.distributionMode);

  // Add new vehicle row
  const handleAddVehicle = () => {
    const nextIdx = khalsiVehicles.length + 1;
    setKhalsiVehicles([
      ...khalsiVehicles,
      {
        id: `v_${Date.now()}_${nextIdx}`,
        vehicleNumber: `গাড়ি ${nextIdx}`,
        packetCount: 500,
        paidAmount: 1000,
      },
    ]);
  };

  const handleUpdateVehicle = (index: number, field: keyof KhalsiVehicle, value: any) => {
    const updated = [...khalsiVehicles];
    updated[index] = { ...updated[index], [field]: value };
    setKhalsiVehicles(updated);
  };

  const handleRemoveVehicle = (index: number) => {
    const updated = khalsiVehicles.filter((_, i) => i !== index);
    setKhalsiVehicles(updated);
  };

  // Bulk Attendance Actions
  const handleSetAll = (val: ContributionValue) => {
    const updated: Record<string, ContributionValue> = {};
    activeWorkers.forEach(w => {
      updated[w.id] = val;
    });
    setContributions(updated);
  };

  // Set all unassigned (null/undefined) workers to 0 (Absent)
  const handleSetRemainingToAbsent = () => {
    const updated = { ...contributions };
    let count = 0;
    activeWorkers.forEach(w => {
      if (updated[w.id] === null || updated[w.id] === undefined) {
        updated[w.id] = 0;
        count++;
      }
    });
    setContributions(updated);
    showToast(`✓ বাকি ${count} জন কর্মীকে অনুপস্থিত (০) করা হয়েছে`);
  };

  // Fast 1-tap Worker Attendance toggle / set
  const handleWorkerContribution = (workerId: string, val: ContributionValue) => {
    setContributions(prev => ({
      ...prev,
      [workerId]: prev[workerId] === val && val !== 1.0 ? null : val,
    }));
  };

  // Inline Worker Addition
  const handleCreateInlineWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkerName.trim()) {
      showToast('নতুন কর্মীর নাম লিখুন');
      return;
    }
    setIsAddingWorker(true);
    const success = await addWorker(newWorkerName.trim(), newWorkerPhone.trim());
    setIsAddingWorker(false);
    if (success) {
      setNewWorkerName('');
      setNewWorkerPhone('');
      setShowAddWorkerRow(false);
    }
  };

  // Save handler with AUTOMATIC Absent (0) for any unmarked worker!
  const handleSave = async () => {
    if (numPackets < 0 || numRate < 0) {
      showToast('টাকার ও প্যাকেটের পরিমাণ সঠিক দিন।');
      return;
    }

    // Automatically fill all remaining null/unselected workers as 0 (Absent)
    const finalContributions: Record<string, ContributionValue> = {};
    activeWorkers.forEach(w => {
      const val = contributions[w.id];
      if (val === null || val === undefined) {
        finalContributions[w.id] = 0; // Auto-absent for speed!
      } else {
        finalContributions[w.id] = val;
      }
    });

    setIsSaving(true);
    const success = await saveDailyRecord(date, {
      date,
      unloadingPackets: numPackets,
      unloadingRate: numRate,
      unloadingTotal,
      khalsiVehicles,
      khalsiTotal,
      dailyTotal,
      workerContributions: finalContributions,
      notes,
    });

    setIsSaving(false);
    if (success) {
      setContributions(finalContributions);
      setSaveSuccess(true);
      setSelectedDate(date);
    }
  };

  const filteredActiveWorkers = activeWorkers.filter(w =>
    w.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4 pb-24 pt-2 px-3 max-w-xl mx-auto">
      {/* Page Title */}
      <div className="bg-white rounded-2xl p-3.5 border border-gray-200/90 shadow-xs flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-1.5">
            <Calendar size={18} className="text-emerald-700" />
            দৈনিক কাজ ও দ্রুত হাজিরা এন্ট্রি
          </h2>
          <p className="text-[11px] text-gray-500">
            তারিখ বেছে নিন ও আনলোডিং, খালাসি ও হাজিরা দিন
          </p>
        </div>

        {/* Date Selector */}
        <div className="relative">
          <input
            type="date"
            value={date}
            onChange={e => e.target.value && setDate(e.target.value)}
            className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
          />
          <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-300 text-emerald-800 px-3 py-1.5 rounded-xl text-xs font-bold shadow-2xs">
            <span>{formatDateDMY(date)}</span>
            <Calendar size={14} />
          </div>
        </div>
      </div>

      {/* Save Success Banner */}
      {saveSuccess && (
        <div className="bg-emerald-700 text-white rounded-2xl p-4 shadow-md flex flex-col gap-3 animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={24} className="text-emerald-200 shrink-0" />
            <div>
              <h3 className="text-sm font-bold">✓ হিসাব সফলভাবে সংরক্ষণ হয়েছে!</h3>
              <p className="text-xs text-emerald-100 mt-0.5">
                {formatDateDMY(date)} এর নতুন তথ্য এখন সব কর্মীদের কাছে দৃশ্যমান। (বাকি সবাইকে স্বয়ংক্রিয়ভাবে ০ করা হয়েছে)
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('today')}
              className="flex-1 py-2 bg-white text-emerald-800 font-bold rounded-xl text-xs flex items-center justify-center gap-1 shadow-xs"
            >
              <Eye size={14} />
              <span>আজকের হিসাব দেখুন</span>
            </button>
            <button
              onClick={() => {
                setSaveSuccess(false);
              }}
              className="px-3 py-2 bg-emerald-800 text-white font-semibold rounded-xl text-xs"
            >
              পুনরায় সম্পাদনা
            </button>
          </div>
        </div>
      )}

      {/* STEP 1: Unloading Input Card */}
      <div className="bg-white rounded-2xl p-4 border border-gray-200/90 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center">
              ১
            </span>
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1">
              <PackageOpen size={16} className="text-emerald-700" />
              আনলোডিং হিসাব
            </h3>
          </div>
          <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
            মোট: {formatCurrency(unloadingTotal)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] font-bold text-gray-600 block mb-1">
              প্যাকেট সংখ্যা (Packets)
            </label>
            <input
              type="number"
              min="0"
              placeholder="e.g. 800"
              value={unloadingPackets}
              onChange={e => setUnloadingPackets(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-sm font-bold text-gray-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-gray-600 block mb-1">
              রেট (প্রতি প্যাকেট ₹)
            </label>
            <input
              type="number"
              min="0"
              placeholder="10"
              value={unloadingRate}
              onChange={e => setUnloadingRate(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-sm font-bold text-gray-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div className="text-[11px] text-gray-500 bg-gray-50 p-2 rounded-xl flex items-center justify-between">
          <span>স্বয়ংক্রিয় হিসাব: {formatNumber(numPackets)} প্যাকেট × ₹{numRate}</span>
          <span className="font-bold text-gray-800">= {formatCurrency(unloadingTotal)}</span>
        </div>
      </div>

      {/* STEP 2: Khalsi Vehicles Input Card */}
      <div className="bg-white rounded-2xl p-4 border border-gray-200/90 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 font-bold text-xs flex items-center justify-center">
              ২
            </span>
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1">
              <Truck size={16} className="text-blue-700" />
              খালাসি হিসাব (গাড়ি ভিত্তিক)
            </h3>
          </div>
          <span className="text-xs font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md">
            মোট: {formatCurrency(khalsiTotal)}
          </span>
        </div>

        {/* Dynamic vehicle rows */}
        <div className="space-y-2">
          {khalsiVehicles.map((vehicle, idx) => (
            <div
              key={vehicle.id || idx}
              className="bg-gray-50 border border-gray-200 rounded-xl p-2.5 flex items-center gap-2 text-xs"
            >
              <div className="w-16 shrink-0">
                <input
                  type="text"
                  placeholder="গাড়ির নাম"
                  value={vehicle.vehicleNumber || `গাড়ি ${idx + 1}`}
                  onChange={e => handleUpdateVehicle(idx, 'vehicleNumber', e.target.value)}
                  className="w-full px-2 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-bold text-gray-800"
                />
              </div>

              <div className="flex-1">
                <input
                  type="number"
                  placeholder="প্যাকেট"
                  value={vehicle.packetCount || ''}
                  onChange={e => handleUpdateVehicle(idx, 'packetCount', Number(e.target.value))}
                  className="w-full px-2 py-1.5 bg-white border border-gray-300 rounded-lg text-xs font-medium text-gray-800"
                />
              </div>

              <div className="flex-1">
                <div className="relative">
                  <span className="absolute left-2 top-1.5 text-gray-400 font-bold">₹</span>
                  <input
                    type="number"
                    placeholder="টাকা"
                    value={vehicle.paidAmount || ''}
                    onChange={e => handleUpdateVehicle(idx, 'paidAmount', Number(e.target.value))}
                    className="w-full pl-5 pr-2 py-1.5 bg-white border border-blue-300 rounded-lg text-xs font-bold text-blue-900"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleRemoveVehicle(idx)}
                className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg transition"
                title="গাড়ি মুছুন"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        {/* Add vehicle button */}
        <button
          type="button"
          onClick={handleAddVehicle}
          className="w-full py-2 border-2 border-dashed border-blue-300 hover:border-blue-500 bg-blue-50/50 hover:bg-blue-50 text-blue-700 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition active:scale-98"
        >
          <Plus size={15} />
          <span>+ খালাসি গাড়ি যোগ করুন</span>
        </button>
      </div>

      {/* Live Total Banner */}
      <div className="bg-emerald-900 text-white rounded-2xl p-3.5 shadow-sm flex items-center justify-between">
        <div>
          <span className="text-[11px] text-emerald-200 block">আজকের মোট কাজের টাকা</span>
          <span className="text-2xl font-black text-white">
            {formatCurrency(dailyTotal)}
          </span>
        </div>
        <div className="text-right text-xs">
          <span className="text-emerald-300 block">আনলোডিং: {formatCurrency(unloadingTotal)}</span>
          <span className="text-blue-200 block">খালাসি: {formatCurrency(khalsiTotal)}</span>
        </div>
      </div>

      {/* STEP 3: Worker Attendance & Fast 2-Column Entry */}
      <div className="bg-white rounded-2xl p-4 border border-gray-200/90 shadow-xs space-y-3.5">
        {/* Step Header */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center">
              ৩
            </span>
            <div>
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1">
                <Users size={16} className="text-emerald-700" />
                ঝপাঝপ কর্মী হাজিরা খাতা
              </h3>
              <span className="text-[11px] text-emerald-800 font-medium">
                মোট সক্রিয় কর্মী: {activeWorkers.length} জন | উপস্থিত: {workedCount} জন
              </span>
            </div>
          </div>

          {/* Inline Add Worker Toggle Button */}
          <button
            type="button"
            onClick={() => setShowAddWorkerRow(!showAddWorkerRow)}
            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold rounded-xl text-xs flex items-center gap-1 border border-emerald-200 transition active:scale-95 shadow-2xs"
          >
            <UserPlus size={14} />
            <span>+ নতুন কর্মী</span>
          </button>
        </div>

        {/* Inline Add Worker Form (Collapsible) */}
        {showAddWorkerRow && (
          <form
            onSubmit={handleCreateInlineWorker}
            className="bg-emerald-50/80 border-2 border-emerald-300 rounded-2xl p-3 space-y-2 animate-in fade-in zoom-in-95"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-900 flex items-center gap-1">
                <UserPlus size={14} />
                নতুন কর্মীর নাম যুক্ত করুন
              </span>
              <button
                type="button"
                onClick={() => setShowAddWorkerRow(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                <X size={15} />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="কর্মীর নাম লিখুন (e.g. অমল দাস)"
                value={newWorkerName}
                onChange={e => setNewWorkerName(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-xl text-xs font-bold text-gray-900"
                autoFocus
              />
              <input
                type="text"
                placeholder="মোবাইল নম্বর (ঐচ্ছিক)"
                value={newWorkerPhone}
                onChange={e => setNewWorkerPhone(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-xl text-xs text-gray-900"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setShowAddWorkerRow(false)}
                className="px-3 py-1.5 bg-gray-200 text-gray-700 font-bold rounded-xl text-xs"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isAddingWorker || !newWorkerName.trim()}
                className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-gray-300 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-xs"
              >
                <Check size={14} />
                <span>{isAddingWorker ? 'যোগ হচ্ছে...' : 'যুক্ত করুন'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Lightning Fast Bulk Actions Bar */}
        <div className="bg-emerald-950 text-white p-3 rounded-2xl space-y-2 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
              <Sparkles size={13} />
              ঝপাঝপ দ্রুত অ্যাকশন বোতাম:
            </span>
            <span className="text-[10px] text-emerald-300">
              (এক ক্লিকে সব এন্ট্রি)
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
            {/* Set All 1.0 */}
            <button
              type="button"
              onClick={() => handleSetAll(1.0)}
              className="py-2 px-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-[11px] flex items-center justify-center gap-1 shadow-xs active:scale-95 transition"
              title="সবাইকে পুরো কাজ ১.০ করুন"
            >
              <CheckCheck size={14} />
              <span>সবাইকে ১ (✓)</span>
            </button>

            {/* Set Unassigned to 0 */}
            <button
              type="button"
              onClick={handleSetRemainingToAbsent}
              className="py-2 px-2 bg-rose-800/90 hover:bg-rose-700 text-rose-100 font-bold rounded-xl text-[11px] flex items-center justify-center gap-1 shadow-xs active:scale-95 transition"
              title="যেসব কর্মী বাকি আছে সবাইকে ০ করুন"
            >
              <XCircle size={14} />
              <span>বাকি সবাইকে ০</span>
            </button>

            {/* Reset All to Pending */}
            <button
              type="button"
              onClick={() => handleSetAll(null)}
              className="col-span-2 sm:col-span-1 py-2 px-2 bg-gray-800 hover:bg-gray-700 text-gray-300 font-medium rounded-xl text-[11px] flex items-center justify-center gap-1 active:scale-95 transition"
            >
              <RefreshCw size={12} />
              <span>খাতা রিসেট</span>
            </button>
          </div>

          {/* Speed Helper Notice */}
          <p className="text-[10px] text-emerald-200/90 leading-tight pt-1 border-t border-emerald-800/80">
            💡 <strong>নিয়ম:</strong> ফুল কাজের জন্য <strong>১</strong> বাটনে চাপুন, অথবা আংশিক কাজের জন্য সরাসরি ঘরে পয়েন্ট লিখুন (যেমন: ০.৫, ০.৭, ০.৮)। বাকি সবাইকে সেভ করার সাথে সাথে স্বয়ংক্রিয়ভাবে <strong>০</strong> ধরা হবে।
          </p>
        </div>

        {/* Worker Search filter if roster has many workers */}
        {activeWorkers.length > 8 && (
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-gray-400" />
            <input
              type="text"
              placeholder="কর্মীর নাম দিয়ে খুঁজুন..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 focus:bg-white"
            />
          </div>
        )}

        {/* 2-Column Lightning Table: Column 1 = Name, Column 2 = Full (1) Button + Custom Direct Text Input */}
        <div className="border border-gray-200 rounded-2xl overflow-hidden shadow-2xs divide-y divide-gray-200">
          {/* Table Header */}
          <div className="bg-gray-100 px-3 py-2.5 grid grid-cols-12 gap-2 text-xs font-bold text-gray-700">
            <div className="col-span-5 sm:col-span-5 flex items-center">
              <span>কর্মীর নাম</span>
            </div>
            <div className="col-span-7 sm:col-span-7 grid grid-cols-2 gap-2 text-center">
              <span className="bg-emerald-50 text-emerald-800 py-0.5 rounded-md font-bold">ফুল কাজ (১)</span>
              <span className="bg-amber-50 text-amber-900 py-0.5 rounded-md font-bold">আংশিক কাজ (পয়েন্ট)</span>
            </div>
          </div>

          {/* Table Rows */}
          {filteredActiveWorkers.map((worker, idx) => {
            const currentVal = contributions[worker.id];
            const isFull = currentVal === 1.0;
            const isAbsent = currentVal === 0;
            const isPending = currentVal === null || currentVal === undefined;
            const isPartial = !isFull && !isAbsent && !isPending;

            // Live estimated share
            const share = workerShares.find(s => s.workerId === worker.id);

            // Value to show in custom partial input
            const partialInputValue = isPartial ? String(currentVal) : '';

            return (
              <div
                key={worker.id}
                className={`px-3 py-2.5 grid grid-cols-12 gap-2 items-center transition ${
                  isFull
                    ? 'bg-emerald-50/50 hover:bg-emerald-50/80'
                    : isPartial
                    ? 'bg-amber-50/50 hover:bg-amber-50/80'
                    : isAbsent
                    ? 'bg-rose-50/30 hover:bg-rose-50/50 opacity-80'
                    : 'bg-white hover:bg-gray-50'
                }`}
              >
                {/* COLUMN 1: Worker Name, Serial & Calculated Earning */}
                <div className="col-span-5 sm:col-span-5 pr-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-gray-400 w-4 shrink-0">
                      {idx + 1}.
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-gray-900 truncate">
                      {worker.name}
                    </span>
                  </div>
                  {/* Share badge under name */}
                  <div className="pl-5 text-[10px] mt-0.5">
                    {isPending ? (
                      <span className="text-gray-400 font-medium">অপেক্ষায় (০ হবে)</span>
                    ) : isAbsent ? (
                      <span className="text-rose-600 font-bold bg-rose-100/70 px-1.5 py-0.2 rounded">
                        অনুপস্থিত (₹0)
                      </span>
                    ) : (
                      <span className="font-extrabold text-emerald-800 bg-emerald-100 px-1.5 py-0.2 rounded">
                        {currentVal} pt • {formatCurrency(share?.earnedAmount || 0)}
                      </span>
                    )}
                  </div>
                </div>

                {/* COLUMN 2: Full (1) Button + Straight-aligned Custom Partial Input Box */}
                <div className="col-span-7 sm:col-span-7 grid grid-cols-2 gap-2 items-center">
                  {/* Option 1: Full Work Toggle Button (1 or Tick) */}
                  <button
                    type="button"
                    onClick={() => {
                      // Toggle between 1.0 and 0 (or null)
                      setContributions(prev => ({
                        ...prev,
                        [worker.id]: prev[worker.id] === 1.0 ? 0 : 1.0,
                      }));
                    }}
                    className={`w-full py-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1 shadow-2xs active:scale-95 ${
                      isFull
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-500 shadow-xs'
                        : 'bg-gray-100 hover:bg-emerald-50 text-gray-700 hover:text-emerald-800 border border-gray-300'
                    }`}
                    title="ফুল কাজের জন্য ১ বা টিক দিন"
                  >
                    <Check size={14} className={isFull ? 'stroke-3 text-white' : 'text-gray-400'} />
                    <span>১</span>
                  </button>

                  {/* Option 2: Direct Custom Fractional / Partial Work Input Field */}
                  <div className="relative">
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      max="5"
                      placeholder="e.g. 0.5"
                      value={partialInputValue}
                      onChange={e => {
                        const valStr = e.target.value;
                        if (valStr === '') {
                          setContributions(prev => ({
                            ...prev,
                            [worker.id]: null,
                          }));
                        } else {
                          const num = parseFloat(valStr);
                          setContributions(prev => ({
                            ...prev,
                            [worker.id]: isNaN(num) ? null : num,
                          }));
                        }
                      }}
                      className={`w-full py-1.5 px-2 text-center rounded-xl text-xs font-black border transition focus:outline-hidden focus:ring-2 ${
                        isPartial
                          ? 'bg-amber-100 border-amber-400 text-amber-950 ring-2 ring-amber-400 font-bold'
                          : 'bg-gray-50 border-gray-300 text-gray-800 focus:bg-white focus:ring-amber-500'
                      }`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary Box Before Saving */}
      <div className="bg-gray-900 text-white rounded-2xl p-4 shadow-md space-y-2">
        <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
          আজকের চূড়ান্ত হিসাব সারসংক্ষেপ
        </h4>

        <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-gray-800">
          <div>
            <span className="text-gray-400 block text-[11px]">আনলোডিং</span>
            <span className="font-bold text-white">
              {formatNumber(numPackets)} প্যাকেট = {formatCurrency(unloadingTotal)}
            </span>
          </div>

          <div>
            <span className="text-gray-400 block text-[11px]">খালাসি</span>
            <span className="font-bold text-white">
              {khalsiVehicles.length} গাড়ি = {formatCurrency(khalsiTotal)}
            </span>
          </div>

          <div>
            <span className="text-gray-400 block text-[11px]">মোট কাজের টাকা</span>
            <span className="font-extrabold text-emerald-400 text-sm">
              {formatCurrency(dailyTotal)}
            </span>
          </div>

          <div>
            <span className="text-gray-400 block text-[11px]">কাজ করেছে</span>
            <span className="font-extrabold text-amber-300 text-sm">
              {workedCount} জন ({totalUnits.toFixed(1)} pt)
            </span>
          </div>
        </div>

        {totalUnits > 0 && (
          <div className="bg-gray-800/80 p-2 rounded-xl text-xs flex items-center justify-between text-gray-300">
            <span>১ জনের পুরো ভাগা (১.০):</span>
            <span className="font-bold text-amber-300 text-sm">{formatCurrency(perUnitRate)}</span>
          </div>
        )}
      </div>

      {/* Big Final Save Button */}
      <button
        onClick={handleSave}
        disabled={isSaving}
        className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 text-white font-extrabold rounded-2xl text-base flex items-center justify-center gap-2 shadow-md transition active:scale-98"
      >
        {isSaving ? (
          <>
            <RefreshCw size={18} className="animate-spin" />
            <span>সংরক্ষণ হচ্ছে...</span>
          </>
        ) : (
          <>
            <Save size={18} />
            <span>হিসাব সংরক্ষণ করুন</span>
          </>
        )}
      </button>
    </div>
  );
};

