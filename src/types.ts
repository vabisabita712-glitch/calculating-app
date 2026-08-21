export interface Worker {
  id: string;
  name: string;
  phone?: string;
  active: boolean;
  order: number;
  createdAt: string;
}

export interface KhalsiVehicle {
  id: string;
  vehicleNumber?: string;
  packetCount: number;
  paidAmount: number;
}

export type ContributionValue = number | null; // null = pending / "অপেক্ষায়", 1 = full, 0.8, 0.5, 0 = absent

export interface DailyRecord {
  id: string;
  date: string; // YYYY-MM-DD
  weekId?: string;
  unloadingPackets: number;
  unloadingRate: number;
  unloadingTotal: number;
  khalsiVehicles: KhalsiVehicle[];
  khalsiTotal: number;
  dailyTotal: number;
  workerContributions: Record<string, ContributionValue>; // workerId -> contribution
  status: 'completed' | 'partial' | 'not_started';
  notes?: string;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface AdvancePayment {
  id: string;
  workerId: string;
  date: string; // YYYY-MM-DD
  amount: number;
  reason: string;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyPeriod {
  id: string;
  title: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: 'active' | 'closed';
  closedAt?: string;
  summary?: {
    totalWorkMoney: number;
    totalUnloading: number;
    totalKhalsi: number;
    totalAdvance: number;
    totalPayable: number;
    totalWorkers: number;
  };
}

export interface AppSettings {
  coldStorageName: string;
  unloadingRate: number;
  adminPin: string; // stored PIN
  distributionMode: 'proportional_pool' | 'direct_multiplier';
  allowOverOneContribution: boolean;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  details: string;
}

export interface AppDatabase {
  settings: AppSettings;
  workers: Worker[];
  weeklyPeriods: WeeklyPeriod[];
  dailyRecords: Record<string, DailyRecord>; // keyed by date (YYYY-MM-DD)
  advancePayments: AdvancePayment[];
  auditLogs: AuditLog[];
}

export interface CalculatedDayShare {
  workerId: string;
  workerName: string;
  contribution: ContributionValue;
  earnedAmount: number;
  isPending: boolean;
}

export interface WorkerWeeklySummary {
  workerId: string;
  workerName: string;
  daysWorkedCount: number;
  totalContributionUnits: number;
  totalEarnedShare: number;
  totalAdvanceTaken: number;
  remainingPayable: number;
  dailyBreakdown: {
    date: string;
    contribution: ContributionValue;
    earned: number;
    status: 'completed' | 'partial' | 'not_started';
  }[];
  advances: AdvancePayment[];
}
