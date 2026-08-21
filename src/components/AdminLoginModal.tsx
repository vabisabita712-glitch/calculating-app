import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Lock, X, KeyRound, ShieldCheck } from 'lucide-react';

export const AdminLoginModal: React.FC = () => {
  const { showAdminLogin, setShowAdminLogin, loginAdmin } = useApp();
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);

  if (!showAdminLogin) return null;

  const handleKeyPress = (num: string) => {
    if (pin.length < 6) {
      setPin(prev => prev + num);
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPin('');
  };

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!pin) return;
    setLoading(true);
    const success = await loginAdmin(pin);
    setLoading(false);
    if (success) {
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
      <div className="bg-white w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <Lock size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">অ্যাডমিন প্রবেশাধিকার</h3>
              <p className="text-[11px] text-gray-500">৪ সংখ্যার গোপন পিন (PIN) দিন</p>
            </div>
          </div>

          <button
            onClick={() => setShowAdminLogin(false)}
            className="p-1 text-gray-400 hover:text-gray-600 rounded-full"
          >
            <X size={18} />
          </button>
        </div>

        {/* PIN Display */}
        <div className="text-center py-2">
          <div className="flex justify-center items-center gap-3">
            {[0, 1, 2, 3].map(idx => (
              <div
                key={idx}
                className={`w-10 h-12 rounded-xl border-2 flex items-center justify-center text-lg font-black transition-all ${
                  pin.length > idx
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-2xs'
                    : 'border-gray-300 bg-gray-50 text-gray-300'
                }`}
              >
                {pin.length > idx ? '●' : ''}
              </div>
            ))}
          </div>
          <p className="text-[11px] text-gray-400 mt-2">
            ডিফল্ট অ্যাডমিন পিন: <strong className="text-gray-700">1234</strong>
          </p>
        </div>

        {/* Mobile Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
            <button
              key={num}
              type="button"
              onClick={() => handleKeyPress(num)}
              className="py-3 bg-gray-100 hover:bg-gray-200 active:bg-emerald-100 text-gray-900 font-extrabold text-lg rounded-2xl transition active:scale-95 shadow-2xs"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="py-3 bg-gray-100 text-gray-600 font-bold text-xs rounded-2xl transition active:scale-95"
          >
            মুছুন
          </button>
          <button
            type="button"
            onClick={() => handleKeyPress('0')}
            className="py-3 bg-gray-100 hover:bg-gray-200 active:bg-emerald-100 text-gray-900 font-extrabold text-lg rounded-2xl transition active:scale-95 shadow-2xs"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="py-3 bg-gray-100 text-gray-700 font-bold text-sm rounded-2xl transition active:scale-95"
          >
            ⌫
          </button>
        </div>

        {/* Submit button */}
        <button
          onClick={() => handleLogin()}
          disabled={pin.length === 0 || loading}
          className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 disabled:bg-gray-300 text-white font-bold rounded-2xl text-sm flex items-center justify-center gap-1.5 shadow-md transition active:scale-98"
        >
          <ShieldCheck size={18} />
          <span>{loading ? 'যাচাই হচ্ছে...' : 'লগইন করুন'}</span>
        </button>
      </div>
    </div>
  );
};
