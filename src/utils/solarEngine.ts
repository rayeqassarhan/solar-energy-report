import { formatDate, formatHour, formatHourCompact, formatTime, formatWeekdayShort } from '@/i18n';
import type { Translation } from '@/i18n';
import type {
  Appliance,
  ApplianceKind,
  CloudImpactLevel,
  DaySummary,
  ForecastAlert,
  ForecastResponse,
  ForecastSnapshot,
  HourPoint,
  Language,
  LoadRecommendation,
  SystemSettings,
  SystemType,
} from '@/types';
import { applianceName } from '@/utils/appliances';

export const SETTINGS_KEY = 'solar-report-settings-v2';
export const SNAPSHOT_KEY = 'solar-report-last-forecast-v1';
export const LANG_KEY = 'solar-report-lang-v1';
export const WATERMARK_TEXT = 'the owner Rayeq assarhan';

export const APPLIANCE_KINDS: ApplianceKind[] = [
  'washer',
  'dishwasher',
  'water_heater',
  'ev_charger',
  'ac',
  'fridge',
  'oven',
  'pump',
  'other',
];

export const DEFAULT_APPLIANCES: Appliance[] = [
  { id: 'washer', powerKw: 1.5, durationHours: 2, kind: 'washer' },
  { id: 'dishwasher', powerKw: 1.8, durationHours: 2, kind: 'dishwasher' },
  { id: 'water_heater', powerKw: 2.0, durationHours: 1, kind: 'water_heater' },
  { id: 'ev_charger', powerKw: 3.5, durationHours: 3, kind: 'ev_charger' },
];

export const MAX_APPLIANCES = 12;
export const MAX_APPLIANCE_POWER_KW = 20;
export const MAX_APPLIANCE_HOURS = 12;

export const DEFAULT_SETTINGS: SystemSettings = {
  locationName: 'المفرق، الأردن',
  latitude: 32.3427,
  longitude: 36.2088,
  panelCount: 12,
  panelWattage: 600,
  batteryCapacity: 32,
  baseLoadKw: 0.65,
  tilt: 30,
  azimuth: 0,
  performanceRatio: 82,
  temperatureCoefficient: 0.4,
  systemType: 'hybrid',
  batteryDepthOfDischarge: 90,
  batteryEfficiency: 90,
  batteryInitialSoc: 30,
  appliances: DEFAULT_APPLIANCES,
};

const SYSTEM_TYPES: SystemType[] = ['offgrid', 'gridtied', 'hybrid'];

export const isSystemType = (value: unknown): value is SystemType =>
  typeof value === 'string' && (SYSTEM_TYPES as string[]).includes(value);

const isApplianceKind = (value: unknown): value is ApplianceKind =>
  typeof value === 'string' && (APPLIANCE_KINDS as string[]).includes(value);

const clampNumber = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

const normalizeAppliance = (value: unknown, index: number): Appliance | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const raw = value as Partial<Appliance>;
  const powerKw = Number(raw.powerKw);
  const durationHours = Number(raw.durationHours);
  if (!Number.isFinite(powerKw) || powerKw <= 0) {
    return null;
  }
  const label = typeof raw.name === 'string' ? raw.name.trim().slice(0, 40) : '';
  const fallbackKind = DEFAULT_APPLIANCES[index % DEFAULT_APPLIANCES.length].kind;
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 60) : `appliance-${index}`,
    ...(label ? { name: label } : {}),
    powerKw: Number(clampNumber(powerKw, 0.05, MAX_APPLIANCE_POWER_KW).toFixed(2)),
    durationHours: Number(clampNumber(Number.isFinite(durationHours) ? durationHours : 1, 0.5, MAX_APPLIANCE_HOURS).toFixed(2)),
    kind: isApplianceKind(raw.kind) ? raw.kind : fallbackKind,
    ...(raw.essential === true ? { essential: true } : {}),
  };
};

