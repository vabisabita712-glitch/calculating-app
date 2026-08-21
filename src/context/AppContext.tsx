import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AppDatabase, DailyRecord, Worker, WeeklyPeriod, AdvancePayment, AppSettings, AuditLog } from '../types';
import { getTodayDateString } from '../utils/calculations';

interface AppContextType {
  db: AppDatabase | null;
  loading: boolean;
  error: string | null;
  isAdmin: boolean;
  adminToken: string | null;
  selectedDate: string;
  activeTab: 'today' | 'weekly' | 'history' | 'admin';
  selectedWorkerId: string | null;
  showAdminLogin: boolean;
  toastMessage: string | null;
  setSelectedDate: (date: string) => void;
  setActiveTab: (tab: 'today' | 'weekly' | 'history' | 'admin') => void;
  setSelectedWorkerId: (id: string | null) => void;
  setShowAdminLogin: (show: boolean) => void;
  loginAdmin: (pin: string) => Promise<boolean>;
  logoutAdmin: () => void;
  refreshData: () => Promise<void>;
  saveDailyRecord: (date: string, record: Partial<DailyRecord>) => Promise<boolean>;
  saveAdvancePayment: (payment: { workerId: string; date: string; amount: number; reason: string }) => Promise<boolean>;
  saveBatchAdvances: (date: string, entries: { workerId: string; amount: number }[]) => Promise<boolean>;
  updateAdvancePayment: (id: string, payment: { workerId: string; date: string; amount: number; reason: string }) => Promise<boolean>;
  deleteAdvancePayment: (id: string) => Promise<boolean>;
  addWorker: (name: string, phone?: string) => Promise<boolean>;
  updateWorker: (id: string, worker: Partial<Worker>) => Promise<boolean>;
  deleteWorker: (id: string) => Promise<boolean>;
  updateSettings: (settings: Partial<AppSettings>) => Promise<boolean>;
  closeWeek: (weekId: string, summary?: any) => Promise<boolean>;
  updateActiveWeekDates: (startDate: string, endDate: string, title?: string) => Promise<boolean>;
  resetDemoData: () => Promise<boolean>;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [activeTab, setActiveTab] = useState<'today' | 'daily' | 'weekly' | 'admin'>('today');
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  // Check saved admin session
  useEffect(() => {
    const savedToken = localStorage.getItem('cs_admin_token');
    if (savedToken) {
      setIsAdmin(true);
      setAdminToken(savedToken);
    }
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      if (!res.ok) throw new Error('সার্ভার থেকে তথ্য পাওয়া যায়নি');
      const data = await res.json();
      if (data.success && data.data) {
        setDb(data.data);
        setError(null);
      }
    } catch (err: any) {
      console.error('Fetch error:', err);
      setError('ইন্টারনেট সংযোগ চেক করুন। ডেটা লোড করা যাচ্ছে না।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
    // Auto refresh when window gains focus or online
    const onFocus = () => refreshData();
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
    };
  }, [refreshData]);

