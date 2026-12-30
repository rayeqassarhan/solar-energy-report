export type Language = 'ar' | 'en';

export type ForecastResponse = {
  timezone: string;
  hourly: {
    time: string[];
    temperature_2m: number[];
    global_tilted_irradiance?: Array<number | null>;
    precipitation_probability?: Array<number | null>;
    wind_speed_10m?: Array<number | null>;
    cloud_cover?: Array<number | null>;
  };
  daily: {
    time: string[];
    sunrise: string[];
    sunset: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max?: Array<number | null>;
    wind_speed_10m_max?: Array<number | null>;
  };
};

export type HourPoint = {
  time: string;
  hourOfDay: number;
  label: string;
  shortLabel: string;
  temperature: number;
  irradiance: number;
  cloudCover: number;
  energy: number;
  surplus: number;
  rainProbability: number;
  windSpeed: number;
};

export type CloudImpactLevel = 'optimal' | 'moderate' | 'heavy';

export type DaySummary = {
  date: string;
  label: string;
  shortLabel: string;
  weekdayShort: string;
  maxTemperature: number;
  minTemperature: number;
  sunrise: string;
  sunset: string;
  rainProbability: number;
  windSpeed: number;
  energy: number;
  peakHour: string;
  peakEnergy: number;
  avgCloudCover: number;
  avgIrradiance: number;
  peakIrradiance: number;
  tempDeratingPct: number;
  cloudImpactLevel: CloudImpactLevel;
  errorMarginPct: number;
  surplusTotal: number;
  hours: HourPoint[];
};

export type SystemType = 'offgrid' | 'gridtied' | 'hybrid';

export type ApplianceKind =
  | 'washer'
  | 'dishwasher'
  | 'water_heater'
  | 'ev_charger'
  | 'ac'
  | 'fridge'
  | 'oven'
  | 'pump'
  | 'other';

export type Appliance = {
  id: string;
  /** Custom label; falls back to the localized kind name when empty. */
  name?: string;
  powerKw: number;
  durationHours: number;
  kind: ApplianceKind;
  /** Kept powered by the emergency simulator instead of being shed first. */
  essential?: boolean;
};

export type SystemSettings = {
  locationName: string;
  latitude: number;
  longitude: number;
  panelCount: number;
  panelWattage: number;
  batteryCapacity: number;
  baseLoadKw: number;
  tilt: number;
  azimuth: number;
  performanceRatio: number;
  temperatureCoefficient: number;
  systemType: SystemType;
  /** Usable share of the pack, in percent. */
  batteryDepthOfDischarge: number;
  /** Round-trip efficiency, in percent. */
  batteryEfficiency: number;
  /** State of charge at the start of the simulated day, in percent. */
  batteryInitialSoc: number;
  appliances: Appliance[];
};

export type LoadStatus = 'optimal' | 'partial' | 'defer';

export type LoadRecommendation = {
  id: string;
  name: string;
  kind: ApplianceKind;
  powerKw: number;
  durationHours: number;
  requiredKwh: number;
  status: LoadStatus;
  startLabel: string;
  endLabel: string;
  startHourIndex: number;
  solarCoveragePct: number;
  estimatedSurplusKwh: number;
  gridOrBatteryNeededKwh: number;
  deferToDate?: string;
  deferToLabel?: string;
  deferGainPct?: number;
};

export type LoadPresetId = 'smart' | 'morning' | 'noon' | 'evening' | 'max';

export type LoadPlanSource = LoadPresetId | 'custom';

export type PlannedLoad = {
  id: string;
  name: string;
  desc: string;
  kind: ApplianceKind;
  powerKw: number;
  durationHours: number;
  startHourIndex: number;
  endHourIndex: number;
  startLabel: string;
  endLabel: string;
  requiredKwh: number;
  coveredKwh: number;
  gridKwh: number;
  solarCoveragePct: number;
  status: LoadStatus;
  overlapPeak: boolean;
  reasons: string[];
};

export type ForecastAlertSeverity = 'high' | 'medium' | 'info';
export type ForecastAlertKind = 'snapshot_shift' | 'day_drop' | 'cloud_swing' | 'weather_risk' | 'heat_derating';

export type ForecastAlert = {
  id: string;
  kind: ForecastAlertKind;
  severity: ForecastAlertSeverity;
  deltaPct?: number;
  value?: number;
  date?: string;
  timeLabel?: string;
};

export type ForecastSnapshot = {
  savedAt: string;
  latitude: number;
  longitude: number;
  dailyEnergy: Record<string, number>;
};

export type EmergencyScenario = 'low_battery' | 'cloud_drop' | 'grid_outage';

export type EmergencyDevice = {
  id: string;
  powerKw: number;
  essential: boolean;
  priority: number; // higher = shed earlier when non-essential
};
