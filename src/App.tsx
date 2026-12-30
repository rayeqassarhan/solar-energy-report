import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  Activity,
  BatteryCharging,
  CalendarDays,
  ChevronDown,
  CircleAlert,
  Cloud,
  CloudRain,
  CloudSun,
  Download,
  Gauge,
  Globe,
  Info,
  LocateFixed,
  MapPin,
  Moon,
  PanelTop,
  Plug,
  Plus,
  RefreshCw,
  Save,
  Settings2,
  Share2,
  ShieldAlert,
  Smartphone,
  Sun,
  Sunrise,
  Sunset,
  ThermometerSun,
  Trash2,
  TriangleAlert,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import LocationMap from '@/components/LocationMap';
import EnergyFlowCard from '@/components/EnergyFlowCard';
import SmartLoadAdvisor from '@/components/SmartLoadAdvisor';
import EmergencySimulator from '@/components/EmergencySimulator';
import {
  formatClock,
  formatDisplayDate,
  formatLocalizedLocation,
  translations,
} from '@/i18n';
import type {
  Appliance,
  ApplianceKind,
  DaySummary,
  ForecastResponse,
  ForecastSnapshot,
  HourPoint,
  Language,
  LoadPlanSource,
  LoadPresetId,
  LoadRecommendation,
  SystemSettings,
  SystemType,
} from '@/types';
import { APP_VERSION_LABEL } from '@/version';
import { createDailyInfographicBlob } from '@/utils/infographic';
import { createLoadScheduleInfographicBlob } from '@/utils/loadInfographic';
import { CLOUD_PALETTE, OUTPUT_PALETTE, cloudColor, outputColor } from '@/utils/chartColors';
import { simulateEnergyFlow } from '@/utils/energyFlow';
import { applianceKwh } from '@/utils/appliances';
import {
  bestStartFor,
  buildPlannedLoads,
  buildPresetStarts,
} from '@/utils/loadPlanner';
import {
  APPLIANCE_KINDS,
  buildSummaries,
  computeLoadRecommendations,
  DEFAULT_APPLIANCES,
  DEFAULT_SETTINGS,
  detectForecastAlerts,
  findBestDay,
  isForecastResponse,
  isValidSettings,
  LANG_KEY,
  MAX_APPLIANCES,
  readStoredLanguage,
  readStoredSettings,
  readStoredSnapshot,
  sanitizeSettings,
  saveForecastSnapshot,
  SETTINGS_KEY,
} from '@/utils/solarEngine';

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const THEME_KEY = 'solar-report-theme-v1';
const STALE_REFRESH_MS = 15 * 60 * 1000;

const readStoredTheme = (): 'light' | 'dark' => {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
  } catch {
    // ignore storage errors
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const isIosDevice = (): boolean =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) && !('MSStream' in window);