  const loginAdmin = async (pin: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/admin/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (data.success) {
        setIsAdmin(true);
        setAdminToken(data.token);
        localStorage.setItem('cs_admin_token', data.token);
        setShowAdminLogin(false);
        showToast('✓ অ্যাডমিন হিসেবে লগইন সফল হয়েছে');
        return true;
      } else {
        showToast(data.message || 'ভুল পিন নম্বর!');
        return false;
      }
    } catch (err) {
      showToast('লগইন ব্যর্থ হয়েছে। পুনরায় চেষ্টা করুন।');
      return false;
    }
  };

  const logoutAdmin = () => {
    setIsAdmin(false);
    setAdminToken(null);
    localStorage.removeItem('cs_admin_token');
    showToast('অ্যাডমিন লগআউট সম্পন্ন হয়েছে');
  };

  const saveDailyRecord = async (date: string, record: Partial<DailyRecord>): Promise<boolean> => {
    try {
      const res = await fetch('/api/daily-records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, record }),
      });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        showToast('✓ আজকের হিসাব সংরক্ষিত হয়েছে');
        return true;
      } else {
        showToast(data.message || 'সংরক্ষণ ব্যর্থ হয়েছে');
        return false;
      }
    } catch (err) {
      showToast('সংরক্ষণ ব্যর্থ হয়েছে। ইন্টারনেট চেক করুন।');
      return false;
    }
  };

  const saveAdvancePayment = async (payment: { workerId: string; date: string; amount: number; reason: string }): Promise<boolean> => {
    try {
      const res = await fetch('/api/advances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payment),
      });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        showToast('✓ অগ্রিম টাকা যুক্ত হয়েছে');
        return true;
      } else {
        showToast(data.message || 'অগ্রিম সংরক্ষণ ব্যর্থ হয়েছে');
        return false;
      }
    } catch (err) {
      showToast('অগ্রিম সংরক্ষণ ব্যর্থ হয়েছে');
      return false;
    }
  };

  const saveBatchAdvances = async (date: string, entries: { workerId: string; amount: number }[]): Promise<boolean> => {
    try {
      const res = await fetch('/api/advances/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, entries }),
      });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        showToast(`✓ ${data.count || 0} জন কর্মীর হাত খরচ সংরক্ষণ হয়েছে`);
        return true;
      } else {
        showToast(data.message || 'হাত খরচ সংরক্ষণ ব্যর্থ হয়েছে');
        return false;
      }
    } catch (err) {
      showToast('হাত খরচ সংরক্ষণ ব্যর্থ হয়েছে');
      return false;
    }
  };

  const updateAdvancePayment = async (id: string, payment: { workerId: string; date: string; amount: number; reason: string }): Promise<boolean> => {
    try {
      const res = await fetch(`/api/advances/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payment),
      });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        showToast('✓ অগ্রিম টাকা আপডেট হয়েছে');
        return true;
      } else {
        showToast(data.message || 'আপডেট ব্যর্থ হয়েছে');
        return false;
      }
    } catch (err) {
      showToast('আপডেট ব্যর্থ হয়েছে');
      return false;
    }
  };

  const deleteAdvancePayment = async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/advances/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        showToast('✓ অগ্রিম রেকর্ড মুছে ফেলা হয়েছে');
        return true;
      }
      return false;
    } catch (err) {
      showToast('মুছে ফেলা ব্যর্থ হয়েছে');
      return false;
    }
  };

  const addWorker = async (name: string, phone?: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/workers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone }),
      });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        showToast(`✓ কর্মী ${name} যোগ করা হয়েছে`);
        return true;
      }
      showToast(data.message || 'কর্মী যোগ করা যায়নি');
      return false;
    } catch (err) {
      showToast('কর্মী যোগ করা যায়নি');
      return false;
    }
  };

  const updateWorker = async (id: string, worker: Partial<Worker>): Promise<boolean> => {
    try {
      const res = await fetch(`/api/workers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(worker),
      });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        showToast('✓ কর্মী তথ্য আপডেট হয়েছে');
        return true;
      }
      return false;
    } catch (err) {
      showToast('কর্মী আপডেট করা যায়নি');
      return false;
    }
  };

  const deleteWorker = async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`/api/workers/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        showToast('✓ কর্মী তালিকা থেকে মুছে ফেলা হয়েছে');
        return true;
      }
      showToast(data.message || 'কর্মী মোছা সম্ভব হয়নি');
      return false;
    } catch (err) {
      showToast('কর্মী মোছা সম্ভব হয়নি');
      return false;
    }
  };

  const updateSettings = async (settings: Partial<AppSettings>): Promise<boolean> => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        showToast('✓ সেটিংস সংরক্ষিত হয়েছে');
        return true;
      }
      return false;
    } catch (err) {
      showToast('সেটিংস সংরক্ষণ ব্যর্থ হয়েছে');
      return false;
    }
  };

  const closeWeek = async (weekId: string, summary?: any): Promise<boolean> => {
    try {
      const res = await fetch('/api/weeks/close', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weekId, summary }),
      });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        showToast('✓ সপ্তাহ সমাপ্ত ও সংরক্ষণ করা হয়েছে');
        return true;
      }
      return false;
    } catch (err) {
      showToast('সপ্তাহ সমাপ্ত করা যায়নি');
      return false;
    }
  };

  const updateActiveWeekDates = async (startDate: string, endDate: string, title?: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/weeks/update-active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startDate, endDate, title }),
      });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        showToast('✓ সপ্তাহের তারিখ আপডেট হয়েছে');
        return true;
      }
      return false;
    } catch (err) {
      showToast('আপডেট ব্যর্থ হয়েছে');
      return false;
    }
  };

  const resetDemoData = async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/reset-demo', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        showToast('✓ ডেমো ডেটা সফলভাবে পুনরুদ্ধার হয়েছে');
        return true;
      }
      return false;
    } catch (err) {
      showToast('রিসেট ব্যর্থ হয়েছে');
      return false;
    }
  };

  return (
    <AppContext.Provider
      value={{
        db,
        loading,
        error,
        isAdmin,
        adminToken,
        selectedDate,
        activeTab,
        selectedWorkerId,
        showAdminLogin,
        toastMessage,
        setSelectedDate,
        setActiveTab,
        setSelectedWorkerId,
        setShowAdminLogin,
        loginAdmin,
        logoutAdmin,
        refreshData,
        saveDailyRecord,
        saveAdvancePayment,
        saveBatchAdvances,
        updateAdvancePayment,
        deleteAdvancePayment,
        addWorker,
        updateWorker,
        deleteWorker,
        updateSettings,
        closeWeek,
        updateActiveWeekDates,
        resetDemoData,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
