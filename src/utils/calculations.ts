import { DailyRecord, Worker, WorkerWeeklySummary, AdvancePayment, WeeklyPeriod, AppSettings } from '../types';

/**
 * Format currency with Indian Rupee symbol and English digits
 * e.g., ₹12,600
 */
export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) return '₹0';
  const rounded = Math.round(amount);
  return '₹' + rounded.toLocaleString('en-IN');
}

/**
 * Format plain number with English digits and commas
 */
export function formatNumber(num: number | null | undefined): string {
  if (num === null || num === undefined || isNaN(num)) return '0';
  return num.toLocaleString('en-IN');
}

/**
 * Format contribution badge / text in Bengali with English numbers
 */
export function formatContribution(contribution: number | null | undefined): string {
  if (contribution === null || contribution === undefined || contribution === 0) return 'অনুপস্থিত (0)';
  if (contribution === 1) return '✓ পুরো (1.0)';
  return `${contribution} আংশিক`;
}

/**
 * Calculate full daily breakdown for all workers
 */
export function calculateDailyWorkerShares(
  record: DailyRecord | null | undefined,
  workers: Worker[],
  mode: 'proportional_pool' | 'direct_multiplier' = 'proportional_pool'
) {
  const activeWorkers = workers.filter(w => w.active);

  if (!record) {
    return {
      dailyTotal: 0,
      totalUnits: 0,
      perUnitRate: 0,
      workedCount: 0,
      absentCount: activeWorkers.length,
      fullCount: 0,
      partialCount: 0,
      pendingCount: 0,
      workerShares: activeWorkers.map(w => ({
        workerId: w.id,
        workerName: w.name,
        contribution: 0,
        earnedAmount: 0,
        isFull: false,
        isPartial: false,
        isAbsent: true,
        isPending: false,
      })),
    };
  }

  const dailyTotal = (record.unloadingTotal || 0) + (record.khalsiTotal || 0);

  let totalUnits = 0;
  let workedCount = 0;
  let absentCount = 0;
  let fullCount = 0;
  let partialCount = 0;

  activeWorkers.forEach(w => {
    const rawVal = record.workerContributions ? record.workerContributions[w.id] : 0;
    const c = rawVal !== null && rawVal !== undefined ? Number(rawVal) : 0;
    if (c > 0) {
      workedCount++;
      totalUnits += c;
      if (c >= 1) {
        fullCount++;
      } else {
        partialCount++;
      }
    } else {
      absentCount++;
    }
  });

  const perUnitRate = totalUnits > 0 ? dailyTotal / totalUnits : 0;

  // Distribute pool using largest remainder method to ensure sum(earnedAmount) === dailyTotal exactly
  let allocatedTotal = 0;
  const workerShares = activeWorkers.map(w => {
    const rawVal = record.workerContributions ? record.workerContributions[w.id] : 0;
    const c = rawVal !== null && rawVal !== undefined ? Number(rawVal) : 0;
    let rawEarned = 0;

    if (c > 0 && totalUnits > 0) {
      if (mode === 'proportional_pool') {
        rawEarned = (c / totalUnits) * dailyTotal;
      } else {
        rawEarned = dailyTotal * c;
      }
    }

    const floored = Math.floor(rawEarned);
    const fraction = rawEarned - floored;
    allocatedTotal += floored;

    return {
      workerId: w.id,
      workerName: w.name,
      contribution: c,
      earnedAmount: floored,
      fraction,
      isFull: c >= 1,
      isPartial: c > 0 && c < 1,
      isAbsent: c === 0,
      isPending: false,
    };
  });

  // Distribute remaining integer rupees to workers with highest fraction
  if (mode === 'proportional_pool' && totalUnits > 0 && dailyTotal > 0) {
    let remainder = Math.round(dailyTotal) - allocatedTotal;
    if (remainder > 0) {
      const sortedByFraction = [...workerShares]
        .filter(s => s.contribution > 0)
        .sort((a, b) => b.fraction - a.fraction);

      for (let i = 0; i < remainder && i < sortedByFraction.length; i++) {
        const item = sortedByFraction[i];
        const match = workerShares.find(s => s.workerId === item.workerId);
        if (match) {
          match.earnedAmount += 1;
        }
      }
    }
  }

  return {
    dailyTotal,
    totalUnits,
    perUnitRate,
    workedCount,
    absentCount,
    fullCount,
    partialCount,
    pendingCount: 0,
    workerShares,
  };
}

