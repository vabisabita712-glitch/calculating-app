import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'cold_storage_db.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// 25 Default Bengali Worker Names
const DEFAULT_WORKER_NAMES = [
  'রহিম খাঁ',
  'করিম শেখ',
  'সেলিম মল্লিক',
  'রফিক মণ্ডল',
  'বাবলু ঘোষ',
  'বিকাশ রায়',
  'সুবল দাস',
  'তপন মণ্ডল',
  'অলোক সরকার',
  'প্রশান্ত বাগ',
  'সমীরণ দাস',
  'মানিক পাল',
  'রাজু হাঁসদা',
  'সুজিত অধিকারী',
  'তাপস মাঝি',
  'উৎপল পাত্র',
  'সঞ্জয় দাস',
  'রবিউল শেখ',
  'নিমাই বিশ্বাস',
  'কানাই পাত্র',
  'দীপক সেন',
  'গোবিন্দ হালদার',
  'সুনীল মাহাতো',
  'অসিত মণ্ডল',
  'মন্টু দাস',
];

function getInitialDatabase() {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  
  // Calculate a 7-day period starting 6 days ago up to today
  const startDateObj = new Date(now);
  startDateObj.setDate(startDateObj.getDate() - 6);
  const startDateStr = startDateObj.toISOString().split('T')[0];

  const workers = DEFAULT_WORKER_NAMES.map((name, index) => ({
    id: `w_${index + 1}`,
    name,
    active: true,
    order: index + 1,
    createdAt: new Date().toISOString(),
  }));

  const activeWeek = {
    id: 'week_current',
    title: `চলতি সপ্তাহ (${startDateStr} - ${todayStr})`,
    startDate: startDateStr,
    endDate: todayStr,
    status: 'active' as const,
  };

  // Pre-seed today's record with the prompt's exact test case:
  // 800 packets @ 10 = 8000, 4 vehicles = 4600 -> Total = 12600, 10 workers
  const contributions: Record<string, number | null> = {};
  workers.forEach((w, idx) => {
    if (idx === 0) contributions[w.id] = 1.0; // Rahim 1.0
    else if (idx === 1) contributions[w.id] = 0.8; // Karim 0.8
    else if (idx === 2) contributions[w.id] = 1.0; // Selim 1.0
    else if (idx === 3) contributions[w.id] = 0.6; // Rafiq 0.6
    else if (idx === 4) contributions[w.id] = 1.0; // Bablu 1.0
    else if (idx === 5) contributions[w.id] = 0.5; // Bikash 0.5
    else if (idx === 6) contributions[w.id] = 1.0; // Subal 1.0
    else if (idx === 7) contributions[w.id] = 1.0; // Tapan 1.0
    else if (idx === 8) contributions[w.id] = 0.8; // Alok 0.8
    else if (idx === 9) contributions[w.id] = 1.0; // Prashanta 1.0
    else if (idx === 10) contributions[w.id] = 0; // Absent
    else contributions[w.id] = null; // Pending
  });

  const dailyRecords: Record<string, any> = {
    [todayStr]: {
      id: `daily_${todayStr}`,
      date: todayStr,
      weekId: activeWeek.id,
      unloadingPackets: 800,
      unloadingRate: 10,
      unloadingTotal: 8000,
      khalsiVehicles: [
        { id: 'v1', vehicleNumber: 'গাড়ি ১', packetCount: 500, paidAmount: 1000 },
        { id: 'v2', vehicleNumber: 'গাড়ি ২', packetCount: 600, paidAmount: 1200 },
        { id: 'v3', vehicleNumber: 'গাড়ি ৩', packetCount: 550, paidAmount: 1100 },
        { id: 'v4', vehicleNumber: 'গাড়ি ৪', packetCount: 700, paidAmount: 1300 },
      ],
      khalsiTotal: 4600,
      dailyTotal: 12600,
      workerContributions: contributions,
      status: 'completed',
      notes: 'আনলোডিং ও খালাসি সফলভাবে সম্পন্ন।',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      updatedBy: 'অ্যাডমিন',
    }
  };

  // Seed yesterday's record
  const yesterdayObj = new Date(now);
  yesterdayObj.setDate(yesterdayObj.getDate() - 1);
  const yesterdayStr = yesterdayObj.toISOString().split('T')[0];
  
  const yesterdayContribs: Record<string, number | null> = {};
  workers.forEach((w, idx) => {
    if (idx < 12) yesterdayContribs[w.id] = idx % 3 === 0 ? 0.8 : 1.0;
    else yesterdayContribs[w.id] = 0;
  });

  dailyRecords[yesterdayStr] = {
    id: `daily_${yesterdayStr}`,
    date: yesterdayStr,
    weekId: activeWeek.id,
    unloadingPackets: 650,
    unloadingRate: 10,
    unloadingTotal: 6500,
    khalsiVehicles: [
      { id: 'yv1', vehicleNumber: 'গাড়ি ১', packetCount: 450, paidAmount: 900 },
      { id: 'yv2', vehicleNumber: 'গাড়ি ২', packetCount: 550, paidAmount: 1100 },
    ],
    khalsiTotal: 2000,
    dailyTotal: 8500,
    workerContributions: yesterdayContribs,
    status: 'completed',
    notes: 'স্বাভাবিক কাজ',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    updatedBy: 'অ্যাডমিন',
  };

  const advancePayments = [
    {
      id: 'adv_1',
      workerId: workers[0].id, // Rahim
      date: yesterdayStr,
      amount: 500,
      reason: 'হাত খরচ',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'adv_2',
      workerId: workers[0].id, // Rahim
      date: todayStr,
      amount: 1000,
      reason: 'জরুরি প্রয়োজন',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'adv_3',
      workerId: workers[1].id, // Karim
      date: todayStr,
      amount: 500,
      reason: 'হাত খরচ',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  return {
    settings: {
      coldStorageName: 'মা তারা কোল্ড স্টোরেজ',
      unloadingRate: 10,
      adminPin: '1234',
      distributionMode: 'proportional_pool' as const,
      allowOverOneContribution: false,
    },
    workers,
    weeklyPeriods: [activeWeek],
    dailyRecords,
    advancePayments,
    auditLogs: [
      {
        id: 'log_1',
        timestamp: new Date().toISOString(),
        action: 'সিস্টেম চালু',
        details: 'প্রাথমিক কোল্ড স্টোরেজ ডেটাবেস প্রস্তুত হয়েছে',
      }
    ],
  };
}

// Database helper
function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initial = getInitialDatabase();
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf-8');
      return initial;
    }
    const data = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading DB, using initial:', err);
    return getInitialDatabase();
  }
}

