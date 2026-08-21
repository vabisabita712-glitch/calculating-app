import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Settings, Shield, PackageOpen, Building2, Key, Database, RefreshCw, CheckCircle2, Download, AlertCircle } from 'lucide-react';

interface AdminSettingsProps {
  onOpenWorkerManager: () => void;
}

export const AdminSettings: React.FC<AdminSettingsProps> = ({ onOpenWorkerManager }) => {
  const { db, updateSettings, resetDemoData, showToast } = useApp();

  const [coldStorageName, setColdStorageName] = useState(db?.settings?.coldStorageName || 'মা তারা কোল্ড স্টোরেজ');
  const [unloadingRate, setUnloadingRate] = useState(String(db?.settings?.unloadingRate || 10));
  const [newPin, setNewPin] = useState('');
  const [distributionMode, setDistributionMode] = useState<'proportional_pool' | 'direct_multiplier'>(
    db?.settings?.distributionMode || 'proportional_pool'
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const rate = Number(unloadingRate);
    if (!coldStorageName.trim() || isNaN(rate) || rate <= 0) {
      showToast('সঠিক নাম ও আনলোডিং রেট দিন।');
      return;
    }

    setIsSaving(true);
    const payload: any = {
      coldStorageName: coldStorageName.trim(),
      unloadingRate: rate,
      distributionMode,
    };

    if (newPin.trim()) {
      if (newPin.length < 4) {
        showToast('পিন নম্বর কমপক্ষে ৪ সংখ্যার হতে হবে।');
        setIsSaving(false);
        return;
      }
      payload.adminPin = newPin.trim();
    }

    const success = await updateSettings(payload);
    setIsSaving(false);
    if (success) {
      setNewPin('');
    }
  };

  const handleDownloadBackup = () => {
    if (!db) return;
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(db, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `cold_storage_ledger_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('✓ ব্যাকআপ ফাইল ডাউনলোড সম্পন্ন হয়েছে');
  };

  const handleReset = async () => {
    if (window.confirm('সতর্কতা: আপনি কি নিশ্চিত সমস্ত ডেটা রিসেট করে প্রাথমিক ডেমো ডেটা ফিরিয়ে আনতে চান?')) {
      await resetDemoData();
    }
  };

  return (
    <div className="space-y-4 pb-20 pt-2 px-3 max-w-xl mx-auto">
      {/* Header */}
      <div className="bg-white rounded-2xl p-3.5 border border-gray-200/90 shadow-xs">
        <h2 className="text-base font-bold text-gray-900 flex items-center gap-1.5">
          <Settings size={18} className="text-emerald-700" />
          অ্যাপ ও রেট সেটিংস
        </h2>
        <p className="text-[11px] text-gray-500">
          আনলোডিং রেট, কোল্ড স্টোরেজের নাম ও নিরাপত্তা নিয়ন্ত্রণ
        </p>
      </div>

      {/* Main Settings Form */}
      <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl p-4 border border-gray-200/90 shadow-xs space-y-4">
        {/* Cold Storage Name */}
        <div>
          <label className="text-xs font-bold text-gray-700 flex items-center gap-1 mb-1">
            <Building2 size={14} className="text-emerald-700" />
            কোল্ড স্টোরেজের নাম
          </label>
          <input
            type="text"
            value={coldStorageName}
            onChange={e => setColdStorageName(e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm font-bold text-gray-900 focus:bg-white focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Unloading Rate */}
        <div>
          <label className="text-xs font-bold text-gray-700 flex items-center gap-1 mb-1">
            <PackageOpen size={14} className="text-emerald-700" />
            আনলোডিং রেট (প্রতি প্যাকেট ₹)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-2.5 font-bold text-gray-400">₹</span>
            <input
              type="number"
              min="1"
              step="0.5"
              value={unloadingRate}
              onChange={e => setUnloadingRate(e.target.value)}
              className="w-full pl-7 pr-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs sm:text-sm font-bold text-gray-900 focus:bg-white focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <p className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1 bg-emerald-50 p-2 rounded-lg">
            <CheckCircle2 size={13} className="shrink-0" />
            <span>গুরুত্বপূর্ণ: রেট পরিবর্তন করলে অতীতের সংরক্ষিত কোনো হিসাব পরিবর্তন হবে না।</span>
          </p>
        </div>

        {/* Change Admin PIN */}
        <div>
          <label className="text-xs font-bold text-gray-700 flex items-center gap-1 mb-1">
            <Key size={14} className="text-amber-600" />
            নতুন অ্যাডমিন পিন (PIN)
          </label>
          <input
            type="password"
            maxLength={6}
            placeholder="পিন পরিবর্তন করতে চাইলে লিখুন (e.g. 1234)"
            value={newPin}
            onChange={e => setNewPin(e.target.value)}
            className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-xs font-medium text-gray-900 focus:bg-white"
          />
          <span className="text-[10px] text-gray-400 block mt-0.5">
            পরিবর্তন না করতে চাইলে ফাঁকা রাখুন।
          </span>
        </div>

        {/* Formula Distribution Explanation & Mode */}
        <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 space-y-2">
          <label className="text-xs font-bold text-gray-800 block">
            ভাগা বণ্টনের হিসাব নীতি (Money Distribution)
          </label>
          <div className="space-y-1.5 text-xs">
            <label className="flex items-start gap-2 cursor-pointer bg-white p-2 rounded-lg border border-gray-200">
              <input
                type="radio"
                name="distributionMode"
                value="proportional_pool"
                checked={distributionMode === 'proportional_pool'}
                onChange={() => setDistributionMode('proportional_pool')}
                className="mt-0.5"
              />
              <div>
                <span className="font-bold text-gray-900 block">
                  সমান পুল বিভাজন (Proportional Pool) — প্রস্তাবিত
                </span>
                <span className="text-[11px] text-gray-500">
                  মোট কাজের টাকা ÷ উপস্থিত মোট কর্মী পয়েন্ট = প্রতি ১ জনের ভাগা (যেমন: ₹12,600 ÷ 10 = ₹1,260)
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Save button */}
        <button
          type="submit"
          disabled={isSaving}
          className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 disabled:bg-gray-300 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-sm transition active:scale-98"
        >
          <CheckCircle2 size={16} />
          <span>{isSaving ? 'সংরক্ষণ হচ্ছে...' : 'সেটিংস সংরক্ষণ করুন'}</span>
        </button>
      </form>

      {/* Workers Management Shortcut */}
      <div className="bg-white rounded-2xl p-4 border border-gray-200/90 shadow-xs flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-gray-900">কর্মী তালিকা পরিচালনা</h3>
          <p className="text-[11px] text-gray-500">
            নতুন কর্মী যুক্ত করুন, নাম পরিবর্তন বা নিষ্ক্রিয় করুন
          </p>
        </div>
        <button
          onClick={onOpenWorkerManager}
          className="px-3 py-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-bold rounded-xl text-xs transition"
        >
          পরিচালনা করুন
        </button>
      </div>

      {/* Backup & Demo Reset */}
      <div className="bg-white rounded-2xl p-4 border border-gray-200/90 shadow-xs space-y-3">
        <h3 className="text-xs font-bold text-gray-900 flex items-center gap-1">
          <Database size={15} className="text-gray-700" />
          ডেটাবেস ব্যাকআপ ও ব্যবস্থাপনা
        </h3>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="py-2.5 px-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl text-xs flex items-center justify-center gap-1 transition"
          >
            <Download size={14} />
            <span>ব্যাকআপ ডাউনলোড</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="py-2.5 px-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs flex items-center justify-center gap-1 border border-rose-200 transition"
          >
            <RefreshCw size={14} />
            <span>ডেমো ডেটা রিসেট</span>
          </button>
        </div>
      </div>
    </div>
  );
};