export const normalizeAppliances = (value: unknown): Appliance[] => {
  if (!Array.isArray(value)) {
    return DEFAULT_APPLIANCES;
  }
  const seen = new Set<string>();
  const normalized: Appliance[] = [];
  value.forEach((item, index) => {
    const appliance = normalizeAppliance(item, index);
    if (!appliance || seen.has(appliance.id)) {
      return;
    }
    seen.add(appliance.id);
    normalized.push(appliance);
  });
  return normalized.slice(0, MAX_APPLIANCES);
};

export const getNumber = (value: number | null | undefined, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

export const isForecastResponse = (value: unknown): value is ForecastResponse => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const response = value as {
    hourly?: { time?: unknown; temperature_2m?: unknown };
    daily?: { time?: unknown; sunrise?: unknown; sunset?: unknown; temperature_2m_max?: unknown; temperature_2m_min?: unknown };
  };
  return Array.isArray(response.hourly?.time)
    && Array.isArray(response.hourly?.temperature_2m)
    && Array.isArray(response.daily?.time)
    && Array.isArray(response.daily?.sunrise)
    && Array.isArray(response.daily?.sunset)
    && Array.isArray(response.daily?.temperature_2m_max)
    && Array.isArray(response.daily?.temperature_2m_min);
};

const isValidAppliance = (value: unknown): value is Appliance => {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const appliance = value as Partial<Appliance>;
  return typeof appliance.id === 'string' && appliance.id.length > 0
    && (appliance.name === undefined || typeof appliance.name === 'string')
    && typeof appliance.powerKw === 'number' && appliance.powerKw > 0 && appliance.powerKw <= MAX_APPLIANCE_POWER_KW
    && typeof appliance.durationHours === 'number' && appliance.durationHours > 0 && appliance.durationHours <= MAX_APPLIANCE_HOURS
    && isApplianceKind(appliance.kind)
    && (appliance.essential === undefined || typeof appliance.essential === 'boolean');
};

export const isValidSettings = (value: unknown): value is SystemSettings => {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const settings = value as Partial<SystemSettings>;
  return typeof settings.locationName === 'string'
    && typeof settings.latitude === 'number' && settings.latitude >= -90 && settings.latitude <= 90
    && typeof settings.longitude === 'number' && settings.longitude >= -180 && settings.longitude <= 180
    && typeof settings.panelCount === 'number' && settings.panelCount >= 1
    && typeof settings.panelWattage === 'number' && settings.panelWattage > 0
    && typeof settings.batteryCapacity === 'number' && settings.batteryCapacity >= 0
    && typeof settings.baseLoadKw === 'number' && settings.baseLoadKw >= 0 && settings.baseLoadKw <= 15
    && typeof settings.tilt === 'number' && settings.tilt >= 0 && settings.tilt <= 90
    && typeof settings.azimuth === 'number' && settings.azimuth >= -180 && settings.azimuth <= 180
    && typeof settings.performanceRatio === 'number' && settings.performanceRatio > 0 && settings.performanceRatio <= 100
    && typeof settings.temperatureCoefficient === 'number' && settings.temperatureCoefficient >= 0 && settings.temperatureCoefficient <= 2
    && isSystemType(settings.systemType)
    && typeof settings.batteryDepthOfDischarge === 'number' && settings.batteryDepthOfDischarge >= 10 && settings.batteryDepthOfDischarge <= 100
    && typeof settings.batteryEfficiency === 'number' && settings.batteryEfficiency >= 50 && settings.batteryEfficiency <= 100
    && typeof settings.batteryInitialSoc === 'number' && settings.batteryInitialSoc >= 0 && settings.batteryInitialSoc <= 100
    && Array.isArray(settings.appliances)
    && settings.appliances.length > 0
    && settings.appliances.length <= MAX_APPLIANCES
    && settings.appliances.every(isValidAppliance);
};

/**
 * Clamps every numeric field into its valid range so a typo in the settings modal
 * cannot leave the app with an unusable configuration.
 */