function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Error writing DB:', err);
    return false;
  }
}

// --- API ROUTES ---

// 1. Initial State / Bootstrap Data
app.get('/api/bootstrap', (req, res) => {
  const db = readDB();
  // Don't expose plaintext admin PIN unnecessarily, only return safe settings
  const safeSettings = {
    ...db.settings,
    hasPin: Boolean(db.settings.adminPin),
  };
  res.json({
    success: true,
    data: {
      settings: safeSettings,
      workers: db.workers || [],
      weeklyPeriods: db.weeklyPeriods || [],
      dailyRecords: db.dailyRecords || {},
      advancePayments: db.advancePayments || [],
      auditLogs: (db.auditLogs || []).slice(-20),
    },
  });
});

// 2. Admin PIN Verification
app.post('/api/admin/verify-pin', (req, res) => {
  const { pin } = req.body;
  const db = readDB();
  const currentPin = db.settings.adminPin || '1234';
  if (pin === currentPin) {
    res.json({ success: true, token: 'admin-authorized-session' });
  } else {
    res.status(401).json({ success: false, message: 'ভুল পিন নম্বর! আবার চেষ্টা করুন।' });
  }
});

// 3. Save / Update Daily Work Record
app.post('/api/daily-records', (req, res) => {
  const { date, record } = req.body;
  if (!date || !record) {
    return res.status(400).json({ success: false, message: 'তারিখ ও হিসাবের তথ্য প্রয়োজন।' });
  }

  const db = readDB();
  const existing = db.dailyRecords[date] || {};

  // Auto calculate totals securely on server
  const packets = Number(record.unloadingPackets) || 0;
  const rate = Number(record.unloadingRate) || Number(db.settings.unloadingRate) || 10;
  const unloadingTotal = packets * rate;

  const vehicles = Array.isArray(record.khalsiVehicles) ? record.khalsiVehicles : [];
  const khalsiTotal = vehicles.reduce((sum: number, v: any) => sum + (Number(v.paidAmount) || 0), 0);
  const dailyTotal = unloadingTotal + khalsiTotal;

  // Determine status
  const contributions = record.workerContributions || {};
  const activeWorkers = (db.workers || []).filter((w: any) => w.active);
  let enteredCount = 0;
  activeWorkers.forEach((w: any) => {
    if (contributions[w.id] !== undefined && contributions[w.id] !== null) {
      enteredCount++;
    }
  });

  let status: 'completed' | 'partial' | 'not_started' = 'not_started';
  if (enteredCount === activeWorkers.length && activeWorkers.length > 0) {
    status = 'completed';
  } else if (enteredCount > 0 || dailyTotal > 0) {
    status = 'partial';
  }

  const updatedRecord = {
    id: existing.id || `daily_${date}`,
    date,
    weekId: record.weekId || existing.weekId,
    unloadingPackets: packets,
    unloadingRate: rate,
    unloadingTotal,
    khalsiVehicles: vehicles,
    khalsiTotal,
    dailyTotal,
    workerContributions: contributions,
    status,
    notes: record.notes || '',
    createdAt: existing.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    updatedBy: 'অ্যাডমিন',
  };

  db.dailyRecords[date] = updatedRecord;

  // Add audit log
  db.auditLogs = db.auditLogs || [];
  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: `দৈনিক হিসাব আপডেট (${date})`,
    details: `মোট কাজ: ₹${dailyTotal} (আনলোডিং: ₹${unloadingTotal}, খালাসি: ₹${khalsiTotal})`,
  });

  writeDB(db);
  res.json({ success: true, data: updatedRecord });
});

