import type { Translation } from '@/i18n';
import type { Appliance, DaySummary, LoadPresetId, LoadStatus, PlannedLoad } from '@/types';
import { applianceDesc, applianceName } from '@/utils/appliances';

export const LOAD_PRESETS: LoadPresetId[] = ['smart', 'noon', 'morning', 'evening', 'max'];

const maxStart = (day: DaySummary, duration: number): number =>
  Math.max(0, day.hours.length - Math.ceil(duration));

const indexOfHour = (day: DaySummary, hourOfDay: number): number => {
  const found = day.hours.findIndex((hour) => hour.hourOfDay === hourOfDay);
  return found >= 0 ? found : Math.min(Math.max(hourOfDay, 0), Math.max(day.hours.length - 1, 0));
};

const clampStart = (day: DaySummary, start: number, duration: number): number =>
  Math.min(Math.max(start, 0), maxStart(day, duration));

const coverageAt = (day: DaySummary, appliance: Appliance, start: number): number => {
  let covered = 0;
  const end = start + appliance.durationHours;
  for (let index = start; index < end; index += 1) {
    const hour = day.hours[index];
    if (!hour) {
      break;
    }
    const share = Math.min(1, end - index);
    covered += Math.min(appliance.powerKw, hour.surplus) * share;
  }
  return covered;
};

const bestStartForAppliance = (day: DaySummary, appliance: Appliance): number => {
  let bestStart = 0;
  let bestCoverage = -1;
  for (let start = 0; start <= maxStart(day, appliance.durationHours); start += 1) {
    const coverage = coverageAt(day, appliance, start);
    if (coverage > bestCoverage + 1e-6) {
      bestCoverage = coverage;
      bestStart = start;
    }
  }
  return bestStart;
};

export const bestStartFor = (day: DaySummary, appliance: Appliance): number =>
  bestStartForAppliance(day, appliance);

export const buildPresetStarts = (
  day: DaySummary,
  preset: LoadPresetId,
  appliances: Appliance[],
  smartStarts?: Partial<Record<string, number>>,
): Record<string, number> => {
  const starts: Record<string, number> = {};
  const peakIndex = day.hours.reduce((best, hour, index) => (hour.energy > day.hours[best].energy ? index : best), 0);

  appliances.forEach((appliance, order) => {
    let start: number;
    switch (preset) {
      case 'smart':
        start = smartStarts?.[appliance.id] ?? bestStartForAppliance(day, appliance);
        break;
      case 'morning': {
        const firstSun = day.hours.findIndex((hour) => hour.irradiance > 80);
        start = (firstSun >= 0 ? firstSun : indexOfHour(day, 7)) + order;
        break;
      }
      case 'noon':
        start = peakIndex - Math.floor(appliance.durationHours / 2) + order;
        break;
      case 'evening':
        start = indexOfHour(day, 16) + order;
        break;
      case 'max':
      default:
        start = bestStartForAppliance(day, appliance);
        break;
    }
    starts[appliance.id] = clampStart(day, start, appliance.durationHours);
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
  starts: Partial<Record<string, number>>,
  appliances: Appliance[],
  t: Translation,
): PlannedLoad[] => {
  if (!day || day.hours.length === 0) {
    return [];
  }

  const peakHourOfDay = day.hours.reduce((best, hour) => (hour.energy > best.energy ? hour : best), day.hours[0]).hourOfDay;

  return appliances.map((appliance, order) => {
    const windowHours = Math.max(1, Math.ceil(appliance.durationHours));
    const startIndex = clampStart(day, starts[appliance.id] ?? bestStartForAppliance(day, appliance), appliance.durationHours);
    const endIndex = Math.min(day.hours.length - 1, startIndex + windowHours);
    const requiredKwh = appliance.powerKw * appliance.durationHours;
    const coveredKwh = coverageAt(day, appliance, startIndex);
    const solarCoveragePct = Math.min(100, Math.round((coveredKwh / Math.max(requiredKwh, 0.1)) * 100));
    const gridKwh = Math.max(0, requiredKwh - coveredKwh);
    const startHour = day.hours[startIndex];
    const endHour = day.hours[endIndex];
    const activeHours = day.hours.slice(startIndex, startIndex + windowHours);
    const overlapPeak = activeHours.some((hour) => hour.hourOfDay === peakHourOfDay);
    const maxTemp = activeHours.length > 0 ? Math.max(...activeHours.map((hour) => hour.temperature)) : 0;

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
      reasons.push(t.loadReasonStagger(applianceName(appliances[order - 1], t)));
    }
    if (maxTemp >= 32 && startHour && startHour.hourOfDay <= 14) {
      reasons.push(t.loadReasonHeat(Math.round(maxTemp)));
    }
    if (startHour && startHour.hourOfDay >= 16) {
      reasons.push(t.loadReasonLate);
    }

    return {
      id: appliance.id,
      name: applianceName(appliance, t),
      desc: applianceDesc(appliance, t),
      kind: appliance.kind,
      powerKw: appliance.powerKw,
      durationHours: appliance.durationHours,
      startHourIndex: startIndex,
      endHourIndex: endIndex,
      startLabel: startHour?.label ?? '—',
      endLabel: endHour?.label ?? '—',
      requiredKwh: Number(requiredKwh.toFixed(2)),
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

export const hourOptionsFor = (day: DaySummary, durationHours: number): Array<{ index: number; label: string }> =>
  day.hours.slice(0, maxStart(day, durationHours) + 1).map((hour, index) => ({ index, label: hour.label }));