export const sanitizeSettings = (settings: SystemSettings): SystemSettings => {
  const num = (value: number, fallback: number, min: number, max: number): number =>
    Number.isFinite(value) ? Number(clampNumber(value, min, max).toFixed(2)) : fallback;
  return {
    ...settings,
    latitude: num(settings.latitude, DEFAULT_SETTINGS.latitude, -90, 90),
    longitude: num(settings.longitude, DEFAULT_SETTINGS.longitude, -180, 180),
    panelCount: Math.round(num(settings.panelCount, DEFAULT_SETTINGS.panelCount, 1, 400)),
    panelWattage: num(settings.panelWattage, DEFAULT_SETTINGS.panelWattage, 50, 1000),
    batteryCapacity: num(settings.batteryCapacity, DEFAULT_SETTINGS.batteryCapacity, 0, 500),
    baseLoadKw: num(settings.baseLoadKw, DEFAULT_SETTINGS.baseLoadKw, 0, 15),
    tilt: num(settings.tilt, DEFAULT_SETTINGS.tilt, 0, 90),
    azimuth: num(settings.azimuth, DEFAULT_SETTINGS.azimuth, -180, 180),
    performanceRatio: num(settings.performanceRatio, DEFAULT_SETTINGS.performanceRatio, 1, 100),
    temperatureCoefficient: num(settings.temperatureCoefficient, DEFAULT_SETTINGS.temperatureCoefficient, 0, 2),
    systemType: isSystemType(settings.systemType) ? settings.systemType : DEFAULT_SETTINGS.systemType,
    batteryDepthOfDischarge: num(settings.batteryDepthOfDischarge, DEFAULT_SETTINGS.batteryDepthOfDischarge, 10, 100),
    batteryEfficiency: num(settings.batteryEfficiency, DEFAULT_SETTINGS.batteryEfficiency, 50, 100),
    batteryInitialSoc: num(settings.batteryInitialSoc, DEFAULT_SETTINGS.batteryInitialSoc, 0, 100),
    appliances: normalizeAppliances(settings.appliances),
  };
};

export const readStoredSettings = (): SystemSettings => {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<SystemSettings>;
    // Stored settings predate system types and editable appliances, so fill the gaps.
    const normalized: SystemSettings = {
      ...DEFAULT_SETTINGS,
      ...parsed,
      baseLoadKw: typeof parsed.baseLoadKw === 'number' && Number.isFinite(parsed.baseLoadKw)
        ? parsed.baseLoadKw
        : DEFAULT_SETTINGS.baseLoadKw,
      systemType: isSystemType(parsed.systemType) ? parsed.systemType : DEFAULT_SETTINGS.systemType,
      batteryDepthOfDischarge: Number.isFinite(parsed.batteryDepthOfDischarge)
        ? Number(parsed.batteryDepthOfDischarge)
        : DEFAULT_SETTINGS.batteryDepthOfDischarge,
      batteryEfficiency: Number.isFinite(parsed.batteryEfficiency)
        ? Number(parsed.batteryEfficiency)
        : DEFAULT_SETTINGS.batteryEfficiency,
      batteryInitialSoc: Number.isFinite(parsed.batteryInitialSoc)
        ? Number(parsed.batteryInitialSoc)
        : DEFAULT_SETTINGS.batteryInitialSoc,
      appliances: normalizeAppliances(parsed.appliances),
    };
    return isValidSettings(normalized) ? normalized : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const readStoredLanguage = (): Language => {
  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored === 'en' || stored === 'ar') {
      return stored;
    }
    return 'ar';
  } catch {
    return 'ar';
  }
};