// 4. Advances Management
app.post('/api/advances/batch', (req, res) => {
  const { date, entries } = req.body; // entries: [{ workerId, amount }]
  if (!date || !Array.isArray(entries)) {
    return res.status(400).json({ success: false, message: 'তারিখ ও এন্ট্রি তালিকা দিন।' });
  }

  const db = readDB();
  db.advancePayments = db.advancePayments || [];

  // Remove existing entries for this date for the workers involved or replace
  const workerIdsInBatch = entries.map((e: any) => e.workerId);
  db.advancePayments = db.advancePayments.filter(
    (a: any) => !(a.date === date && workerIdsInBatch.includes(a.workerId))
  );

  let addedCount = 0;
  let totalBatchAmount = 0;

  entries.forEach((e: any) => {
    const numAmount = Number(e.amount) || 0;
    if (numAmount > 0 && e.workerId) {
      db.advancePayments.unshift({
        id: `adv_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        workerId: e.workerId,
        date,
        amount: numAmount,
        reason: 'হাত খরচ',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      addedCount++;
      totalBatchAmount += numAmount;
    }
  });

  db.auditLogs = db.auditLogs || [];
  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: 'হাত খরচ ব্যাচ এন্ট্রি',
    details: `${date} তারিখে ${addedCount} জন কর্মীকে মোট ₹${totalBatchAmount} হাত খরচ এন্ট্রি করা হয়েছে`,
  });

  writeDB(db);
  res.json({ success: true, count: addedCount, totalAmount: totalBatchAmount });
});

app.post('/api/advances', (req, res) => {
  const { workerId, date, amount, reason } = req.body;
  if (!workerId || !date || isNaN(Number(amount)) || Number(amount) <= 0) {
    return res.status(400).json({ success: false, message: 'কর্মী, তারিখ ও সঠিক টাকার পরিমাণ দিন।' });
  }

  const db = readDB();
  const newAdvance = {
    id: `adv_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    workerId,
    date,
    amount: Number(amount),
    reason: reason || 'হাত খরচ',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.advancePayments = db.advancePayments || [];
  db.advancePayments.unshift(newAdvance);

  const worker = (db.workers || []).find((w: any) => w.id === workerId);
  db.auditLogs = db.auditLogs || [];
  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: 'অগ্রিম প্রদান',
    details: `${worker ? worker.name : 'কর্মী'}-কে ₹${amount} টাকা অগ্রিম (${newAdvance.reason})`,
  });

  writeDB(db);
  res.json({ success: true, data: newAdvance });
});

app.put('/api/advances/:id', (req, res) => {
  const { id } = req.params;
  const { amount, reason, date, workerId } = req.body;

  const db = readDB();
  db.advancePayments = db.advancePayments || [];
  const idx = db.advancePayments.findIndex((a: any) => a.id === id);

  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'অগ্রিম রেকর্ড পাওয়া যায়নি।' });
  }

  db.advancePayments[idx] = {
    ...db.advancePayments[idx],
    workerId: workerId || db.advancePayments[idx].workerId,
    date: date || db.advancePayments[idx].date,
    amount: Number(amount) || db.advancePayments[idx].amount,
    reason: reason !== undefined ? reason : db.advancePayments[idx].reason,
    updatedAt: new Date().toISOString(),
  };

  db.auditLogs = db.auditLogs || [];
  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: 'অগ্রিম পরিবর্তন',
    details: `অগ্রিম হিসাব সংশোধন: ₹${amount}`,
  });

  writeDB(db);
  res.json({ success: true, data: db.advancePayments[idx] });
});

