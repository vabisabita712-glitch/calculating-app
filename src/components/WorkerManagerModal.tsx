import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Worker } from '../types';
import { Users, Plus, Edit2, Check, X, Phone, UserCheck, UserX, Trash2 } from 'lucide-react';

interface WorkerManagerModalProps {
  onClose: () => void;
}

export const WorkerManagerModal: React.FC<WorkerManagerModalProps> = ({ onClose }) => {
  const { db, addWorker, updateWorker, deleteWorker, showToast } = useApp();
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!db) return null;

  const workers = db.workers || [];

  const handleAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      showToast('কর্মীর নাম দিন।');
      return;
    }
    setIsSubmitting(true);
    const success = await addWorker(newName.trim(), newPhone.trim());
    setIsSubmitting(false);
    if (success) {
      setNewName('');
      setNewPhone('');
    }
  };

  const handleStartEdit = (w: Worker) => {
    setEditingId(w.id);
    setEditName(w.name);
    setEditPhone(w.phone || '');
  };

  const handleSaveEdit = async (id: string) => {
    if (!editName.trim()) return;
    const success = await updateWorker(id, { name: editName.trim(), phone: editPhone.trim() });
    if (success) {
      setEditingId(null);
    }
  };

  const handleToggleActive = async (w: Worker) => {
    await updateWorker(w.id, { active: !w.active });
  };

  const handleConfirmDelete = async (id: string) => {
    setIsSubmitting(true);
    await deleteWorker(id);
    setIsSubmitting(false);
    setDeletingId(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
      <div className="bg-white w-full max-w-lg max-h-[90vh] rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-emerald-800 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users size={20} className="text-emerald-200" />
            <div>
              <h3 className="text-base font-bold">কর্মী তালিকা ব্যবস্থাপনা</h3>
              <p className="text-[11px] text-emerald-200">মোট কর্মী: {workers.length} জন</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-white hover:bg-emerald-900 rounded-full">
            <X size={20} />
          </button>
        </div>

        {/* Scroll Body */}
        <div className="p-4 space-y-4 overflow-y-auto max-h-[calc(90vh-130px)]">
          {/* Add Worker Form */}
          <form onSubmit={handleAddWorker} className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-3.5 space-y-2">
            <h4 className="text-xs font-bold text-emerald-900 flex items-center gap-1">
              <Plus size={14} />
              নতুন কর্মী যোগ করুন
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="কর্মীর নাম (e.g. অমল দাস)"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-xl text-xs font-bold text-gray-900"
              />
              <input
                type="text"
                placeholder="মোবাইল নম্বর (ঐচ্ছিক)"
                value={newPhone}
                onChange={e => setNewPhone(e.target.value)}
                className="w-full px-3 py-1.5 bg-white border border-emerald-300 rounded-xl text-xs text-gray-900"
              />
            </div>
            <button
              type="submit"
              disabled={isSubmitting || !newName.trim()}
              className="w-full py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-gray-300 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 shadow-2xs"
            >
              <Plus size={14} />
              <span>কর্মী যুক্ত করুন</span>
            </button>
          </form>

          {/* Workers List */}
          <div className="space-y-1.5">
            {workers.map((worker, idx) => (
              <div
                key={worker.id}
                className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition ${
                  worker.active
                    ? 'bg-gray-50 border-gray-200'
                    : 'bg-gray-100/70 border-gray-200 opacity-60'
                }`}
              >
                {editingId === worker.id ? (
                  <div className="flex-1 flex items-center gap-1.5 mr-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={e => setEditName(e.target.value)}
                      className="flex-1 px-2 py-1 bg-white border border-emerald-400 rounded-lg text-xs font-bold"
                    />
                    <input
                      type="text"
                      placeholder="ফোন"
                      value={editPhone}
                      onChange={e => setEditPhone(e.target.value)}
                      className="w-24 px-2 py-1 bg-white border border-emerald-400 rounded-lg text-xs"
                    />
                    <button
                      onClick={() => handleSaveEdit(worker.id)}
                      className="p-1.5 bg-emerald-700 text-white rounded-lg"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="p-1.5 bg-gray-200 text-gray-700 rounded-lg"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2.5">
                      <span className="text-gray-400 font-bold w-4 text-center">{idx + 1}</span>
                      <div>
                        <span className="font-bold text-gray-900 block leading-tight">
                          {worker.name}
                        </span>
                        {worker.phone && (
                          <span className="text-[10px] text-gray-500 flex items-center gap-1 mt-0.5">
                            <Phone size={10} />
                            {worker.phone}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {/* Active/Inactive Toggle */}
                      <button
                        onClick={() => handleToggleActive(worker)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 ${
                          worker.active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                        title={worker.active ? 'নিষ্ক্রিয় করুন' : 'সক্রিয় করুন'}
                      >
                        {worker.active ? <UserCheck size={12} /> : <UserX size={12} />}
                        <span>{worker.active ? 'সক্রিয়' : 'বন্ধ'}</span>
                      </button>

                      {/* Edit Name Button */}
                      <button
                        onClick={() => handleStartEdit(worker)}
                        className="p-1.5 text-gray-500 hover:text-gray-900 bg-white border border-gray-200 rounded-lg shadow-2xs hover:bg-gray-50"
                        title="নাম সংশোধন"
                      >
                        <Edit2 size={13} />
                      </button>

                      {/* Delete Worker Button */}
                      {deletingId === worker.id ? (
                        <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-lg px-1.5 py-0.5 animate-in fade-in">
                          <span className="text-[10px] text-rose-800 font-bold">মুছবেন?</span>
                          <button
                            onClick={() => handleConfirmDelete(worker.id)}
                            disabled={isSubmitting}
                            className="p-1 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold text-[10px]"
                            title="হ্যাঁ, মুছে ফেলুন"
                          >
                            হ্যাঁ
                          </button>
                          <button
                            onClick={() => setDeletingId(null)}
                            className="p-1 text-gray-500 hover:text-gray-800 rounded font-bold text-[10px]"
                            title="বাতিল"
                          >
                            না
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setDeletingId(worker.id)}
                          className="p-1.5 text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition"
                          title="কর্মী ডিলিট করুন"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-gray-50 border-t border-gray-100">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-gray-800 hover:bg-gray-900 text-white font-bold rounded-xl text-xs"
          >
            সম্পন্ন
          </button>
        </div>
      </div>
    </div>
  );
};
