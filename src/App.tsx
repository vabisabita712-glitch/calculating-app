import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { TodayDashboard } from './components/TodayDashboard';
import { WeeklyLedger } from './components/WeeklyLedger';
import { HistoryView } from './components/HistoryView';
import { AdminPanel } from './components/AdminPanel';
import { WorkerDetailModal } from './components/WorkerDetailModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { WorkerManagerModal } from './components/WorkerManagerModal';
import { AdvanceManager } from './components/AdvanceManager';
import { Toast } from './components/Toast';
import { RefreshCw, WifiOff } from 'lucide-react';

const MainAppContent: React.FC = () => {
  const {
    loading,
    error,
    activeTab,
    selectedWorkerId,
    setSelectedWorkerId,
    refreshData,
  } = useApp();

  const [showWorkerManager, setShowWorkerManager] = useState(false);
  const [advanceWorkerId, setAdvanceWorkerId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-emerald-900 flex flex-col items-center justify-center text-white p-4 text-center space-y-3">
        <div className="w-16 h-16 rounded-3xl bg-emerald-800 border-2 border-emerald-600 flex items-center justify-center text-2xl animate-bounce shadow-xl">
          🥔
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-bold">কোল্ড স্টোরেজ হিসাব</h2>
          <p className="text-xs text-emerald-200">ডেটাবেস থেকে তথ্য লোড হচ্ছে...</p>
        </div>
        <RefreshCw size={20} className="animate-spin text-emerald-300 mt-2" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col text-gray-900 font-sans antialiased selection:bg-emerald-200">
      {/* Shell with max width for clean mobile & desktop centered display */}
      <div className="w-full max-w-lg mx-auto bg-gray-50 min-h-screen flex flex-col shadow-md relative border-x border-gray-200/60">
        <Header />

        {/* Offline / Error warning banner */}
        {error && (
          <div className="bg-amber-500 text-gray-900 px-3 py-1.5 text-xs font-bold flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <WifiOff size={14} />
              <span>{error}</span>
            </div>
            <button
              onClick={() => refreshData()}
              className="underline text-xs hover:text-black font-extrabold"
            >
              পুনরায় চেষ্টা করুন
            </button>
          </div>
        )}

        {/* Dynamic Tab View */}
        <main className="flex-1">
          {activeTab === 'today' && <TodayDashboard />}
          {activeTab === 'weekly' && <WeeklyLedger />}
          {activeTab === 'history' && <HistoryView />}
          {activeTab === 'admin' && <AdminPanel />}
        </main>

        {/* Worker Detail Modal */}
        {selectedWorkerId && (
          <WorkerDetailModal
            workerId={selectedWorkerId}
            onClose={() => setSelectedWorkerId(null)}
            onAddAdvance={wId => setAdvanceWorkerId(wId)}
          />
        )}

        {/* Direct Advance modal if opened from worker list */}
        {advanceWorkerId && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white w-full max-w-lg max-h-[90vh] rounded-t-3xl sm:rounded-3xl p-4 shadow-2xl overflow-y-auto">
              <AdvanceManager
                initialWorkerId={advanceWorkerId}
                onClose={() => setAdvanceWorkerId(null)}
              />
              <button
                onClick={() => setAdvanceWorkerId(null)}
                className="w-full mt-2 py-2 bg-gray-200 text-gray-800 font-bold rounded-xl text-xs"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        )}

        {/* Worker Manager Modal */}
        {showWorkerManager && (
          <WorkerManagerModal onClose={() => setShowWorkerManager(false)} />
        )}

        {/* Admin Login Modal */}
        <AdminLoginModal />

        {/* Toast Notification */}
        <Toast />

        {/* Fixed Bottom Navigation */}
        <BottomNav />
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