export const readStoredSnapshot = (): ForecastSnapshot | null => {
  try {
    const raw = localStorage.getItem(SNAPSHOT_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as ForecastSnapshot;
    if (!parsed || typeof parsed !== 'object' || !parsed.dailyEnergy) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const saveForecastSnapshot = (settings: SystemSettings, summaries: DaySummary[]): void => {
  try {
    const dailyEnergy: Record<string, number> = {};
    summaries.forEach((day) => {
      dailyEnergy[day.date] = Number(day.energy.toFixed(2));
    });
    const snapshot: ForecastSnapshot = {
      savedAt: new Date().toISOString(),
      latitude: Number(settings.latitude.toFixed(3)),
      longitude: Number(settings.longitude.toFixed(3)),
      dailyEnergy,
    };
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage quota errors
  }
};

/** Nominal cell temperature at 800 W/m² and 20 °C ambient (standard panel rating). */
export const NOCT_C = 45;

/** Panels run ~25 °C above ambient in full sun, so the cells are what lose efficiency. */
export const cellTemperatureC = (ambientC: number, irradiance: number): number =>
  ambientC + ((NOCT_C - 20) / 800) * Math.max(irradiance, 0);

export const temperatureFactor = (ambientC: number, irradiance: number, settings: SystemSettings): number =>
  Math.max(0.75, 1 - Math.max(cellTemperatureC(ambientC, irradiance) - 25, 0) * (settings.temperatureCoefficient / 100));

export const calculateHourlyEnergy = (irradiance: number, temperature: number, settings: SystemSettings): number => {
  const systemKwp = (settings.panelCount * settings.panelWattage) / 1000;
  return systemKwp * (irradiance / 1000) * (settings.performanceRatio / 100) * temperatureFactor(temperature, irradiance, settings);
};

const getCloudImpactLevel = (avgCloudCover: number): CloudImpactLevel => {
  if (avgCloudCover < 30) {
    return 'optimal';
  }
  if (avgCloudCover < 65) {
    return 'moderate';
  }
  return 'heavy';
};

const getErrorMarginPct = (avgCloudCover: number, rainProbability: number, dayIndex: number): number => {
  const base = 7 + dayIndex * 0.9;
  const cloudFactor = (avgCloudCover / 100) * 8;
  const rainFactor = (rainProbability / 100) * 5;
  return Math.min(25, Math.max(8, Math.round(base + cloudFactor + rainFactor)));
};

export const buildSummaries = (forecast: ForecastResponse, settings: SystemSettings, lang: Language): DaySummary[] => {
  const hoursByDay = new Map<string, HourPoint[]>();

  forecast.hourly.time.forEach((time: string, index: number) => {
    const date = time.slice(0, 10);
    const hourOfDay = Number(time.slice(11, 13));
    const temperature = getNumber(forecast.hourly.temperature_2m[index]);
    const irradiance = getNumber(forecast.hourly.global_tilted_irradiance?.[index]);
    const cloudCover = Math.min(100, Math.max(0, getNumber(forecast.hourly.cloud_cover?.[index])));
    const energy = calculateHourlyEnergy(irradiance, temperature, settings);
    const surplus = Math.max(0, energy - settings.baseLoadKw);

    const hourPoint: HourPoint = {
      time,
      hourOfDay,
      label: formatHour(time, lang),
      shortLabel: formatHourCompact(time, lang),
      temperature,
      irradiance,
      cloudCover,
      energy,
      surplus,
      rainProbability: getNumber(forecast.hourly.precipitation_probability?.[index]),
      windSpeed: getNumber(forecast.hourly.wind_speed_10m?.[index]),
    };

    const currentHours = hoursByDay.get(date) ?? [];
    currentHours.push(hourPoint);
    hoursByDay.set(date, currentHours);
  });

  return forecast.daily.time.map((date: string, index: number) => {
    const hours = hoursByDay.get(date) ?? [];
    const daytimeHours = hours.filter((hour) => hour.hourOfDay >= 7 && hour.hourOfDay <= 17);
    const effectiveSolarHours = hours.filter((hour) => hour.irradiance > 40);
    const sampleHours = effectiveSolarHours.length > 0 ? effectiveSolarHours : daytimeHours;

    const avgCloudCover = sampleHours.length > 0
      ? sampleHours.reduce((sum, h) => sum + h.cloudCover, 0) / sampleHours.length
      : 0;
    const avgIrradiance = sampleHours.length > 0
      ? sampleHours.reduce((sum, h) => sum + h.irradiance, 0) / sampleHours.length
      : 0;
    const peakIrradiance = hours.reduce((max, h) => Math.max(max, h.irradiance), 0);

    const peakPoint = hours.reduce<HourPoint | undefined>(
      (best, h) => (!best || h.energy > best.energy ? h : best),
      undefined,
    );

    const maxTemperature = getNumber(forecast.daily.temperature_2m_max[index]);
    const rainProbability = getNumber(forecast.daily.precipitation_probability_max?.[index]);
    const temperatureLoss = hours.reduce((total, hour) => total + hour.energy * (1 - temperatureFactor(hour.temperature, hour.irradiance, settings)), 0);
    const temperatureLossPct = hours.reduce((total, hour) => total + hour.energy, 0) > 0
      ? (temperatureLoss / hours.reduce((total, hour) => total + hour.energy, 0)) * 100
      : 0;
    const tempDeratingPct = Math.round(Math.min(25, Math.max(0, temperatureLossPct)));
    const energy = hours.reduce((total, hour) => total + hour.energy, 0);
    const surplusTotal = hours.reduce((total, hour) => total + hour.surplus, 0);

    return {
      date,
      label: formatDate(date, 'long', lang),
      shortLabel: formatDate(date, 'short', lang),
      weekdayShort: formatWeekdayShort(date, lang),
      maxTemperature,
      minTemperature: getNumber(forecast.daily.temperature_2m_min[index]),
      sunrise: formatTime(forecast.daily.sunrise[index], lang),
      sunset: formatTime(forecast.daily.sunset[index], lang),
      rainProbability,
      windSpeed: getNumber(forecast.daily.wind_speed_10m_max?.[index]),
      energy,
      peakHour: peakPoint?.label ?? '—',
      peakEnergy: peakPoint?.energy ?? 0,
      avgCloudCover: Math.round(avgCloudCover),
      avgIrradiance: Math.round(avgIrradiance),
      peakIrradiance: Math.round(peakIrradiance),
      tempDeratingPct,
      cloudImpactLevel: getCloudImpactLevel(avgCloudCover),
      errorMarginPct: getErrorMarginPct(avgCloudCover, rainProbability, index),
      surplusTotal,
      hours,
    };
  });
};

export const findBestDay = (summaries: DaySummary[]): DaySummary | undefined => {
  if (summaries.length === 0) {
    return undefined;
  }
  return summaries.reduce((best, day) => (day.energy > best.energy ? day : best), summaries[0]);
};

export const computeLoadRecommendations = (
  selectedDay: DaySummary | undefined,
  summaries: DaySummary[],
  settings: SystemSettings,
  t: Translation,
): {
  mood: 'optimal' | 'balanced' | 'weak';
  bestAlternative?: DaySummary;
  bestAlternativeGainPct: number;
  items: LoadRecommendation[];
} => {
  if (!selectedDay || selectedDay.hours.length === 0) {
    return { mood: 'weak', bestAlternativeGainPct: 0, items: [] };
  }

  const systemKwp = Math.max(1, (settings.panelCount * settings.panelWattage) / 1000);
  const fullSunHoursEquivalent = selectedDay.energy / systemKwp;
  const bestDay = findBestDay(summaries);
  const bestAlternative = bestDay && bestDay.date !== selectedDay.date && bestDay.energy > selectedDay.energy * 1.15
    ? bestDay
    : undefined;
  const bestAlternativeGainPct = bestAlternative
    ? Math.round(((bestAlternative.energy - selectedDay.energy) / Math.max(selectedDay.energy, 0.5)) * 100)
    : 0;

  let mood: 'optimal' | 'balanced' | 'weak' = 'balanced';
  if (fullSunHoursEquivalent >= 4.0 && selectedDay.surplusTotal >= 12) {
    mood = 'optimal';
  } else if (fullSunHoursEquivalent < 2.5 || selectedDay.surplusTotal < 6) {
    mood = 'weak';
  }

  // Reserve a small mutable copy of hourly surplus so heavy loads gently stagger
  // instead of all recommending the exact same peak hour.
  const remainingSurplus = selectedDay.hours.map((hour) => hour.surplus);
  const totalHours = selectedDay.hours.length;

  const appliances = settings.appliances.length > 0 ? settings.appliances : DEFAULT_APPLIANCES;
  const items: LoadRecommendation[] = appliances.map((spec) => {
    const duration = Math.min(spec.durationHours, totalHours);
    const requiredKwh = spec.powerKw * spec.durationHours;

    let bestStart = 10;
    let bestScore = -1;
    let bestCoveredKwh = 0;

    for (let start = 0; start <= totalHours - duration; start += 1) {
      // Score primarily by how much remaining surplus covers the appliance's kW draw per hour
      let coveredKwh = 0;
      let rawSurplusSum = 0;
      for (let offset = 0; offset < duration; offset += 1) {
        const idx = start + offset;
        const available = remainingSurplus[idx] ?? 0;
        coveredKwh += Math.min(spec.powerKw, available);
        rawSurplusSum += selectedDay.hours[idx]?.surplus ?? 0;
      }
      // Small tiebreaker preferring true solar hours
      const score = coveredKwh * 1.15 + rawSurplusSum * 0.08;
      if (score > bestScore) {
        bestScore = score;
        bestStart = start;
        bestCoveredKwh = coveredKwh;
      }
    }

    // Reserve fraction of surplus to avoid piling every appliance into the same slot
    for (let offset = 0; offset < duration; offset += 1) {
      const idx = bestStart + offset;
      remainingSurplus[idx] = Math.max(0, (remainingSurplus[idx] ?? 0) - Math.min(spec.powerKw * 0.65, remainingSurplus[idx] ?? 0));
    }

    const solarCoveragePct = Math.min(100, Math.round((bestCoveredKwh / Math.max(requiredKwh, 0.1)) * 100));
    const gridOrBatteryNeededKwh = Math.max(0, requiredKwh - bestCoveredKwh);

    let status: LoadRecommendation['status'] = 'partial';
    if (solarCoveragePct >= 75) {
      status = 'optimal';
    } else if (solarCoveragePct < 38 || mood === 'weak') {
      status = 'defer';
    }

    const startHour = selectedDay.hours[bestStart];
    const endHourIndex = Math.min(totalHours - 1, bestStart + duration);
    const endHour = selectedDay.hours[endHourIndex];

    return {
      id: spec.id,
      name: applianceName(spec, t),
      kind: spec.kind,
      powerKw: spec.powerKw,
      durationHours: spec.durationHours,
      requiredKwh,
      status,
      startLabel: startHour?.label ?? '—',
      endLabel: endHour?.label ?? '—',
      startHourIndex: bestStart,
      solarCoveragePct,
      estimatedSurplusKwh: Number(bestCoveredKwh.toFixed(1)),
      gridOrBatteryNeededKwh: Number(gridOrBatteryNeededKwh.toFixed(1)),
      deferToDate: status === 'defer' ? bestAlternative?.date : undefined,
      deferToLabel: status === 'defer' ? bestAlternative?.shortLabel : undefined,
      deferGainPct: status === 'defer' ? bestAlternativeGainPct : undefined,
    };
  });

  return { mood, bestAlternative, bestAlternativeGainPct, items };
};

export const detectForecastAlerts = (
  selectedDay: DaySummary | undefined,
  summaries: DaySummary[],
  previousSnapshot: ForecastSnapshot | null,
  settings: SystemSettings,
): ForecastAlert[] => {
  const alerts: ForecastAlert[] = [];
  if (!selectedDay || summaries.length === 0) {
    return alerts;
  }

  // 1. Compare with previous saved forecast snapshot at same location (~5km tolerance)
  if (
    previousSnapshot
    && Math.abs(previousSnapshot.latitude - settings.latitude) < 0.05
    && Math.abs(previousSnapshot.longitude - settings.longitude) < 0.05
  ) {
    const prevEnergy = previousSnapshot.dailyEnergy[selectedDay.date];
    if (typeof prevEnergy === 'number' && prevEnergy > 1) {
      const deltaPct = Math.round(((selectedDay.energy - prevEnergy) / prevEnergy) * 100);
      if (Math.abs(deltaPct) >= 18) {
        alerts.push({
          id: `shift-${selectedDay.date}`,
          kind: 'snapshot_shift',
          severity: deltaPct < -20 ? 'high' : 'medium',
          deltaPct,
          date: selectedDay.date,
        });
      }
    }
  }

  // 2. Sharp day-over-day drop for selected day (or next day)
  const selectedIndex = summaries.findIndex((day) => day.date === selectedDay.date);
  if (selectedIndex > 0) {
    const prevDay = summaries[selectedIndex - 1];
    if (prevDay && prevDay.energy > 1) {
      const dropPct = Math.round(((selectedDay.energy - prevDay.energy) / prevDay.energy) * 100);
      if (dropPct <= -22) {
        alerts.push({
          id: `drop-${selectedDay.date}`,
          kind: 'day_drop',
          severity: dropPct <= -35 ? 'high' : 'medium',
          deltaPct: dropPct,
          date: selectedDay.date,
        });
      }
    }
  } else if (summaries.length > 1) {
    const tomorrow = summaries[1];
    if (selectedDay.energy > 1 && tomorrow.energy < selectedDay.energy * 0.72) {
      const dropPct = Math.round(((tomorrow.energy - selectedDay.energy) / selectedDay.energy) * 100);
      alerts.push({
        id: `drop-${tomorrow.date}`,
        kind: 'day_drop',
        severity: dropPct <= -40 ? 'high' : 'medium',
        deltaPct: dropPct,
        date: tomorrow.date,
      });
    }
  }

  // 3. Rapid midday cloud/irradiance swing inside selected day
  const daylightHours = selectedDay.hours.filter((hour) => hour.hourOfDay >= 8 && hour.hourOfDay <= 16);
  let maxCloudJump = 0;
  let jumpHour: HourPoint | undefined;
  for (let i = 1; i < daylightHours.length; i += 1) {
    const prev = daylightHours[i - 1];
    const curr = daylightHours[i];
    const jump = Math.abs(curr.cloudCover - prev.cloudCover);
    if (jump > maxCloudJump) {
      maxCloudJump = jump;
      jumpHour = curr;
    }
  }
  if (maxCloudJump >= 38 && jumpHour) {
    alerts.push({
      id: `cloud-swing-${selectedDay.date}`,
      kind: 'cloud_swing',
      severity: maxCloudJump >= 60 ? 'high' : 'medium',
      value: Math.round(maxCloudJump),
      timeLabel: jumpHour.label,
      date: selectedDay.date,
    });
  }

  // 4. Severe rain / wind risk
  if (selectedDay.rainProbability >= 50 || selectedDay.windSpeed >= 45) {
    alerts.push({
      id: `weather-${selectedDay.date}`,
      kind: 'weather_risk',
      severity: selectedDay.rainProbability >= 70 || selectedDay.windSpeed >= 60 ? 'high' : 'medium',
      value: Math.round(Math.max(selectedDay.rainProbability, selectedDay.windSpeed)),
      date: selectedDay.date,
    });
  }

  // 5. High temperature efficiency loss
  if (selectedDay.maxTemperature >= 38 && selectedDay.tempDeratingPct >= 5) {
    alerts.push({
      id: `heat-${selectedDay.date}`,
      kind: 'heat_derating',
      severity: 'info',
      value: Math.round(selectedDay.maxTemperature),
      date: selectedDay.date,
    });
  }

  return alerts;
};