/**
 * Generate dates between startDate and endDate (inclusive, format YYYY-MM-DD)
 */
export function getDatesInRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return [];

  const current = new Date(start);
  while (current <= end) {
    dates.push(current.toISOString().split('T')[0]);
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

/**
 * Calculate weekly summary for a specific worker or all workers
 */
export function calculateWeeklyWorkerSummaries(
  period: WeeklyPeriod,
  workers: Worker[],
  dailyRecords: Record<string, DailyRecord>,
  advancePayments: AdvancePayment[],
  settings?: AppSettings
): WorkerWeeklySummary[] {
  const dates = getDatesInRange(period.startDate, period.endDate);
  const activeWorkers = workers.filter(w => w.active);
  const mode = settings?.distributionMode || 'proportional_pool';

  return activeWorkers.map(worker => {
    let daysWorkedCount = 0;
    let totalContributionUnits = 0;
    let totalEarnedShare = 0;

    const dailyBreakdown = dates.map(date => {
      const record = dailyRecords[date];
      if (!record) {
        return {
          date,
          contribution: null,
          earned: 0,
          status: 'not_started' as const,
        };
      }

      const { workerShares } = calculateDailyWorkerShares(record, workers, mode);
      const share = workerShares.find(s => s.workerId === worker.id);
      const c = record.workerContributions[worker.id];

      if (c && c > 0) {
        daysWorkedCount++;
        totalContributionUnits += c;
      }

      const earned = share?.earnedAmount || 0;
      totalEarnedShare += earned;

      return {
        date,
        contribution: c ?? null,
        earned,
        status: record.status || 'not_started',
      };
    });

    // Worker's advances within this period's date range
    const periodAdvances = advancePayments.filter(
      adv => adv.workerId === worker.id && adv.date >= period.startDate && adv.date <= period.endDate
    );

    const totalAdvanceTaken = periodAdvances.reduce((sum, adv) => sum + (adv.amount || 0), 0);
    const remainingPayable = totalEarnedShare - totalAdvanceTaken;

    return {
      workerId: worker.id,
      workerName: worker.name,
      daysWorkedCount,
      totalContributionUnits,
      totalEarnedShare,
      totalAdvanceTaken,
      remainingPayable,
      dailyBreakdown,
      advances: periodAdvances,
    };
  });
}

/**
 * Format date in English numerals e.g. 21/08/2026
 */
export function formatDateDMY(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

export const BENGALI_DAY_NAMES = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
];

export const BENGALI_DAY_NAMES_SHORT = [
  'রবি',
  'সোম',
  'মঙ্গল',
  'বুধ',
  'বৃহঃ',
  'শুক্র',
  'শনি',
];

export const BENGALI_MONTH_NAMES = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export const BENGALI_MONTH_NAMES_SHORT = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
];

/**
 * Get Bengali day name for a YYYY-MM-DD date string
 */
export function getBengaliDayName(dateStr: string, short = false): string {
  if (!dateStr) return '';
  // Ensure date parsed correctly with time set to noon to avoid timezone shift
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dateObj = new Date(y, m - 1, d, 12, 0, 0);
  const dayIndex = dateObj.getDay();
  return short ? BENGALI_DAY_NAMES_SHORT[dayIndex] : BENGALI_DAY_NAMES[dayIndex];
}

/**
 * Format date with day name e.g. "21 আগস্ট, বৃহস্পতিবার"
 */
export function formatDateWithBengaliDay(dateStr: string, short = false): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const monthName = short ? BENGALI_MONTH_NAMES_SHORT[m - 1] : BENGALI_MONTH_NAMES[m - 1];
  const dayName = getBengaliDayName(dateStr, short);
  return `${d} ${monthName} (${dayName})`;
}

/**
 * Get today's date in YYYY-MM-DD format (local time)
 */
export function getTodayDateString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Get yesterday's date in YYYY-MM-DD format
 */
export function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
