import type { Translation } from '@/i18n';
import type { ApplianceId, DaySummary, LoadPresetId, LoadStatus, PlannedLoad } from '@/types';
import { APPLIANCE_SPECS } from '@/utils/solarEngine';

export const LOAD_ORDER: ApplianceId[] = ['washer', 'dishwasher', 'water_heater', 'ev_charger'];
export const LOAD_PRESETS: LoadPresetId[] = ['smart', 'noon', 'morning', 'evening', 'max'];

type ApplianceSpec = (typeof APPLIANCE_SPECS)[number];

const specFor = (id: ApplianceId): ApplianceSpec =>
  APPLIANCE_SPECS.find((spec) => spec.id === id) ?? APPLIANCE_SPECS[0];

const maxStart = (day: DaySummary, duration: number): number => Math.max(0, day.hours.length - duration);

const indexOfHour = (day: DaySummary, hourOfDay: number): number => {
  const found = day.hours.findIndex((hour) => hour.hourOfDay === hourOfDay);
  return found >= 0 ? found : Math.min(Math.max(hourOfDay, 0), Math.max(day.hours.length - 1, 0));
};

const clampStart = (day: DaySummary, start: number, duration: number): number =>
  Math.min(Math.max(start, 0), maxStart(day, duration));

const coverageAt = (day: DaySummary, spec: ApplianceSpec, start: number): number => {
  let covered = 0;
  for (let offset = 0; offset < spec.durationHours; offset += 1) {
    const hour = day.hours[start + offset];
    if (!hour) {
      break;
    }
    covered += Math.min(spec.powerKw, hour.surplus);
  }
  return covered;
};

const bestStartForSpec = (day: DaySummary, spec: ApplianceSpec): number => {
  let bestStart = 0;
  let bestCoverage = -1;
  for (let start = 0; start <= maxStart(day, spec.durationHours); start += 1) {
    const coverage = coverageAt(day, spec, start);
    if (coverage > bestCoverage + 1e-6) {
      bestCoverage = coverage;
      bestStart = start;
    }
  }
  return bestStart;
};

export const bestStartFor = (day: DaySummary, id: ApplianceId): number =>
  bestStartForSpec(day, specFor(id));

export const buildPresetStarts = (
  day: DaySummary,
  preset: LoadPresetId,
  smartStarts?: Partial<Record<ApplianceId, number>>,
): Record<ApplianceId, number> => {
  const starts = {} as Record<ApplianceId, number>;
  const peakIndex = day.hours.reduce((best, hour, index) => (hour.energy > day.hours[best].energy ? index : best), 0);

  LOAD_ORDER.forEach((id, order) => {
    const spec = specFor(id);
    let start: number;
    switch (preset) {
      case 'smart':
        start = smartStarts?.[id] ?? bestStartForSpec(day, spec);
        break;
      case 'morning': {
        const firstSun = day.hours.findIndex((hour) => hour.irradiance > 80);
        start = (firstSun >= 0 ? firstSun : indexOfHour(day, 7)) + order;
        break;
      }
      case 'noon':
        start = peakIndex - Math.floor(spec.durationHours / 2) + order;
        break;
      case 'evening':
        start = indexOfHour(day, 16) + order;
        break;
      case 'max':
      default:
        start = bestStartForSpec(day, spec);
        break;
    }
    starts[id] = clampStart(day, start, spec.durationHours);
  });

  return starts;
};

const statusFor = (coveragePct: number): LoadStatus => {
  if (coveragePct >= 75) {
    return 'optimal';
  }
  return coveragePct >= 38 ? 'partial' : 'defer';
};

export const buildPlannedLoads = (
  day: DaySummary | undefined,
  starts: Partial<Record<ApplianceId, number>>,
  t: Translation,
): PlannedLoad[] => {
  if (!day || day.hours.length === 0) {
    return [];
  }

  const peakHourOfDay = day.hours.reduce((best, hour) => (hour.energy > best.energy ? hour : best), day.hours[0]).hourOfDay;

  return LOAD_ORDER.map((id, order) => {
    const spec = specFor(id);
    const startIndex = clampStart(day, starts[id] ?? bestStartForSpec(day, spec), spec.durationHours);
    const endIndex = Math.min(day.hours.length - 1, startIndex + spec.durationHours);
    const requiredKwh = spec.powerKw * spec.durationHours;
    const coveredKwh = coverageAt(day, spec, startIndex);
    const solarCoveragePct = Math.min(100, Math.round((coveredKwh / Math.max(requiredKwh, 0.1)) * 100));
    const gridKwh = Math.max(0, requiredKwh - coveredKwh);
    const startHour = day.hours[startIndex];
    const endHour = day.hours[endIndex];
    const windowHours = day.hours.slice(startIndex, startIndex + spec.durationHours);
    const overlapPeak = windowHours.some((hour) => hour.hourOfDay === peakHourOfDay);
    const maxTemp = Math.max(...windowHours.map((hour) => hour.temperature));

    const reasons: string[] = [];
    if (solarCoveragePct >= 90) {
      reasons.push(t.loadReasonFullSolar);
    } else if (solarCoveragePct >= 55) {
      reasons.push(t.loadReasonPartialSolar(gridKwh.toFixed(1)));
    } else {
      reasons.push(t.loadReasonLowSurplus(gridKwh.toFixed(1)));
    }
    if (overlapPeak) {
      reasons.push(t.loadReasonPeak(day.peakHour));
    }
    if (order > 0) {
      reasons.push(t.loadReasonStagger(t.appliances[LOAD_ORDER[order - 1]].name));
    }
    if (maxTemp >= 32 && startHour && startHour.hourOfDay <= 14) {
      reasons.push(t.loadReasonHeat(Math.round(maxTemp)));
    }
    if (startHour && startHour.hourOfDay >= 16) {
      reasons.push(t.loadReasonLate);
    }

    return {
      id,
      powerKw: spec.powerKw,
      durationHours: spec.durationHours,
      startHourIndex: startIndex,
      endHourIndex: endIndex,
      startLabel: startHour?.label ?? '—',
      endLabel: endHour?.label ?? '—',
      requiredKwh,
      coveredKwh: Number(coveredKwh.toFixed(2)),
      gridKwh: Number(gridKwh.toFixed(2)),
      solarCoveragePct,
      status: statusFor(solarCoveragePct),
      overlapPeak,
      reasons: reasons.slice(0, 3),
    };
  });
};

export const summarizePlan = (loads: PlannedLoad[]): {
  totalKwh: number;
  coveredKwh: number;
  gridKwh: number;
  coveragePct: number;
} => {
  const totalKwh = loads.reduce((sum, load) => sum + load.requiredKwh, 0);
  const coveredKwh = loads.reduce((sum, load) => sum + load.coveredKwh, 0);
  const gridKwh = loads.reduce((sum, load) => sum + load.gridKwh, 0);
  return {
    totalKwh: Number(totalKwh.toFixed(1)),
    coveredKwh: Number(coveredKwh.toFixed(1)),
    gridKwh: Number(gridKwh.toFixed(1)),
    coveragePct: totalKwh > 0 ? Math.round((coveredKwh / totalKwh) * 100) : 0,
  };
};

export const hourOptionsFor = (day: DaySummary, id: ApplianceId): Array<{ index: number; label: string }> => {
  const duration = specFor(id).durationHours;
  return day.hours.slice(0, maxStart(day, duration) + 1).map((hour, index) => ({ index, label: hour.label }));
};