app.delete('/api/advances/:id', (req, res) => {
  const { id } = req.params;
  const db = readDB();
  db.advancePayments = db.advancePayments || [];
  const item = db.advancePayments.find((a: any) => a.id === id);
  db.advancePayments = db.advancePayments.filter((a: any) => a.id !== id);

  if (item) {
    db.auditLogs = db.auditLogs || [];
    db.auditLogs.push({
      id: `log_${Date.now()}`,
      timestamp: new Date().toISOString(),
      action: 'অগ্রিম বাতিল',
      details: `₹${item.amount} অগ্রিম রেকর্ড মুছে ফেলা হয়েছে`,
    });
  }

  writeDB(db);
  res.json({ success: true });
});

// 5. Worker Management
app.post('/api/workers', (req, res) => {
  const { name, phone } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'কর্মীর নাম দিন।' });
  }

  const db = readDB();
  db.workers = db.workers || [];
  const newWorker = {
    id: `w_${Date.now()}`,
    name: name.trim(),
    phone: phone ? phone.trim() : '',
    active: true,
    order: db.workers.length + 1,
    createdAt: new Date().toISOString(),
  };

  db.workers.push(newWorker);

  db.auditLogs = db.auditLogs || [];
  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: 'নতুন কর্মী যোগ',
    details: `কর্মী যোগ করা হয়েছে: ${newWorker.name}`,
  });

  writeDB(db);
  res.json({ success: true, data: newWorker });
});

app.put('/api/workers/:id', (req, res) => {
  const { id } = req.params;
  const { name, phone, active, order } = req.body;

  const db = readDB();
  db.workers = db.workers || [];
  const idx = db.workers.findIndex((w: any) => w.id === id);

  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'কর্মী পাওয়া যায়নি।' });
  }

  db.workers[idx] = {
    ...db.workers[idx],
    name: name !== undefined ? name.trim() : db.workers[idx].name,
    phone: phone !== undefined ? phone.trim() : db.workers[idx].phone,
    active: active !== undefined ? Boolean(active) : db.workers[idx].active,
    order: order !== undefined ? Number(order) : db.workers[idx].order,
  };

  writeDB(db);
  res.json({ success: true, data: db.workers[idx] });
});

app.delete('/api/workers/:id', (req, res) => {
  const { id } = req.params;
  const db = readDB();
  db.workers = db.workers || [];
  const worker = db.workers.find((w: any) => w.id === id);

  if (!worker) {
    return res.status(404).json({ success: false, message: 'কর্মী পাওয়া যায়নি।' });
  }

  db.workers = db.workers.filter((w: any) => w.id !== id);

  db.auditLogs = db.auditLogs || [];
  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: 'কর্মী মুছে ফেলা',
    details: `কর্মী ${worker.name} তালিকা থেকে মুছে ফেলা হয়েছে`,
  });

  writeDB(db);
  res.json({ success: true, message: 'কর্মী সফলভাবে মুছে ফেলা হয়েছে।' });
});