function App() {
  const [lang, setLang] = useState<Language>(readStoredLanguage);
  const [theme, setTheme] = useState<'light' | 'dark'>(readStoredTheme);
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(
    () => window.matchMedia?.('(display-mode: standalone)').matches ?? false,
  );
  const [settings, setSettings] = useState<SystemSettings>(readStoredSettings);
  const [draftSettings, setDraftSettings] = useState<SystemSettings>(readStoredSettings);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [rawForecast, setRawForecast] = useState<ForecastResponse | null>(null);
  const [previousSnapshot, setPreviousSnapshot] = useState<ForecastSnapshot | null>(readStoredSnapshot);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedMode, setSelectedMode] = useState<'energy' | 'irradiance' | 'cloud'>('energy');
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [isInfographicOpen, setIsInfographicOpen] = useState<boolean>(false);
  const [isGeneratingInfographic, setIsGeneratingInfographic] = useState<boolean>(false);
  const [infographicBlob, setInfographicBlob] = useState<Blob | null>(null);
  const [infographicUrl, setInfographicUrl] = useState<string>('');
  const [shareMessage, setShareMessage] = useState<string>('');

  const [planSource, setPlanSource] = useState<LoadPlanSource>('smart');
  const [manualStarts, setManualStarts] = useState<Partial<Record<string, number>>>({});
  const [isLoadShareOpen, setIsLoadShareOpen] = useState<boolean>(false);
  const [isGeneratingLoadPlan, setIsGeneratingLoadPlan] = useState<boolean>(false);
  const [loadPlanBlob, setLoadPlanBlob] = useState<Blob | null>(null);
  const [loadPlanUrl, setLoadPlanUrl] = useState<string>('');

  const lastFetchTsRef = useRef<number>(0);
  const t = translations[lang];
  const isRtl = lang === 'ar';
  const systemKwp = (settings.panelCount * settings.panelWattage) / 1000;
  const localizedLocation = formatLocalizedLocation(settings.locationName, lang);

  // Sync document lang/dir/title whenever language changes
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.title = t.documentTitle;
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang, isRtl, t.documentTitle]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
    const themeColor = theme === 'dark' ? '#0a1424' : '#0a4b91';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
  }, [theme]);

  useEffect(() => {
    const onBeforeInstall = (event: Event): void => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const onInstalled = (): void => {
      setIsInstalled(true);
      setInstallPrompt(null);
      setShareMessage(translations[lang].installDone);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [lang]);

  // Clean up preview object URL when replaced or unmounted
  useEffect(() => {
    return () => {
      if (infographicUrl) {
        URL.revokeObjectURL(infographicUrl);
      }
    };
  }, [infographicUrl]);

  useEffect(() => {
    return () => {
      if (loadPlanUrl) {
        URL.revokeObjectURL(loadPlanUrl);
      }
    };
  }, [loadPlanUrl]);

  const loadForecast = useCallback(async (signal?: AbortSignal): Promise<void> => {
    setIsLoading(true);
    setErrorMessage('');
    const parameters = new URLSearchParams({
      latitude: String(settings.latitude),
      longitude: String(settings.longitude),
      hourly: 'temperature_2m,global_tilted_irradiance,precipitation_probability,wind_speed_10m,cloud_cover',
      daily: 'sunrise,sunset,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max',
      timezone: 'auto',
      forecast_days: '7',
      tilt: String(settings.tilt),
      azimuth: String(settings.azimuth),
    });

    try {
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${parameters.toString()}`, { signal });
      if (!response.ok) {
        throw new Error(translations[lang].serviceError);
      }
      const parsed: unknown = await response.json();
      if (!isForecastResponse(parsed)) {
        throw new Error(translations[lang].incompleteError);
      }
      setRawForecast(parsed);
      const now = new Date();
      setLastUpdated(now);
      lastFetchTsRef.current = now.getTime();
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      setErrorMessage(translations[lang].fetchError);
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, [settings.latitude, settings.longitude, settings.tilt, settings.azimuth, lang]);

  // Auto-update immediately on open & whenever coordinates/tilt/azimuth change
  useEffect(() => {
    const controller = new AbortController();
    void loadForecast(controller.signal);
    return () => controller.abort();
  }, [loadForecast]);

  // Auto-refresh when returning to the tab if data is stale (>15 min)
  useEffect(() => {
    const onVisibilityChange = (): void => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetchTsRef.current > STALE_REFRESH_MS) {
        void loadForecast();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [loadForecast]);

  // Recompute localized summaries whenever forecast, settings, or language changes
  const summaries = useMemo<DaySummary[]>(() => {
    if (!rawForecast) {
      return [];
    }
    return buildSummaries(rawForecast, settings, lang);
  }, [rawForecast, settings, lang]);

  // Keep selectedDate valid after data refreshes
  useEffect(() => {
    if (summaries.length === 0) {
      return;
    }
    setSelectedDate((current) => (summaries.some((day) => day.date === current) ? current : summaries[0].date));
  }, [summaries]);

  // Persist snapshot once per fresh forecast fetch (after alerts read previousSnapshot)
  const snapshotSavedRef = useRef<ForecastResponse | null>(null);
  useEffect(() => {
    if (!rawForecast || summaries.length === 0 || snapshotSavedRef.current === rawForecast) {
      return;
    }
    snapshotSavedRef.current = rawForecast;
    // Save snapshot after reading previous state once; keep previousSnapshot intact during this session
    saveForecastSnapshot(settings, summaries);
  }, [rawForecast, summaries, settings]);

  const selectedDay = useMemo(
    () => summaries.find((summary) => summary.date === selectedDate) ?? summaries[0],
    [selectedDate, summaries],
  );

  const loadPlan = useMemo(
    () => computeLoadRecommendations(selectedDay, summaries, settings, t),
    [selectedDay, summaries, settings, t],
  );

  const smartStarts = useMemo(() => {
    const map: Partial<Record<string, number>> = {};
    loadPlan.items.forEach((item) => {
      map[item.id] = item.startHourIndex;
    });
    return map;
  }, [loadPlan]);

  const effectiveStarts = useMemo<Partial<Record<string, number>>>(
    () => (planSource === 'custom' || !selectedDay
      ? manualStarts
      : buildPresetStarts(selectedDay, planSource, settings.appliances, smartStarts)),
    [planSource, manualStarts, selectedDay, smartStarts, settings.appliances],
  );

  const plannedLoads = useMemo(
    () => buildPlannedLoads(selectedDay, effectiveStarts, settings.appliances, t),
    [selectedDay, effectiveStarts, settings.appliances, t],
  );

  const energyFlow = useMemo(
    () => simulateEnergyFlow(selectedDay, settings, plannedLoads),
    [selectedDay, settings, plannedLoads],
  );

  const posterRecommendations = useMemo<LoadRecommendation[]>(
    () => plannedLoads.map((load) => ({
      id: load.id,
      name: load.name,
      kind: load.kind,
      powerKw: load.powerKw,
      durationHours: load.durationHours,
      requiredKwh: load.requiredKwh,
      status: load.status,
      startLabel: load.startLabel,
      endLabel: load.endLabel,
      startHourIndex: load.startHourIndex,
      solarCoveragePct: load.solarCoveragePct,
      estimatedSurplusKwh: load.coveredKwh,
      gridOrBatteryNeededKwh: load.gridKwh,
    })),
    [plannedLoads],
  );

  const forecastAlerts = useMemo(
    () => detectForecastAlerts(selectedDay, summaries, previousSnapshot, settings),
    [selectedDay, summaries, previousSnapshot, settings],
  );

  const peakDay = useMemo(() => findBestDay(summaries), [summaries]);
  const totalEnergy = useMemo(() => summaries.reduce((total, day) => total + day.energy, 0), [summaries]);

  const chartPoints = useMemo(() => {
    if (!selectedDay) {
      return [];
    }
    const metricValue = (hour: HourPoint): number => {
      if (selectedMode === 'energy') {
        return hour.energy;
      }
      if (selectedMode === 'irradiance') {
        return hour.irradiance;
      }
      return hour.cloudCover;
    };
    const maxValue = selectedMode === 'cloud'
      ? 100
      : Math.max(...selectedDay.hours.map(metricValue), selectedMode === 'energy' ? 1 : 100);

    return selectedDay.hours.map((hour, index) => {
      const value = metricValue(hour);
      const ratio = maxValue > 0 ? Math.min(1, Math.max(0, value / maxValue)) : 0;
      return {
        ...hour,
        value,
        ratio,
        color: selectedMode === 'cloud' ? cloudColor(ratio) : outputColor(ratio),
        x: selectedDay.hours.length > 1 ? (index / (selectedDay.hours.length - 1)) * 100 : 50,
        y: 88 - (value / maxValue) * 70,
        cloudY: 88 - (Math.min(100, Math.max(0, hour.cloudCover)) / 100) * 70,
      };
    });
  }, [selectedDay, selectedMode]);

  const chartMaxLabel = useMemo(() => {
    if (selectedMode === 'cloud') {
      return '100%';
    }
    if (selectedMode === 'irradiance') {
      const maxIrr = Math.max(...(selectedDay?.hours.map((h) => h.irradiance) ?? [1000]), 100);
      return `${Math.round(maxIrr)} W`;
    }
    const maxE = Math.max(...(selectedDay?.hours.map((h) => h.energy) ?? [systemKwp]), 1);
    return `${maxE.toFixed(1)} kWh`;
  }, [selectedMode, selectedDay, systemKwp]);

  const chartMidLabel = useMemo(() => {
    if (selectedMode === 'cloud') {
      return '50%';
    }
    if (selectedMode === 'irradiance') {
      const maxIrr = Math.max(...(selectedDay?.hours.map((h) => h.irradiance) ?? [1000]), 100);
      return `${Math.round(maxIrr / 2)} W`;
    }
    const maxE = Math.max(...(selectedDay?.hours.map((h) => h.energy) ?? [systemKwp]), 1);
    return `${(maxE / 2).toFixed(1)} kWh`;
  }, [selectedMode, selectedDay, systemKwp]);

  const chartLine = chartPoints.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const chartArea = chartPoints.length > 1 ? `${chartLine} L 100 94 L 0 94 Z` : '';
  const chartSegments = chartPoints.slice(1).map((point, index) => {
    const previous = chartPoints[index];
    const ratio = (previous.ratio + point.ratio) / 2;
    return {
      x1: previous.x,
      y1: previous.y,
      x2: point.x,
      y2: point.y,
      color: selectedMode === 'cloud' ? cloudColor(ratio) : outputColor(ratio),
    };
  });
  const cloudLine = chartPoints.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.cloudY}`).join(' ');
  const peakRatio = chartPoints.reduce((best, point) => Math.max(best, point.ratio), 0);
  const areaColor = selectedMode === 'cloud' ? cloudColor(peakRatio) : outputColor(peakRatio);
  const legendColors = selectedMode === 'cloud' ? CLOUD_PALETTE : OUTPUT_PALETTE;
  const currentPoint = hoveredHour === null ? null : chartPoints[hoveredHour];
  const displayDate = formatDisplayDate(new Date(), lang);

  const toggleTheme = (): void => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  };

  const handleInstall = async (): Promise<void> => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
        setShareMessage(t.installDone);
      }
      setInstallPrompt(null);
      return;
    }
    setShareMessage(isIosDevice() ? t.installIosHint : t.installAppHint);
  };

  const applyPreset = (preset: LoadPresetId): void => {
    setPlanSource(preset);
    setManualStarts({});
  };

  const changeStart = (id: string, index: number): void => {
    setManualStarts((current) => ({
      ...(planSource === 'custom' ? current : effectiveStarts),
      [id]: index,
    }));
    setPlanSource('custom');
  };

  const autoPickStart = (id: string): void => {
    const appliance = settings.appliances.find((item) => item.id === id);
    if (!selectedDay || !appliance) {
      return;
    }
    changeStart(id, bestStartFor(selectedDay, appliance));
  };

  const toggleLanguage = (): void => {
    setLang((current) => (current === 'ar' ? 'en' : 'ar'));
  };

  const openSettings = (): void => {
    setDraftSettings(settings);
    setIsSettingsOpen(true);
  };

  const setDraftSystemType = (systemType: SystemType): void => {
    setDraftSettings((current) => ({ ...current, systemType }));
  };

  const updateDraftAppliance = (id: string, patch: Partial<Appliance>): void => {
    setDraftSettings((current) => ({
      ...current,
      appliances: current.appliances.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const updateDraftApplianceNumber = (id: string, key: 'powerKw' | 'durationHours', value: string): void => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      return;
    }
    updateDraftAppliance(id, { [key]: parsed });
  };

  const addDraftAppliance = (): void => {
    setDraftSettings((current) => {
      if (current.appliances.length >= MAX_APPLIANCES) {
        return current;
      }
      const next: Appliance = {
        id: `custom-${Date.now().toString(36)}-${current.appliances.length}`,
        name: '',
        powerKw: 1,
        durationHours: 1,
        kind: 'other',
      };
      return { ...current, appliances: [...current.appliances, next] };
    });
  };

  const removeDraftAppliance = (id: string): void => {
    setDraftSettings((current) => {
      const remaining = current.appliances.filter((item) => item.id !== id);
      return { ...current, appliances: remaining.length > 0 ? remaining : DEFAULT_APPLIANCES };
    });
  };

  const updateDraft = (key: keyof SystemSettings, value: string): void => {
    if (key === 'locationName') {
      setDraftSettings((current) => ({ ...current, locationName: value }));
      return;
    }
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) {
      return;
    }
    setDraftSettings((current) => ({ ...current, [key]: numericValue }));
  };

  const handleBaseLoadQuickChange = (value: number): void => {
    if (!Number.isFinite(value) || value < 0 || value > 15) {
      return;
    }
    const updated: SystemSettings = { ...settings, baseLoadKw: value };
    setSettings(updated);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  };

  const updateDraftCoordinates = (latitude: number, longitude: number): void => {
    setDraftSettings((current) => ({
      ...current,
      latitude,
      longitude,
      locationName: current.locationName === settings.locationName ? (lang === 'ar' ? 'موقع مخصص' : 'Custom Location') : current.locationName,
    }));
  };

  const useCurrentLocation = (): void => {
    if (!navigator.geolocation) {
      setErrorMessage(t.geoUnsupported);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => updateDraftCoordinates(Number(position.coords.latitude.toFixed(6)), Number(position.coords.longitude.toFixed(6))),
      () => setErrorMessage(t.geoDenied),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const applySettings = (): void => {
    const cleaned: SystemSettings = sanitizeSettings(draftSettings);
    if (!isValidSettings(cleaned)) {
      setErrorMessage(t.invalidSettings);
      return;
    }
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(cleaned));
    } catch {
      setErrorMessage(t.storageError);
      return;
    }
    const coordsChanged = cleaned.latitude !== settings.latitude || cleaned.longitude !== settings.longitude;
    if (coordsChanged) {
      setPreviousSnapshot(null);
    }
    setSettings(cleaned);
    setManualStarts({});
    setIsSettingsOpen(false);
    setHoveredHour(null);
  };

  const resetSettings = (): void => {
    setDraftSettings({
      ...DEFAULT_SETTINGS,
      locationName: lang === 'ar' ? 'المفرق، الأردن' : 'Al-Mafraq, Jordan',
    });
  };

  const openInfographicPreview = async (): Promise<void> => {
    if (!selectedDay) {
      return;
    }
    setIsInfographicOpen(true);
    setIsGeneratingInfographic(true);
    setShareMessage('');
    try {
      const blob = await createDailyInfographicBlob(settings, selectedDay, posterRecommendations, lang);
      if (!blob) {
        throw new Error(t.shareFailed);
      }
      setInfographicBlob(blob);
      setInfographicUrl((oldUrl) => {
        if (oldUrl) {
          URL.revokeObjectURL(oldUrl);
        }
        return URL.createObjectURL(blob);
      });
    } catch {
      setShareMessage(t.shareFailed);
    } finally {
      setIsGeneratingInfographic(false);
    }
  };

  const downloadInfographic = (): void => {
    if (!infographicBlob || !selectedDay) {
      return;
    }
    const filename = `solar-daily-${selectedDay.date}-${lang}.png`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(infographicBlob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
    setShareMessage(t.downloadDone);
  };

  const shareInfographicFile = async (): Promise<void> => {
    if (!infographicBlob || !selectedDay) {
      return;
    }
    const filename = `solar-daily-${selectedDay.date}-${lang}.png`;
    const file = new File([infographicBlob], filename, { type: 'image/png' });
    const canShareFile = typeof navigator.share === 'function'
      && typeof navigator.canShare === 'function'
      && navigator.canShare({ files: [file] });

    if (canShareFile) {
      try {
        await navigator.share({
          title: t.brandTitle,
          text: `${localizedLocation} • ${selectedDay.label} (${selectedDay.energy.toFixed(1)} kWh)`,
          files: [file],
        });
        setShareMessage(t.shareDone);
        return;
      } catch (error: unknown) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
      }
    }
    downloadInfographic();
  };

  const openLoadPlanPreview = async (): Promise<void> => {
    if (!selectedDay || plannedLoads.length === 0) {
      return;
    }
    setIsLoadShareOpen(true);
    setIsGeneratingLoadPlan(true);
    setShareMessage('');
    try {
      const blob = await createLoadScheduleInfographicBlob(settings, selectedDay, plannedLoads, planSource, lang);
      if (!blob) {
        throw new Error(t.shareFailed);
      }
      setLoadPlanBlob(blob);
      setLoadPlanUrl((oldUrl) => {
        if (oldUrl) {
          URL.revokeObjectURL(oldUrl);
        }
        return URL.createObjectURL(blob);
      });
    } catch {
      setShareMessage(t.shareFailed);
    } finally {
      setIsGeneratingLoadPlan(false);
    }
  };

  const downloadLoadPlan = (): void => {
    if (!loadPlanBlob || !selectedDay) {
      return;
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(loadPlanBlob);
    link.download = `solar-load-plan-${selectedDay.date}-${lang}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
    setShareMessage(t.downloadDone);
  };

  const shareLoadPlanFile = async (): Promise<void> => {
    if (!loadPlanBlob || !selectedDay) {
      return;
    }
    const file = new File([loadPlanBlob], `solar-load-plan-${selectedDay.date}-${lang}.png`, { type: 'image/png' });
    const canShareFile = typeof navigator.share === 'function'
      && typeof navigator.canShare === 'function'
      && navigator.canShare({ files: [file] });

    if (canShareFile) {
      try {
        await navigator.share({
          title: t.loadInfoTitle,
          text: `${localizedLocation} • ${selectedDay.label}`,
          files: [file],
        });
        setShareMessage(t.shareDone);
        return;
      } catch (error: unknown) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
      }
    }
    downloadLoadPlan();
  };

  const scrollToEmergency = (): void => {
    document.getElementById('emergency-simulator')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const confidenceBadge = selectedDay
    ? selectedDay.errorMarginPct <= 11
      ? { label: t.disclaimerConfidenceHigh, cls: 'conf-high' }
      : selectedDay.errorMarginPct <= 16
        ? { label: t.disclaimerConfidenceMedium, cls: 'conf-med' }
        : { label: t.disclaimerConfidenceLow, cls: 'conf-low' }
    : { label: t.disclaimerConfidenceMedium, cls: 'conf-med' };

  const peakPct = Math.min(100, Math.round(((peakDay?.energy ?? 0) / Math.max(systemKwp * 5, 1)) * 100));

  return (
    <main className="app-shell" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="page-container">
        <header className="topbar">
          <div className="brand-lockup">
            <div className="brand-mark"><Sun size={24} strokeWidth={2.2} /></div>
            <div>
              <div className="brand-eyebrow-row">
                <p className="eyebrow">{t.brandEyebrow}</p>
                <span className="saas-tag">{t.saasBadge}</span>
              </div>
              <h1>{t.brandTitle}</h1>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              className="lang-button"
              type="button"
              id="btn-toggle-lang"
              onClick={toggleLanguage}
              aria-label="Toggle language"
            >
              <Globe size={15} />
              <span>{t.langSwitch}</span>
            </button>
            <button
              className="icon-button theme-toggle"
              type="button"
              id="btn-toggle-theme"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
              title={theme === 'dark' ? t.themeToLight : t.themeToDark}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {(installPrompt || (!isInstalled && isIosDevice())) && (
              <button
                className="install-button"
                type="button"
                id="btn-install-app"
                onClick={() => void handleInstall()}
                title={isIosDevice() && !installPrompt ? t.installIosHint : t.installAppHint}
              >
                <Download size={15} />
                <span>{t.installApp}</span>
              </button>
            )}
            <button
              className="share-button"
              type="button"
              id="btn-open-infographic"
              onClick={() => void openInfographicPreview()}
              disabled={isLoading || !selectedDay}
            >
              <Smartphone size={15} />
              <span>{t.exportInfographic}</span>
            </button>
            <button className="location-pill" type="button" onClick={openSettings}>
              <MapPin size={16} />
              <span>{localizedLocation}</span>
              <ChevronDown size={14} />
            </button>
            <button className="icon-button" type="button" aria-label={t.openSettingsAria} onClick={openSettings}>
              <Settings2 size={18} />
            </button>
          </div>
        </header>

        <section className="hero-strip">
          <div className="hero-main-copy">
            <p className="section-kicker">{t.heroKicker}</p>
            <h2>{t.heroTitle}</h2>
            <p className="hero-copy">{t.heroCopy}</p>
            <div className="hero-status-row">
              <span className="live-sync-pill">
                <span className={`sync-dot ${isLoading ? 'syncing' : ''}`} />
                {t.autoSyncLabel}
              </span>
              {lastUpdated && (
                <span className="hero-updated-text">
                  {t.liveUpdatedPrefix} {formatClock(lastUpdated, lang)}
                </span>
              )}
            </div>
          </div>
          <div className="hero-side-actions">
            <div className="hero-date"><CalendarDays size={17} /><span>{displayDate}</span></div>
            <button type="button" className="hero-emergency-link" onClick={scrollToEmergency}>
              <ShieldAlert size={15} />
              <span>{t.emergencyQuickBtn}</span>
            </button>
          </div>
        </section>

        {errorMessage && (
          <div className="error-banner" role="alert">
            <CircleAlert size={19} />
            <span>{errorMessage}</span>
            <button type="button" onClick={() => { setErrorMessage(''); void loadForecast(); }}>{t.errorRetry}</button>
          </div>
        )}

        {!isLoading && forecastAlerts.length > 0 && (
          <section className="alerts-stack" aria-label={t.alertsHeading}>
            {forecastAlerts.map((alert) => {
              const targetDay = summaries.find((d) => d.date === alert.date);
              const copy = t.alertText(alert, targetDay?.shortLabel);
              return (
                <div className={`alert-item severity-${alert.severity}`} key={alert.id} role="status">
                  <TriangleAlert size={18} />
                  <div>
                    <strong>{copy.title}</strong>
                    <p>{copy.body}</p>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        <section className="summary-grid">
          <article className="card peak-card">
            <div className="card-heading">
              <span>{t.peakEnergyTitle}</span>
              <Activity size={19} />
            </div>
            <div className="peak-content">
              <div className="ring-chart" style={{ '--ring-progress': `${peakPct}%` } as CSSProperties}>
                <div className="ring-inner">
                  <strong>{isLoading ? '--' : `${peakPct}%`}</strong>
                  <span>{t.ofCapacity}</span>
                </div>
              </div>
              <div className="peak-copy">
                <span className="muted-label">{t.bestExpectedDay}</span>
                <strong>{isLoading ? t.calculating : peakDay?.label}</strong>
                <small>{isLoading ? '—' : `${peakDay?.energy.toFixed(1)} ${t.kwhLong}`}</small>
              </div>
            </div>
          </article>

          <article className="card temperature-card">
            <div className="card-heading">
              <span>{t.temperatureTitle}</span>
              <ThermometerSun size={20} />
            </div>
            <div className="temperature-row">
              <div>
                <span className="muted-label">{t.high}</span>
                <strong>{isLoading ? '--' : `${Math.round(selectedDay?.maxTemperature ?? 0)}°`}</strong>
              </div>
              <div className="temperature-divider" />
              <div>
                <span className="muted-label">{t.low}</span>
                <strong className="cool-value">{isLoading ? '--' : `${Math.round(selectedDay?.minTemperature ?? 0)}°`}</strong>
              </div>
            </div>
            <div className="temp-scale"><span /><span /><span /><span /><span /></div>
            <div className="sun-times">
              <span><Sunrise size={15} /> {t.sunrise} <b>{isLoading ? '--' : selectedDay?.sunrise}</b></span>
              <span><Sunset size={15} /> {t.sunset} <b>{isLoading ? '--' : selectedDay?.sunset}</b></span>
            </div>
          </article>

          <article className="card weather-impact-card">
            <div className="card-heading">
              <span>{t.weatherImpactTitle}</span>
              <Cloud size={20} />
            </div>
            <div className="impact-metrics">
              <div>
                <span className="muted-label">{t.cloudCover}</span>
                <strong>{isLoading ? '--' : `${selectedDay?.avgCloudCover ?? 0}%`}</strong>
              </div>
              <div>
                <span className="muted-label">{t.tiltedIrradiance}</span>
                <strong>{isLoading ? '--' : `${selectedDay?.avgIrradiance ?? 0}`} <small>W/m²</small></strong>
              </div>
            </div>
            <div className="progress-track">
              <span
                className={`cloud-fill level-${selectedDay?.cloudImpactLevel ?? 'optimal'}`}
                style={{ width: `${Math.min(selectedDay?.avgCloudCover ?? 0, 100)}%` }}
              />
            </div>
            <div className="impact-footer">
              <span className={`impact-chip chip-${selectedDay?.cloudImpactLevel ?? 'optimal'}`}>
                {isLoading ? '—' : t.cloudImpact[selectedDay?.cloudImpactLevel ?? 'optimal'].label}
              </span>
              <small>{t.heatDerating}: -{isLoading ? '--' : selectedDay?.tempDeratingPct ?? 0}%</small>
            </div>
          </article>

          <article className="card wind-card">
            <div className="card-heading">
              <span>{t.rainChance} & {t.windSpeed}</span>
              <Wind size={20} />
            </div>
            <div className="dual-mini-stats">
              <div>
                <CloudRain size={17} />
                <strong>{isLoading ? '--' : `${Math.round(selectedDay?.rainProbability ?? 0)}%`}</strong>
                <span>{t.rainChance}</span>
              </div>
              <div className="temperature-divider" />
              <div>
                <Wind size={17} />
                <strong>{isLoading ? '--' : Math.round(selectedDay?.windSpeed ?? 0)}</strong>
                <span>{t.windUnit}</span>
              </div>
            </div>
            <p className="impact-desc-note">
              {isLoading ? '—' : t.cloudImpact[selectedDay?.cloudImpactLevel ?? 'optimal'].desc}
            </p>
          </article>
        </section>

        <section className="card chart-card">
          <div className="section-header">
            <div>
              <div className="card-heading">
                <span>{t.chartTitle}</span>
                <Gauge size={19} />
              </div>
              <p>{t.chartSubtitle}</p>
            </div>
            <div className="chart-controls">
              <div className="segmented-control">
                <button className={selectedMode === 'energy' ? 'active' : ''} type="button" onClick={() => setSelectedMode('energy')}>{t.modeEnergy}</button>
                <button className={selectedMode === 'irradiance' ? 'active' : ''} type="button" onClick={() => setSelectedMode('irradiance')}>{t.modeIrradiance}</button>
                <button className={selectedMode === 'cloud' ? 'active' : ''} type="button" onClick={() => setSelectedMode('cloud')}>{t.modeCloud}</button>
              </div>
              <span className="date-chip"><CalendarDays size={14} /> {selectedDay?.shortLabel ?? '—'}</span>
            </div>
          </div>

          <div className="days-scroll" aria-label={t.selectDayAria}>
            {summaries.map((day) => (
              <button
                className={`day-tab ${selectedDay?.date === day.date ? 'selected' : ''}`}
                type="button"
                key={day.date}
                onClick={() => { setSelectedDate(day.date); setHoveredHour(null); }}
              >
                <span>{day.weekdayShort}</span>
                <b>{day.energy.toFixed(1)}</b>
                <small>{t.kwhUnit}</small>
              </button>
            ))}
          </div>

          <div className="chart-layout">
            <div className="chart-wrap">
              {isLoading ? (
                <div className="chart-loading">{t.chartLoading}</div>
              ) : chartPoints.length > 0 ? (
                <>
                  <div className="chart-y-labels">
                    <span>{chartMaxLabel}</span>
                    <span>{chartMidLabel}</span>
                    <span>0</span>
                  </div>
                  <svg className="solar-chart" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label={t.chartTitle}>
                    <defs>
                      <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0" stopColor={areaColor} stopOpacity=".38" />
                        <stop offset=".55" stopColor={areaColor} stopOpacity=".14" />
                        <stop offset="1" stopColor={areaColor} stopOpacity=".02" />
                      </linearGradient>
                    </defs>
                    <line x1="0" y1="18" x2="100" y2="18" className="grid-line" />
                    <line x1="0" y1="53" x2="100" y2="53" className="grid-line" />
                    <line x1="0" y1="88" x2="100" y2="88" className="grid-line" />
                    {chartArea && <path d={chartArea} fill="url(#chartFill)" />}
                    {selectedMode !== 'cloud' && cloudLine && (
                      <path d={cloudLine} className="cloud-line" fill="none" vectorEffect="non-scaling-stroke" />
                    )}
                    {chartSegments.map((segment, index) => (
                      <line
                        key={`glow-${index}`}
                        x1={segment.x1}
                        y1={segment.y1}
                        x2={segment.x2}
                        y2={segment.y2}
                        stroke={segment.color}
                        strokeWidth="5"
                        strokeOpacity=".14"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                    {chartSegments.map((segment, index) => (
                      <line
                        key={`seg-${index}`}
                        x1={segment.x1}
                        y1={segment.y1}
                        x2={segment.x2}
                        y2={segment.y2}
                        stroke={segment.color}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                    {chartPoints.map((point, index) => (
                      <circle
                        key={point.time}
                        cx={point.x}
                        cy={point.y}
                        r={hoveredHour === index ? 3.4 : 2.2}
                        className={hoveredHour === index ? 'chart-point active' : 'chart-point'}
                        style={{ stroke: point.color }}
                        onMouseEnter={() => setHoveredHour(index)}
                        onFocus={() => setHoveredHour(index)}
                        tabIndex={0}
                        aria-label={`${point.label}: ${point.energy.toFixed(2)} ${t.kwhUnit}`}
                      />
                    ))}
                  </svg>
                  <div className="chart-legend" aria-hidden="true">
                    <span>{selectedMode === 'cloud' ? '0%' : t.chartLegendLow}</span>
                    <i style={{ background: `linear-gradient(90deg, ${legendColors.join(', ')})` }} />
                    <span>{selectedMode === 'cloud' ? '100%' : t.chartLegendHigh}</span>
                    {selectedMode !== 'cloud' && (
                      <span className="legend-cloud"><i /> {t.modeCloud}</span>
                    )}
                  </div>
                  <div className="chart-x-labels">
                    {chartPoints.filter((_point, index) => index % 3 === 0 || index === chartPoints.length - 1).map((point) => (
                      <span key={point.time}>{point.shortLabel}</span>
                    ))}
                  </div>
                  {currentPoint && (
                    <div className="chart-tooltip" style={{ left: `${Math.min(Math.max(currentPoint.x, 12), 88)}%` }}>
                      <strong>{currentPoint.label}</strong>
                      <span>
                        {selectedMode === 'energy'
                          ? `${currentPoint.energy.toFixed(2)} kWh`
                          : selectedMode === 'irradiance'
                            ? t.tooltipIrradiance(currentPoint.irradiance)
                            : t.tooltipCloud(currentPoint.cloudCover)}
                      </span>
                      <small>{t.tooltipTemp(currentPoint.temperature)} • {Math.round(currentPoint.cloudCover)}%</small>
                    </div>
                  )}
                </>
              ) : (
                <div className="empty-state">{t.noHourlyData}</div>
              )}
            </div>

            <aside className="chart-insight">
              <div className="insight-icon"><Zap size={21} /></div>
              <span>{t.chartExpectedToday}</span>
              <strong>{isLoading ? '--' : `${selectedDay?.energy.toFixed(1)} kWh`}</strong>
              <small>
                <Sun size={14} />
                {selectedDay ? t.peakWindowText(selectedDay.sunrise, selectedDay.sunset) : '—'}
              </small>
              {selectedDay && selectedDay.peakEnergy > 0 && (
                <small className="insight-peak-line">
                  <Activity size={13} />
                  {t.peakOutputLabel(selectedDay.peakHour, selectedDay.peakEnergy.toFixed(2))}
                </small>
              )}
            </aside>
          </div>
        </section>

        <EnergyFlowCard t={t} flow={energyFlow} systemType={settings.systemType} isLoading={isLoading} />

        <SmartLoadAdvisor
          t={t}
          selectedDay={selectedDay}
          mood={loadPlan.mood}
          bestAlternative={loadPlan.bestAlternative}
          bestAlternativeGainPct={loadPlan.bestAlternativeGainPct}
          baseLoadKw={settings.baseLoadKw}
          onBaseLoadChange={handleBaseLoadQuickChange}
          onSelectDate={(date) => { setSelectedDate(date); setHoveredHour(null); }}
          isLoading={isLoading}
          loads={plannedLoads}
          planSource={planSource}
          onApplyPreset={applyPreset}
          onChangeStart={changeStart}
          onAutoPick={autoPickStart}
          onShare={() => void openLoadPlanPreview()}
          onManageAppliances={openSettings}
          isSharing={isGeneratingLoadPlan}
        />

        <section className="system-strip card">
          <div className="system-title">
            <div className="system-icon"><PanelTop size={21} /></div>
            <div>
              <span>{t.systemSettingsLabel}</span>
              <strong>{t.systemSummary(settings.panelCount, settings.panelWattage, systemKwp.toFixed(2))}</strong>
            </div>
          </div>
          <div className="system-stats">
            {settings.systemType !== 'gridtied' && (
              <div><BatteryCharging size={18} /><span>{t.batteryCapacityLabel}</span><strong>{settings.batteryCapacity} kWh</strong></div>
            )}
            <div><Sun size={18} /><span>{t.total7Days}</span><strong>{isLoading ? '--' : `${totalEnergy.toFixed(1)} kWh`}</strong></div>
            <div><Activity size={18} /><span>{t.dailyAverage}</span><strong>{isLoading ? '--' : `${(totalEnergy / Math.max(summaries.length, 1)).toFixed(1)} kWh`}</strong></div>
          </div>
          <button className="system-edit-button" type="button" onClick={openSettings}>
            <Settings2 size={16} />
            <span>{t.customize}</span>
          </button>
        </section>

        {settings.systemType !== 'gridtied' && (
          <EmergencySimulator
            t={t}
            batteryCapacity={settings.batteryCapacity}
            initialSoc={settings.batteryInitialSoc}
            appliances={settings.appliances}
          />
        )}

        <section className="card forecast-card">
          <div className="section-header forecast-header">
            <div>
              <div className="card-heading">
                <span>{t.forecastTitle}</span>
                <CloudSun size={19} />
              </div>
              <p>{t.forecastSubtitle}</p>
            </div>
            <button className="refresh-button" type="button" onClick={() => void loadForecast()} disabled={isLoading}>
              <RefreshCw size={16} className={isLoading ? 'spin' : ''} />
              <span>{t.refreshBtn}</span>
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t.colDay}</th>
                  <th>{t.colTemp}</th>
                  <th>{t.colCloud}</th>
                  <th>{t.colIrradiance}</th>
                  <th>{t.colEnergy}</th>
                  <th>{t.colRain}</th>
                  <th>{t.colWind}</th>
                </tr>
              </thead>
              <tbody>
                {summaries.map((day, idx) => (
                  <tr
                    className={selectedDay?.date === day.date ? 'current-row' : ''}
                    key={day.date}
                    onClick={() => { setSelectedDate(day.date); setHoveredHour(null); }}
                  >
                    <td>
                      <strong>{day.label}</strong>
                      <small>{idx === 0 ? t.todayBadge : t.upcomingBadge}</small>
                    </td>
                    <td>
                      <b>{Math.round(day.maxTemperature)}°</b>
                      <span className="low-temp"> / {Math.round(day.minTemperature)}°</span>
                    </td>
                    <td>
                      <span className={`cloud-table-badge level-${day.cloudImpactLevel}`}>
                        <Cloud size={13} /> {day.avgCloudCover}%
                      </span>
                    </td>
                    <td>
                      <div className="irradiance-cell">
                        <span className="mini-bar"><i style={{ width: `${Math.min(100, (day.avgIrradiance / 850) * 100)}%` }} /></span>
                        <b>{day.avgIrradiance} W/m²</b>
                      </div>
                    </td>
                    <td><strong className="energy-value">{day.energy.toFixed(1)} <small>{t.kwhUnit}</small></strong></td>
                    <td><span className="table-icon"><CloudRain size={15} /> {Math.round(day.rainProbability)}%</span></td>
                    <td><span className="table-icon"><Wind size={15} /> {Math.round(day.windSpeed)} {t.windUnit}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {isLoading && <div className="table-loading">{t.tableLoading}</div>}
            {!isLoading && summaries.length === 0 && <div className="table-loading">{t.noForecasts}</div>}
          </div>
        </section>

        <section className="disclaimer-card" role="note">
          <div className="disclaimer-header">
            <div className="disclaimer-title">
              <Info size={18} />
              <strong>{t.disclaimerTitle}</strong>
            </div>
            <div className="disclaimer-badges">
              <span className={`confidence-badge ${confidenceBadge.cls}`}>{confidenceBadge.label}</span>
              <span className="margin-pill">
                {t.disclaimerMarginLabel} <b>±{selectedDay?.errorMarginPct ?? 12}%</b>
              </span>
            </div>
          </div>
          <p>{t.disclaimerBody(selectedDay?.errorMarginPct ?? 12)}</p>
        </section>

        <footer className="footer-note">
          <span>
            <LocateFixed size={15} />
            {localizedLocation} • {t.liveUpdatedPrefix} {lastUpdated ? formatClock(lastUpdated, lang) : '—'}
          </span>
          <span className="share-feedback" role="status">{shareMessage}</span>
          <span className="app-version" title={t.settingsTitle}>{APP_VERSION_LABEL}</span>
          <div className="footer-actions">
            <button
              type="button"
              className="share-button footer-share"
              onClick={() => void openInfographicPreview()}
              disabled={isLoading || !selectedDay}
            >
              <Smartphone size={14} />
              <span>{t.exportInfographic}</span>
            </button>
            <button
              type="button"
              className="share-button footer-share"
              onClick={() => void openLoadPlanPreview()}
              disabled={isLoading || plannedLoads.length === 0}
            >
              <Share2 size={14} />
              <span>{t.loadShareBtn}</span>
            </button>
          </div>
        </footer>
      </div>

      {/* Infographic Vertical Mobile Preview & Export Modal */}
      {isInfographicOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setIsInfographicOpen(false); }}
        >
          <section className="infographic-modal" role="dialog" aria-modal="true" aria-labelledby="infographic-modal-title">
            <div className="modal-header">
              <div>
                <p className="section-kicker">{t.infographicModalKicker}</p>
                <h2 id="infographic-modal-title">{t.infographicModalTitle}</h2>
              </div>
              <button className="modal-close" type="button" aria-label={t.closePreviewAria} onClick={() => setIsInfographicOpen(false)}>
                <X size={19} />
              </button>
            </div>

            <div className="infographic-preview-body">
              <p className="infographic-note">{t.infographicModalNote}</p>
              <div className="phone-frame">
                {isGeneratingInfographic ? (
                  <div className="infographic-loading">{t.infographicLoading}</div>
                ) : infographicUrl ? (
                  <img src={infographicUrl} alt={t.infographicDailyReport} className="infographic-image" />
                ) : (
                  <div className="infographic-loading">{t.shareFailed}</div>
                )}
              </div>
            </div>

            <div className="modal-footer infographic-footer">
              <span className="share-feedback" role="status">{shareMessage}</span>
          <span className="app-version" title={t.settingsTitle}>{APP_VERSION_LABEL}</span>
              <div>
                <button className="cancel-button" type="button" onClick={downloadInfographic} disabled={isGeneratingInfographic || !infographicBlob}>
                  <Download size={15} /> {t.infographicDownloadBtn}
                </button>
                <button className="save-button" type="button" onClick={() => void shareInfographicFile()} disabled={isGeneratingInfographic || !infographicBlob}>
                  <Share2 size={15} /> {t.infographicShareBtn}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Load Schedule Infographic Modal */}
      {isLoadShareOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setIsLoadShareOpen(false); }}
        >
          <section className="infographic-modal" role="dialog" aria-modal="true" aria-labelledby="load-modal-title">
            <div className="modal-header">
              <div>
                <p className="section-kicker">{t.infographicModalKicker}</p>
                <h2 id="load-modal-title">{t.loadShareModalTitle}</h2>
              </div>
              <button className="modal-close" type="button" aria-label={t.closePreviewAria} onClick={() => setIsLoadShareOpen(false)}>
                <X size={19} />
              </button>
            </div>

            <div className="infographic-preview-body">
              <p className="infographic-note">{t.loadShareModalNote}</p>
              <div className="phone-frame">
                {isGeneratingLoadPlan ? (
                  <div className="infographic-loading">{t.infographicLoading}</div>
                ) : loadPlanUrl ? (
                  <img src={loadPlanUrl} alt={t.loadInfoTitle} className="infographic-image" />
                ) : (
                  <div className="infographic-loading">{t.shareFailed}</div>
                )}
              </div>
            </div>

            <div className="modal-footer infographic-footer">
              <span className="share-feedback" role="status">{shareMessage}</span>
          <span className="app-version" title={t.settingsTitle}>{APP_VERSION_LABEL}</span>
              <div>
                <button className="cancel-button" type="button" onClick={downloadLoadPlan} disabled={isGeneratingLoadPlan || !loadPlanBlob}>
                  <Download size={15} /> {t.infographicDownloadBtn}
                </button>
                <button className="save-button" type="button" onClick={() => void shareLoadPlanFile()} disabled={isGeneratingLoadPlan || !loadPlanBlob}>
                  <Share2 size={15} /> {t.infographicShareBtn}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* System Settings Modal */}
      {isSettingsOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setIsSettingsOpen(false); }}
        >
          <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
            <div className="modal-header">
              <div>
                <p className="section-kicker">{t.settingsKicker}</p>
                <h2 id="settings-title">{t.settingsTitle}</h2>
              </div>
              <button className="modal-close" type="button" aria-label={t.closeSettingsAria} onClick={() => setIsSettingsOpen(false)}>
                <X size={19} />
              </button>
            </div>
            <div className="settings-body">
              <div className="settings-section">
                <div className="settings-section-title">
                  <MapPin size={18} />
                  <div>
                    <strong>{t.locationSection}</strong>
                    <span>{t.locationMapHint}</span>
                  </div>
                </div>
                <label className="field full-field">
                  <span>{t.locationNameLabel}</span>
                  <input value={draftSettings.locationName} onChange={(event) => updateDraft('locationName', event.target.value)} placeholder={t.locationNamePlaceholder} />
                </label>
                <div className="coordinates-grid">
                  <label className="field">
                    <span>{t.latitudeLabel}</span>
                    <input type="number" step="0.000001" min="-90" max="90" value={draftSettings.latitude} onChange={(event) => updateDraft('latitude', event.target.value)} />
                  </label>
                  <label className="field">
                    <span>{t.longitudeLabel}</span>
                    <input type="number" step="0.000001" min="-180" max="180" value={draftSettings.longitude} onChange={(event) => updateDraft('longitude', event.target.value)} />
                  </label>
                </div>
                <LocationMap latitude={draftSettings.latitude} longitude={draftSettings.longitude} onChange={updateDraftCoordinates} ariaLabel={t.mapAriaLabel} />
                <button className="outline-action" type="button" onClick={useCurrentLocation}>
                  <LocateFixed size={16} /> {t.useCurrentLocation}
                </button>
              </div>

              <div className="settings-section">
                <div className="settings-section-title">
                  <PanelTop size={18} />
                  <div>
                    <strong>{t.systemSection}</strong>
                    <span>{t.systemSectionHint}</span>
                  </div>
                </div>
                <div className="system-type-block">
                  <span className="field-inline-label">{t.systemTypeLabel}</span>
                  <div className="system-type-picker" role="group" aria-label={t.systemTypeLabel}>
                    {(['offgrid', 'gridtied', 'hybrid'] as SystemType[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        className={`system-type-option ${draftSettings.systemType === type ? 'selected' : ''}`}
                        aria-pressed={draftSettings.systemType === type}
                        onClick={() => setDraftSystemType(type)}
                      >
                        <span className="system-type-option-head">
                          {type === 'offgrid' ? <BatteryCharging size={17} /> : type === 'gridtied' ? <Zap size={17} /> : <Sun size={17} />}
                          <strong>{t.systemTypes[type].label}</strong>
                        </span>
                        <small>{t.systemTypes[type].desc}</small>
                      </button>
                    ))}
                  </div>
                  <p className="field-help">{t.systemTypeHint}</p>
                </div>
                <div className="settings-grid">
                  <label className="field">
                    <span>{t.panelCountLabel}</span>
                    <input type="number" min="1" step="1" value={draftSettings.panelCount} onChange={(event) => updateDraft('panelCount', event.target.value)} />
                  </label>
                  <label className="field">
                    <span>{t.panelWattageLabel}</span>
                    <input type="number" min="1" step="5" value={draftSettings.panelWattage} onChange={(event) => updateDraft('panelWattage', event.target.value)} />
                  </label>
                  {draftSettings.systemType === 'gridtied' ? (
                    <p className="field-note grid-tied-note">
                      <Zap size={15} />
                      {t.gridTiedNoBattery}
                    </p>
                  ) : (
                    <label className="field">
                      <span>{t.batteryInputLabel}</span>
                      <input type="number" min="0" step="0.5" value={draftSettings.batteryCapacity} onChange={(event) => updateDraft('batteryCapacity', event.target.value)} />
                    </label>
                  )}
                  {draftSettings.systemType !== 'gridtied' && (
                    <>
                      <label className="field">
                        <span>{t.batteryDodLabel}</span>
                        <input type="number" min="10" max="100" step="1" value={draftSettings.batteryDepthOfDischarge} onChange={(event) => updateDraft('batteryDepthOfDischarge', event.target.value)} />
                        <small className="field-help">{t.batteryDodHelp}</small>
                      </label>
                      <label className="field">
                        <span>{t.batteryEfficiencyLabel}</span>
                        <input type="number" min="50" max="100" step="1" value={draftSettings.batteryEfficiency} onChange={(event) => updateDraft('batteryEfficiency', event.target.value)} />
                        <small className="field-help">{t.batteryEfficiencyHelp}</small>
                      </label>
                      <label className="field">
                        <span>{t.batteryInitialSocLabel}</span>
                        <input type="number" min="0" max="100" step="5" value={draftSettings.batteryInitialSoc} onChange={(event) => updateDraft('batteryInitialSoc', event.target.value)} />
                        <small className="field-help">{t.batteryInitialSocHelp}</small>
                      </label>
                    </>
                  )}
                  <label className="field">
                    <span>{t.baseLoadInputLabel}</span>
                    <input type="number" min="0" max="15" step="0.05" value={draftSettings.baseLoadKw} onChange={(event) => updateDraft('baseLoadKw', event.target.value)} />
                    <small className="field-help">{t.baseLoadHelp}</small>
                  </label>
                  <label className="field">
                    <span>{t.tiltLabel}</span>
                    <input type="number" min="0" max="90" step="1" value={draftSettings.tilt} onChange={(event) => updateDraft('tilt', event.target.value)} />
                    <button className="field-hint" type="button" onClick={() => setDraftSettings((current) => ({ ...current, tilt: Math.round(Math.abs(current.latitude)) }))}>{t.optimalForLocation}</button>
                  </label>
                  <label className="field">
                    <span>{t.azimuthLabel}</span>
                    <input type="number" min="-180" max="180" step="1" value={draftSettings.azimuth} onChange={(event) => updateDraft('azimuth', event.target.value)} />
                    <small className="field-help">{t.azimuthHelp}</small>
                  </label>
                  <label className="field">
                    <span>{t.prLabel}</span>
                    <input type="number" min="1" max="100" step="1" value={draftSettings.performanceRatio} onChange={(event) => updateDraft('performanceRatio', event.target.value)} />
                  </label>
                  <label className="field">
                    <span>{t.tempCoeffLabel}</span>
                    <input type="number" min="0" max="2" step="0.05" value={draftSettings.temperatureCoefficient} onChange={(event) => updateDraft('temperatureCoefficient', event.target.value)} />
                    <small className="field-help">{t.tempCoeffHelp}</small>
                  </label>
                </div>
              </div>

              <div className="settings-section">
                <div className="settings-section-title">
                  <Plug size={18} />
                  <div>
                    <strong>{t.appliancesSection}</strong>
                    <span>{t.appliancesSectionHint}</span>
                  </div>
                </div>
                <div className="appliance-editor">
                  {draftSettings.appliances.map((appliance) => (
                    <div className="appliance-edit-row" key={appliance.id}>
                      <label className="field">
                        <span>{t.applianceKindLabel}</span>
                        <select
                          value={appliance.kind}
                          onChange={(event) => updateDraftAppliance(appliance.id, { kind: event.target.value as ApplianceKind })}
                        >
                          {APPLIANCE_KINDS.map((kind) => (
                            <option key={kind} value={kind}>{t.applianceKinds[kind].name}</option>
                          ))}
                        </select>
                      </label>
                      <label className="field">
                        <span>{t.applianceNameLabel}</span>
                        <input
                          value={appliance.name ?? ''}
                          placeholder={t.applianceKinds[appliance.kind].name}
                          maxLength={40}
                          onChange={(event) => updateDraftAppliance(appliance.id, { name: event.target.value })}
                        />
                      </label>
                      <label className="field">
                        <span>{t.appliancePowerLabel}</span>
                        <input
                          type="number"
                          min="0.05"
                          max="20"
                          step="0.05"
                          value={appliance.powerKw}
                          onChange={(event) => updateDraftApplianceNumber(appliance.id, 'powerKw', event.target.value)}
                        />
                      </label>
                      <label className="field">
                        <span>{t.applianceDurationLabel}</span>
                        <input
                          type="number"
                          min="0.5"
                          max="12"
                          step="0.5"
                          value={appliance.durationHours}
                          onChange={(event) => updateDraftApplianceNumber(appliance.id, 'durationHours', event.target.value)}
                        />
                      </label>
                      <label className="field appliance-essential">
                        <span>{t.applianceEssentialLabel}</span>
                        <input
                          type="checkbox"
                          checked={appliance.essential === true}
                          onChange={(event) => updateDraftAppliance(appliance.id, { essential: event.target.checked })}
                        />
                        <small className="field-help">{t.applianceEssentialHelp}</small>
                      </label>
                      <div className="appliance-edit-meta">
                        <small>{t.applianceDailyKwh(applianceKwh(appliance).toFixed(2))}</small>
                        <button
                          type="button"
                          className="icon-danger"
                          onClick={() => removeDraftAppliance(appliance.id)}
                          disabled={draftSettings.appliances.length <= 1}
                          aria-label={t.applianceRemove}
                          title={t.applianceRemove}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="appliance-editor-footer">
                  <button
                    type="button"
                    className="outline-action"
                    onClick={addDraftAppliance}
                    disabled={draftSettings.appliances.length >= MAX_APPLIANCES}
                  >
                    <Plus size={15} /> {t.applianceAdd}
                  </button>
                  <small className="field-help">{t.applianceLimitHint}</small>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <span className="storage-note">{t.storageNote}</span>
              <button className="reset-button" type="button" onClick={resetSettings}>{t.resetDefaults}</button>
              <div>
                <button className="cancel-button" type="button" onClick={() => setIsSettingsOpen(false)}>{t.cancel}</button>
                <button className="save-button" type="button" onClick={applySettings}><Save size={16} /> {t.saveAndUpdate}</button>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default App;
