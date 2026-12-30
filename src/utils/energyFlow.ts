import type { DaySummary, PlannedLoad, SystemSettings, SystemType } from '@/types';

export type HourFlow = {
  hourOfDay: number;
  label: string;
  solarKwh: number;
  loadKwh: number;
  selfKwh: number;
  chargeKwh: number;
  dischargeKwh: number;
  exportKwh: number;
  importKwh: number;
  curtailedKwh: number;
  unmetKwh: number;
  socPct: number;
};

export type EnergyFlow = {
  systemType: SystemType;
  hours: HourFlow[];
  batteryUsableKwh: number;
  solarTotal: number;
  loadTotal: number;
  selfTotal: number;
  chargeTotal: number;
  dischargeTotal: number;
  exportTotal: number;
  importTotal: number;
  curtailedTotal: number;
  unmetTotal: number;
  socStartPct: number;
  socEndPct: number;
  selfConsumptionPct: number;
  selfSufficiencyPct: number;
  /** Where the day's consumption came from, in kWh. */
  coverage: { solar: number; battery: number; grid: number; unmet: number };
  /** Where the day's solar production went, in kWh. */
  destination: { self: number; battery: number; grid: number; curtailed: number };
};

const round2 = (value: number): number => Number(value.toFixed(2));

const buildHourlyLoads = (
  day: DaySummary,
  baseLoadKw: number,
  plannedLoads: PlannedLoad[],
): number[] => {
  const loads = day.hours.map(() => baseLoadKw);
  plannedLoads.forEach((load) => {
    const end = load.startHourIndex + load.durationHours;
    day.hours.forEach((_, index) => {
      // Fractional durations only fill part of their last hour, matching the planner's coverage.
      if (index < load.startHourIndex || index >= end) {
        return;
      }
      loads[index] += load.powerKw * Math.min(1, end - index);
    });
  });
  return loads;
};

/**
 * Simulates one day of energy flows for the three wiring topologies.
 *
 * - offgrid: surplus charges the pack, anything left is curtailed; night load draws
 *   from the pack and whatever the pack cannot cover is unmet.
 * - gridtied: no battery at all; surplus is exported and every shortage is imported.
 * - hybrid: surplus charges the pack first, the remainder is exported; night load
 *   draws from the pack first, the remainder is imported.
 */
export const simulateEnergyFlow = (
  day: DaySummary | undefined,
  settings: SystemSettings,
  plannedLoads: PlannedLoad[],
): EnergyFlow | null => {
  if (!day || day.hours.length === 0) {
    return null;
  }

  const systemType = settings.systemType;
  const hasBattery = systemType !== 'gridtied';
  const usableKwh = hasBattery
    ? Math.max(0, settings.batteryCapacity * (settings.batteryDepthOfDischarge / 100))
    : 0;
  const oneWayEfficiency = Math.sqrt(Math.min(Math.max(settings.batteryEfficiency, 50), 100) / 100);
  const startSocKwh = usableKwh * (Math.min(Math.max(settings.batteryInitialSoc, 0), 100) / 100);

  const hourlyLoads = buildHourlyLoads(day, settings.baseLoadKw, plannedLoads);

  let socKwh = startSocKwh;
  const hours: HourFlow[] = day.hours.map((hour, index) => {
    const solarKwh = Math.max(0, hour.energy);
    const loadKwh = Math.max(0, hourlyLoads[index]);
    const selfKwh = Math.min(loadKwh, solarKwh);
    let surplusKwh = solarKwh - selfKwh;
    let remainingLoadKwh = loadKwh - selfKwh;

    let chargeKwh = 0;
    let dischargeKwh = 0;
    let exportKwh = 0;
    let importKwh = 0;
    let curtailedKwh = 0;
    let unmetKwh = 0;

    if (hasBattery) {
      const headroomKwh = Math.max(0, usableKwh - socKwh) / oneWayEfficiency;
      chargeKwh = Math.min(surplusKwh, headroomKwh);
      socKwh = Math.min(usableKwh, socKwh + chargeKwh * oneWayEfficiency);
      surplusKwh -= chargeKwh;

      const availableKwh = socKwh * oneWayEfficiency;
      dischargeKwh = Math.min(remainingLoadKwh, availableKwh);
      socKwh = Math.max(0, socKwh - dischargeKwh / oneWayEfficiency);
      remainingLoadKwh -= dischargeKwh;
    }

    if (systemType === 'offgrid') {
      curtailedKwh = surplusKwh;
      unmetKwh = remainingLoadKwh;
    } else if (systemType === 'gridtied') {
      exportKwh = surplusKwh;
      importKwh = remainingLoadKwh;
    } else {
      exportKwh = surplusKwh;
      importKwh = remainingLoadKwh;
    }

    return {
      hourOfDay: hour.hourOfDay,
      label: hour.label,
      solarKwh: round2(solarKwh),
      loadKwh: round2(loadKwh),
      selfKwh: round2(selfKwh),
      chargeKwh: round2(chargeKwh),
      dischargeKwh: round2(dischargeKwh),
      exportKwh: round2(exportKwh),
      importKwh: round2(importKwh),
      curtailedKwh: round2(curtailedKwh),
      unmetKwh: round2(unmetKwh),
      socPct: usableKwh > 0 ? Math.round((socKwh / usableKwh) * 100) : 0,
    };
  });

  const sum = (pick: (hour: HourFlow) => number): number =>
    round2(hours.reduce((total, hour) => total + pick(hour), 0));

  const solarTotal = sum((hour) => hour.solarKwh);
  const loadTotal = sum((hour) => hour.loadKwh);
  const selfTotal = sum((hour) => hour.selfKwh);
  const chargeTotal = sum((hour) => hour.chargeKwh);
  const dischargeTotal = sum((hour) => hour.dischargeKwh);
  const exportTotal = sum((hour) => hour.exportKwh);
  const importTotal = sum((hour) => hour.importKwh);
  const curtailedTotal = sum((hour) => hour.curtailedKwh);
  const unmetTotal = sum((hour) => hour.unmetKwh);
  const suppliedTotal = Math.max(loadTotal - importTotal - unmetTotal, 0);

  return {
    systemType,
    hours,
    batteryUsableKwh: round2(usableKwh),
    solarTotal,
    loadTotal,
    selfTotal,
    chargeTotal,
    dischargeTotal,
    exportTotal,
    importTotal,
    curtailedTotal,
    unmetTotal,
    socStartPct: usableKwh > 0 ? Math.round((startSocKwh / usableKwh) * 100) : 0,
    socEndPct: usableKwh > 0 ? Math.round((socKwh / usableKwh) * 100) : 0,
    selfConsumptionPct: solarTotal > 0 ? Math.round((selfTotal / solarTotal) * 100) : 0,
    selfSufficiencyPct: loadTotal > 0 ? Math.round((suppliedTotal / loadTotal) * 100) : 0,
    coverage: {
      solar: selfTotal,
      battery: dischargeTotal,
      grid: importTotal,
      unmet: unmetTotal,
    },
    destination: {
      self: selfTotal,
      battery: chargeTotal,
      grid: exportTotal,
      curtailed: curtailedTotal,
    },
  };
};