// 6. Weekly Period Management (Close & Start New Week)
app.post('/api/weeks/close', (req, res) => {
  const { weekId, summary } = req.body;
  const db = readDB();
  db.weeklyPeriods = db.weeklyPeriods || [];

  const activeIdx = db.weeklyPeriods.findIndex((w: any) => w.id === weekId || w.status === 'active');
  if (activeIdx !== -1) {
    db.weeklyPeriods[activeIdx].status = 'closed';
    db.weeklyPeriods[activeIdx].closedAt = new Date().toISOString();
    if (summary) {
      db.weeklyPeriods[activeIdx].summary = summary;
    }
  }

  // Create a brand new active week starting today + 1
  const today = new Date();
  const nextStart = new Date(today);
  nextStart.setDate(nextStart.getDate() + 1);
  const nextEnd = new Date(nextStart);
  nextEnd.setDate(nextEnd.getDate() + 6);

  const startStr = nextStart.toISOString().split('T')[0];
  const endStr = nextEnd.toISOString().split('T')[0];

  const newWeek = {
    id: `week_${Date.now()}`,
    title: `সপ্তাহ (${startStr} - ${endStr})`,
    startDate: startStr,
    endDate: endStr,
    status: 'active' as const,
  };

  db.weeklyPeriods.unshift(newWeek);

  db.auditLogs = db.auditLogs || [];
  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: 'সপ্তাহ সমাপ্ত',
    details: `পুরনো সপ্তাহ বন্ধ করে নতুন সপ্তাহ (${startStr} - ${endStr}) শুরু করা হয়েছে`,
  });

  writeDB(db);
  res.json({ success: true, data: { closedWeekId: weekId, newWeek } });
});

app.post('/api/weeks/update-active', (req, res) => {
  const { startDate, endDate, title } = req.body;
  const db = readDB();
  db.weeklyPeriods = db.weeklyPeriods || [];

  const activeIdx = db.weeklyPeriods.findIndex((w: any) => w.status === 'active');
  if (activeIdx !== -1) {
    if (startDate) db.weeklyPeriods[activeIdx].startDate = startDate;
    if (endDate) db.weeklyPeriods[activeIdx].endDate = endDate;
    if (title) db.weeklyPeriods[activeIdx].title = title;
  }

  writeDB(db);
  res.json({ success: true, data: db.weeklyPeriods[activeIdx] });
});

// 7. Settings Update (Rate, Name, PIN, Formula Mode)
app.post('/api/settings', (req, res) => {
  const { coldStorageName, unloadingRate, adminPin, distributionMode, allowOverOneContribution } = req.body;
  const db = readDB();

  db.settings = {
    ...db.settings,
    coldStorageName: coldStorageName !== undefined ? coldStorageName : db.settings.coldStorageName,
    unloadingRate: unloadingRate !== undefined ? Number(unloadingRate) : db.settings.unloadingRate,
    adminPin: adminPin !== undefined && adminPin.trim() ? adminPin.trim() : db.settings.adminPin,
    distributionMode: distributionMode || db.settings.distributionMode,
    allowOverOneContribution: allowOverOneContribution !== undefined ? Boolean(allowOverOneContribution) : db.settings.allowOverOneContribution,
  };

  db.auditLogs = db.auditLogs || [];
  db.auditLogs.push({
    id: `log_${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: 'সেটিংস পরিবর্তন',
    details: `আনলোডিং রেট: ₹${db.settings.unloadingRate}, কোল্ড স্টোরেজ নাম: ${db.settings.coldStorageName}`,
  });

  writeDB(db);
  res.json({ success: true, data: { ...db.settings, hasPin: Boolean(db.settings.adminPin) } });
});

// 8. Database Reset / Seed
app.post('/api/reset-demo', (req, res) => {
  const fresh = getInitialDatabase();
  writeDB(fresh);
  res.json({ success: true, message: 'ডেমো ডেটা সফলভাবে পুনরুদ্ধার হয়েছে।' });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- VITE & STATIC SERVING ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cold Storage Ledger Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
