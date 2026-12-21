import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  Activity,
  BatteryCharging,
  CalendarDays,
  ChevronDown,
  CircleAlert,
  CloudRain,
  CloudSun,
  Download,
  Gauge,
  LocateFixed,
  MapPin,
  PanelTop,
  RefreshCw,
  Save,
  Settings2,
  Share2,
  Sun,
  Sunrise,
  Sunset,
  ThermometerSun,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import LocationMap from '@/components/LocationMap';

type ForecastResponse = {
  timezone: string;
  hourly: {
    time: string[];
    temperature_2m: number[];
    global_tilted_irradiance?: Array<number | null>;
    precipitation_probability?: Array<number | null>;
    wind_speed_10m?: Array<number | null>;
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

type HourPoint = {
  time: string;
  label: string;
  temperature: number;
  irradiance: number;
  energy: number;
  rainProbability: number;
};

type DaySummary = {
  date: string;
  label: string;
  shortLabel: string;
  maxTemperature: number;
  minTemperature: number;
  sunrise: string;
  sunset: string;
  rainProbability: number;
  windSpeed: number;
  energy: number;
  hours: HourPoint[];
};

type SystemSettings = {
  locationName: string;
  latitude: number;
  longitude: number;
  panelCount: number;
  panelWattage: number;
  batteryCapacity: number;
  tilt: number;
  azimuth: number;
  performanceRatio: number;
  temperatureCoefficient: number;
};

const SETTINGS_KEY = 'solar-report-settings-v2';
const DEFAULT_SETTINGS: SystemSettings = {
  locationName: 'المفرق، الأردن',
  latitude: 32.3427,
  longitude: 36.2088,
  panelCount: 12,
  panelWattage: 600,
  batteryCapacity: 32,
  tilt: 30,
  azimuth: 0,
  performanceRatio: 82,
  temperatureCoefficient: 0.4,
};

const getNumber = (value: number | null | undefined, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const isForecastResponse = (value: unknown): value is ForecastResponse => {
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

const isValidSettings = (value: unknown): value is SystemSettings => {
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
    && typeof settings.tilt === 'number' && settings.tilt >= 0 && settings.tilt <= 90
    && typeof settings.azimuth === 'number' && settings.azimuth >= -180 && settings.azimuth <= 180
    && typeof settings.performanceRatio === 'number' && settings.performanceRatio > 0 && settings.performanceRatio <= 100
    && typeof settings.temperatureCoefficient === 'number' && settings.temperatureCoefficient >= 0 && settings.temperatureCoefficient <= 2;
};

const readStoredSettings = (): SystemSettings => {
  try {
    const storedSettings = localStorage.getItem(SETTINGS_KEY);
    if (!storedSettings) {
      return DEFAULT_SETTINGS;
    }
    const parsedSettings: unknown = JSON.parse(storedSettings);
    return isValidSettings(parsedSettings) ? parsedSettings : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
};

const formatHour = (time: string): string => {
  const hour = Number(time.slice(11, 13));
  const minute = time.slice(14, 16);
  const period = hour >= 12 ? 'م' : 'ص';
  return `${hour % 12 || 12}:${minute} ${period}`;
};

const formatDate = (date: string, weekday: 'long' | 'short'): string =>
  new Intl.DateTimeFormat('ar-JO', { weekday, day: 'numeric', month: 'short' }).format(
    new Date(`${date}T12:00:00`),
  );

const formatTime = (time: string): string => {
  const [hourPart, minute] = time.slice(11, 16).split(':');
  const hour = Number(hourPart);
  const period = hour >= 12 ? 'م' : 'ص';
  return `${hour % 12 || 12}:${minute} ${period}`;
};

const calculateHourlyEnergy = (irradiance: number, temperature: number, settings: SystemSettings): number => {
  const systemKwp = (settings.panelCount * settings.panelWattage) / 1000;
  const temperatureFactor = Math.max(0.75, 1 - Math.max(temperature - 25, 0) * (settings.temperatureCoefficient / 100));
  return systemKwp * (irradiance / 1000) * (settings.performanceRatio / 100) * temperatureFactor;
};

const buildSummaries = (forecast: ForecastResponse, settings: SystemSettings): DaySummary[] => {
  const hoursByDay = new Map<string, HourPoint[]>();

  forecast.hourly.time.forEach((time: string, index: number) => {
    const date = time.slice(0, 10);
    const temperature = getNumber(forecast.hourly.temperature_2m[index]);
    const irradiance = getNumber(forecast.hourly.global_tilted_irradiance?.[index]);
    const hourPoint: HourPoint = {
      time,
      label: formatHour(time),
      temperature,
      irradiance,
      energy: calculateHourlyEnergy(irradiance, temperature, settings),
      rainProbability: getNumber(forecast.hourly.precipitation_probability?.[index]),
    };
    const currentHours = hoursByDay.get(date) ?? [];
    currentHours.push(hourPoint);
    hoursByDay.set(date, currentHours);
  });

  return forecast.daily.time.map((date: string, index: number) => {
    const hours = hoursByDay.get(date) ?? [];
    return {
      date,
      label: formatDate(date, 'long'),
      shortLabel: formatDate(date, 'short'),
      maxTemperature: getNumber(forecast.daily.temperature_2m_max[index]),
      minTemperature: getNumber(forecast.daily.temperature_2m_min[index]),
      sunrise: formatTime(forecast.daily.sunrise[index]),
      sunset: formatTime(forecast.daily.sunset[index]),
      rainProbability: getNumber(forecast.daily.precipitation_probability_max?.[index]),
      windSpeed: getNumber(forecast.daily.wind_speed_10m_max?.[index]),
      energy: hours.reduce((total: number, hour: HourPoint) => total + hour.energy, 0),
      hours,
    };
  });
};

const csvValue = (value: string | number): string => `"${String(value).replace(/"/g, '""')}"`;
const WATERMARK_TEXT = 'the owner Rayeq assarhan';

const drawRoundedRect = (context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void => {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
};

const drawCanvasText = (context: CanvasRenderingContext2D, text: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'right'): void => {
  context.font = font;
  context.fillStyle = color;
  context.textAlign = align;
  context.textBaseline = 'alphabetic';
  context.fillText(text, x, y);
};

const createInfographicBlob = (settings: SystemSettings, summaries: DaySummary[]): Promise<Blob | null> => new Promise((resolve) => {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1580;
  const context = canvas.getContext('2d');
  if (!context) {
    resolve(null);
    return;
  }

  const width = canvas.width;
  const systemKwp = (settings.panelCount * settings.panelWattage) / 1000;
  const totalEnergy = summaries.reduce((total: number, day: DaySummary) => total + day.energy, 0);
  const peakDay = summaries.length > 0 ? summaries.reduce((peak: DaySummary, day: DaySummary) => day.energy > peak.energy ? day : peak, summaries[0]) : undefined;
  const maxEnergy = Math.max(...summaries.map((day: DaySummary) => day.energy), 1);

  context.fillStyle = '#f5f9ff';
  context.fillRect(0, 0, width, canvas.height);
  const headerGradient = context.createLinearGradient(0, 0, width, 0);
  headerGradient.addColorStop(0, '#062456');
  headerGradient.addColorStop(.58, '#0a4b91');
  headerGradient.addColorStop(1, '#0e82bd');
  context.fillStyle = headerGradient;
  context.fillRect(0, 0, width, 245);
  drawCanvasText(context, 'SOLAR ENERGY REPORT', 1080, 58, '700 17px Space Grotesk, sans-serif', '#a8dff7');
  drawCanvasText(context, 'تقرير الطاقة الشمسية', 1080, 112, '800 42px Cairo, sans-serif', '#ffffff');
  drawCanvasText(context, settings.locationName, 1080, 155, '600 21px Cairo, sans-serif', '#d6edfa');
  drawCanvasText(context, `توقعات 7 أيام • ${new Intl.DateTimeFormat('ar-JO', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}`, 1080, 196, '500 18px Cairo, sans-serif', '#b9dff1');
  context.beginPath();
  context.arc(104, 100, 35, 0, Math.PI * 2);
  context.fillStyle = '#f6b739';
  context.fill();
  drawCanvasText(context, '☼', 104, 116, '500 54px sans-serif', '#062456', 'center');

  const cards = [
    { x: 60, label: 'إجمالي الإنتاج المتوقع', value: `${totalEnergy.toFixed(1)} kWh`, color: '#0b74bd' },
    { x: 420, label: 'أفضل يوم متوقع', value: peakDay ? peakDay.energy.toFixed(1) : '—', detail: peakDay?.label ?? 'لا توجد بيانات', color: '#f09e18' },
    { x: 780, label: 'قدرة المنظومة', value: `${systemKwp.toFixed(2)} kWp`, detail: `${settings.panelCount} لوح × ${settings.panelWattage} واط`, color: '#147f8f' },
  ];
  cards.forEach((card: { x: number; label: string; value: string; detail?: string; color: string }) => {
    drawRoundedRect(context, card.x, 282, 300, 150, 18);
    context.fillStyle = '#ffffff';
    context.fill();
    context.strokeStyle = '#d5e3ef';
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = card.color;
    context.fillRect(card.x, 282, 8, 150);
    drawCanvasText(context, card.label, card.x + 270, 324, '600 17px Cairo, sans-serif', '#53647f');
    drawCanvasText(context, card.value, card.x + 270, 377, '700 30px Space Grotesk, Cairo, sans-serif', '#062356');
    if (card.detail) {
      drawCanvasText(context, card.detail, card.x + 270, 407, '500 14px Cairo, sans-serif', '#8492aa');
    }
  });

  drawCanvasText(context, 'منحنى الإنتاج المتوقع', 1140, 505, '800 25px Cairo, sans-serif', '#062356');
  drawCanvasText(context, `ميل الألواح ${settings.tilt}° • الاتجاه ${settings.azimuth}° • كفاءة النظام ${settings.performanceRatio}%`, 1140, 540, '500 15px Cairo, sans-serif', '#53647f');
  const chartLeft = 90;
  const chartRight = 1110;
  const chartBottom = 730;
  const chartTop = 575;
  context.strokeStyle = '#dce6f1';
  context.lineWidth = 2;
  [chartTop, (chartTop + chartBottom) / 2, chartBottom].forEach((lineY: number) => {
    context.beginPath();
    context.moveTo(chartLeft, lineY);
    context.lineTo(chartRight, lineY);
    context.stroke();
  });
  const barWidth = summaries.length > 0 ? 72 : 0;
  summaries.forEach((day: DaySummary, index: number) => {
    const x = chartLeft + 45 + index * 145;
    const barHeight = (day.energy / maxEnergy) * 125;
    const barGradient = context.createLinearGradient(0, chartBottom - barHeight, 0, chartBottom);
    barGradient.addColorStop(0, '#f6b739');
    barGradient.addColorStop(1, '#0b83c7');
    drawRoundedRect(context, x, chartBottom - barHeight, barWidth, barHeight, 12);
    context.fillStyle = barGradient;
    context.fill();
    drawCanvasText(context, day.energy.toFixed(1), x + barWidth / 2, chartBottom - barHeight - 12, '700 14px Space Grotesk, sans-serif', '#0b4f9b', 'center');
    drawCanvasText(context, day.shortLabel.split('،')[0], x + barWidth / 2, 770, '600 13px Cairo, sans-serif', '#53647f', 'center');
  });

  drawCanvasText(context, 'التوقعات اليومية', 1140, 850, '800 25px Cairo, sans-serif', '#062356');
  summaries.forEach((day: DaySummary, index: number) => {
    const rowY = 890 + index * 82;
    drawRoundedRect(context, 60, rowY, 1080, 62, 12);
    context.fillStyle = index % 2 === 0 ? '#ffffff' : '#eef7fd';
    context.fill();
    drawCanvasText(context, day.label, 1080, rowY + 27, '700 15px Cairo, sans-serif', '#062356');
    drawCanvasText(context, `${Math.round(day.maxTemperature)}° / ${Math.round(day.minTemperature)}°`, 770, rowY + 27, '600 15px Space Grotesk, Cairo, sans-serif', '#147f8f');
    drawCanvasText(context, `${day.energy.toFixed(1)} kWh`, 555, rowY + 27, '700 16px Space Grotesk, sans-serif', '#f09e18');
    drawCanvasText(context, `مطر ${Math.round(day.rainProbability)}%`, 355, rowY + 27, '500 14px Cairo, sans-serif', '#53647f');
    drawCanvasText(context, `رياح ${Math.round(day.windSpeed)} كم/س`, 150, rowY + 27, '500 14px Cairo, sans-serif', '#53647f');
  });

  context.save();
  context.translate(width / 2, 1060);
  context.rotate(-Math.PI / 7);
  drawCanvasText(context, WATERMARK_TEXT, 0, 0, '700 44px Space Grotesk, Cairo, sans-serif', 'rgba(6, 35, 86, .09)', 'center');
  context.restore();
  context.fillStyle = '#062456';
  context.fillRect(0, 1515, width, 65);
  drawCanvasText(context, WATERMARK_TEXT, 600, 1557, '600 17px Space Grotesk, sans-serif', '#ffffff', 'center');
  drawCanvasText(context, 'مصدر البيانات: Open-Meteo Forecast API', 1080, 1557, '500 13px Cairo, sans-serif', '#b9dff1');

  canvas.toBlob((blob: Blob | null) => resolve(blob), 'image/png');
});

function App() {
  const [settings, setSettings] = useState<SystemSettings>(readStoredSettings);
  const [draftSettings, setDraftSettings] = useState<SystemSettings>(readStoredSettings);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [summaries, setSummaries] = useState<DaySummary[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedMode, setSelectedMode] = useState<'energy' | 'irradiance'>('energy');
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isSharing, setIsSharing] = useState<boolean>(false);
  const [shareMessage, setShareMessage] = useState<string>('');

  const systemKwp = (settings.panelCount * settings.panelWattage) / 1000;

  const loadForecast = useCallback(async (signal?: AbortSignal): Promise<void> => {
    setIsLoading(true);
    setErrorMessage('');
    const parameters = new URLSearchParams({
      latitude: String(settings.latitude),
      longitude: String(settings.longitude),
      hourly: 'temperature_2m,global_tilted_irradiance,precipitation_probability,wind_speed_10m',
      daily: 'sunrise,sunset,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max',
      timezone: 'auto',
      forecast_days: '7',
      tilt: String(settings.tilt),
      azimuth: String(settings.azimuth),
    });

    try {
      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${parameters.toString()}`, { signal });
      if (!response.ok) {
        throw new Error('تعذر الوصول إلى خدمة الطقس');
      }
      const rawForecast: unknown = await response.json();
      if (!isForecastResponse(rawForecast)) {
        throw new Error('استجابة الطقس غير مكتملة');
      }
      const nextSummaries = buildSummaries(rawForecast, settings);
      setSummaries(nextSummaries);
      setSelectedDate((currentDate: string) => nextSummaries.some((day: DaySummary) => day.date === currentDate) ? currentDate : nextSummaries[0]?.date || '');
      setLastUpdated(new Date());
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      setErrorMessage('تعذر تحميل بيانات الطقس حالياً. تحقق من الإحداثيات أو حاول تحديث التقرير مرة أخرى.');
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, [settings]);

  useEffect(() => {
    const controller = new AbortController();
    void loadForecast(controller.signal);
    return () => controller.abort();
  }, [loadForecast]);

  const selectedDay = useMemo(
    () => summaries.find((summary: DaySummary) => summary.date === selectedDate) ?? summaries[0],
    [selectedDate, summaries],
  );

  const chartPoints = useMemo(() => {
    if (!selectedDay) {
      return [];
    }
    const maxValue = Math.max(
      ...selectedDay.hours.map((hour: HourPoint) => selectedMode === 'energy' ? hour.energy : hour.irradiance / 10),
      1,
    );
    return selectedDay.hours.map((hour: HourPoint, index: number) => ({
      ...hour,
      value: selectedMode === 'energy' ? hour.energy : hour.irradiance / 10,
      x: selectedDay.hours.length > 1 ? (index / (selectedDay.hours.length - 1)) * 100 : 50,
      y: 88 - ((selectedMode === 'energy' ? hour.energy : hour.irradiance / 10) / maxValue) * 70,
    }));
  }, [selectedDay, selectedMode]);

  const chartLine = chartPoints.map((point: (typeof chartPoints)[number], index: number) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const chartArea = chartPoints.length > 1 ? `${chartLine} L 100 94 L 0 94 Z` : '';
  const currentPoint = hoveredHour === null ? null : chartPoints[hoveredHour];
  const totalEnergy = summaries.reduce((total: number, day: DaySummary) => total + day.energy, 0);
  const peakDay = summaries.length > 0 ? summaries.reduce((peak: DaySummary, day: DaySummary) => day.energy > peak.energy ? day : peak, summaries[0]) : undefined;
  const displayDate = new Intl.DateTimeFormat('ar-JO', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  const openSettings = (): void => {
    setDraftSettings(settings);
    setIsSettingsOpen(true);
  };

  const updateDraft = (key: keyof SystemSettings, value: string): void => {
    if (key === 'locationName') {
      setDraftSettings((current: SystemSettings) => ({ ...current, locationName: value }));
      return;
    }
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) {
      return;
    }
    setDraftSettings((current: SystemSettings) => ({ ...current, [key]: numericValue }));
  };

  const updateDraftCoordinates = (latitude: number, longitude: number): void => {
    setDraftSettings((current: SystemSettings) => ({ ...current, latitude, longitude, locationName: current.locationName === settings.locationName ? 'موقع مخصص' : current.locationName }));
  };

  const useCurrentLocation = (): void => {
    if (!navigator.geolocation) {
      setErrorMessage('المتصفح لا يدعم تحديد الموقع الحالي. أدخل الإحداثيات يدوياً.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position: GeolocationPosition) => updateDraftCoordinates(Number(position.coords.latitude.toFixed(6)), Number(position.coords.longitude.toFixed(6))),
      () => setErrorMessage('لم نتمكن من قراءة موقعك الحالي. تحقق من صلاحية الموقع في المتصفح.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const applySettings = (): void => {
    if (!isValidSettings(draftSettings)) {
      setErrorMessage('تحقق من قيم الإحداثيات ومواصفات المنظومة قبل الحفظ.');
      return;
    }
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(draftSettings));
    } catch {
      setErrorMessage('تعذر حفظ الإعدادات على هذا المتصفح. تحقق من صلاحية التخزين ثم حاول مرة أخرى.');
      return;
    }
    setSettings(draftSettings);
    setIsSettingsOpen(false);
    setHoveredHour(null);
  };

  const resetSettings = (): void => {
    setDraftSettings(DEFAULT_SETTINGS);
  };

  const shareInfographic = async (): Promise<void> => {
    setIsSharing(true);
    setShareMessage('');
    try {
      const blob = await createInfographicBlob(settings, summaries);
      if (!blob) {
        throw new Error('تعذر إنشاء صورة التقرير');
      }
      const filename = `solar-report-${new Date().toISOString().slice(0, 10)}.png`;
      const file = new File([blob], filename, { type: 'image/png' });
      const canShareFile = typeof navigator.share === 'function'
        && typeof navigator.canShare === 'function'
        && navigator.canShare({ files: [file] });
      if (canShareFile) {
        await navigator.share({
          title: 'تقرير الطاقة الشمسية',
          text: `${settings.locationName} • تقرير الطاقة الشمسية للأيام السبعة القادمة`,
          files: [file],
        });
        setShareMessage('تم تجهيز الإنفوجرافيك للمشاركة.');
        return;
      }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
      setShareMessage('تم تنزيل الإنفوجرافيك بصيغة PNG للمشاركة.');
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      setShareMessage('تعذر إنشاء الإنفوجرافيك حالياً. حاول مرة أخرى.');
    } finally {
      setIsSharing(false);
    }
  };

  const exportReport = (): void => {
    const rows = [
      ['الموقع', settings.locationName],
      ['خط العرض', settings.latitude],
      ['خط الطول', settings.longitude],
      ['عدد الألواح', settings.panelCount],
      ['قدرة اللوح بالواط', settings.panelWattage],
      ['سعة البطارية kWh', settings.batteryCapacity],
      ['ميل الألواح', settings.tilt],
      ['الاتجاه Open-Meteo', settings.azimuth],
      [],
      ['اليوم', 'الحرارة العظمى', 'الحرارة الصغرى', 'الإنتاج المتوقع kWh', 'احتمال المطر', 'الرياح كم/س'],
      ...summaries.map((day: DaySummary) => [day.label, day.maxTemperature, day.minTemperature, day.energy.toFixed(3), day.rainProbability, day.windSpeed]),
    ];
    const csv = `\uFEFF${rows.map((row: Array<string | number>) => row.map(csvValue).join(',')).join('\n')}`;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `solar-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <main className="app-shell" dir="rtl">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="page-container">
        <header className="topbar">
          <div className="brand-lockup">
            <div className="brand-mark"><Sun size={25} strokeWidth={2.2} /></div>
            <div><p className="eyebrow">SOLAR ENERGY REPORT</p><h1>تقرير الطاقة الشمسية</h1></div>
          </div>
          <div className="topbar-actions">
            <button className="share-button" type="button" onClick={() => void shareInfographic()} disabled={isSharing || isLoading}><Share2 size={16} /><span>{isSharing ? 'جاري التجهيز...' : 'مشاركة التقرير'}</span></button>
            <button className="location-pill" type="button" onClick={openSettings}><MapPin size={17} /><span>{settings.locationName}</span><ChevronDown size={15} /></button>
            <button className="icon-button" type="button" aria-label="فتح إعدادات التقرير" onClick={openSettings}><Settings2 size={18} /></button>
          </div>
        </header>

        <section className="hero-strip">
          <div><p className="section-kicker">نظرة سريعة على إنتاج منظومتك</p><h2>التقرير الشمسي اليومي</h2><p className="hero-copy">توقعات الإشعاع الشمسي والإنتاج المتوقع للأيام السبعة القادمة</p></div>
          <div className="hero-date"><CalendarDays size={18} /><span>{displayDate}</span></div>
        </section>

        {errorMessage && <div className="error-banner" role="alert"><CircleAlert size={19} /><span>{errorMessage}</span><button type="button" onClick={() => { setErrorMessage(''); void loadForecast(); }}>إعادة المحاولة</button></div>}

        <section className="summary-grid">
          <article className="card peak-card"><div className="card-heading"><span>ذروة الطاقة الشمسية</span><Activity size={19} /></div><div className="peak-content"><div className="ring-chart" style={{ '--ring-progress': `${Math.min(100, Math.round((peakDay?.energy ?? 0) / Math.max(systemKwp * 5, 1) * 100))}%` } as CSSProperties}><div className="ring-inner"><strong>{isLoading ? '--' : Math.round((peakDay?.energy ?? 0) / Math.max(systemKwp * 5, 1) * 100)}%</strong><span>من السعة</span></div></div><div className="peak-copy"><span className="muted-label">أفضل يوم متوقع</span><strong>{isLoading ? 'جاري الحساب...' : peakDay?.label}</strong><small>{isLoading ? '—' : `${peakDay?.energy.toFixed(1)} كيلوواط ساعة`}</small></div></div></article>
          <article className="card temperature-card"><div className="card-heading"><span>درجة الحرارة</span><ThermometerSun size={20} /></div><div className="temperature-row"><div><span className="muted-label">العظمى</span><strong>{isLoading ? '--' : `${Math.round(selectedDay?.maxTemperature ?? 0)}°`}</strong></div><div className="temperature-divider" /><div><span className="muted-label">الصغرى</span><strong className="cool-value">{isLoading ? '--' : `${Math.round(selectedDay?.minTemperature ?? 0)}°`}</strong></div></div><div className="temp-scale"><span /><span /><span /><span /><span /></div><div className="sun-times"><span><Sunrise size={15} /> الشروق <b>{isLoading ? '--' : selectedDay?.sunrise}</b></span><span><Sunset size={15} /> الغروب <b>{isLoading ? '--' : selectedDay?.sunset}</b></span></div></article>
          <article className="card weather-card"><div className="card-heading"><span>احتمال الأمطار</span><CloudRain size={21} /></div><strong className="weather-number">{isLoading ? '--' : `${Math.round(selectedDay?.rainProbability ?? 0)}%`}</strong><div className="progress-track"><span style={{ width: `${Math.min(selectedDay?.rainProbability ?? 0, 100)}%` }} /></div><div className="weather-footer"><span>احتمال هطول المطر</span><CloudRain size={15} /></div></article>
          <article className="card wind-card"><div className="card-heading"><span>سرعة الرياح</span><Wind size={21} /></div><div className="wind-value"><strong>{isLoading ? '--' : Math.round(selectedDay?.windSpeed ?? 0)}</strong><span>كم/س</span></div><div className="wind-lines"><span /><span /><span /></div></article>
        </section>

        <section className="card chart-card"><div className="section-header"><div><div className="card-heading"><span>منحنى الطاقة الشمسية بالساعة</span><Gauge size={19} /></div><p>مقارنة الإشعاع الشمسي والإنتاج المتوقع خلال ساعات النهار</p></div><div className="chart-controls"><div className="segmented-control"><button className={selectedMode === 'energy' ? 'active' : ''} type="button" onClick={() => setSelectedMode('energy')}>الإنتاج kWh</button><button className={selectedMode === 'irradiance' ? 'active' : ''} type="button" onClick={() => setSelectedMode('irradiance')}>الإشعاع %</button></div><span className="date-chip"><CalendarDays size={14} /> {selectedDay?.shortLabel ?? '—'}</span></div></div><div className="days-scroll" aria-label="اختيار اليوم">{summaries.map((day: DaySummary) => <button className={`day-tab ${selectedDay?.date === day.date ? 'selected' : ''}`} type="button" key={day.date} onClick={() => { setSelectedDate(day.date); setHoveredHour(null); }}><span>{day.shortLabel.split('،')[0]}</span><b>{day.energy.toFixed(1)}</b><small>kWh</small></button>)}</div><div className="chart-layout"><div className="chart-wrap">{isLoading ? <div className="chart-loading">جاري جلب البيانات من Open‑Meteo...</div> : chartPoints.length > 0 ? <><div className="chart-y-labels"><span>{selectedMode === 'energy' ? `${systemKwp.toFixed(1)} kWh` : '100%'}</span><span>{selectedMode === 'energy' ? (systemKwp / 2).toFixed(1) : '50%'}</span><span>0</span></div><svg className="solar-chart" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="منحنى الإنتاج الشمسي"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#f6b739" stopOpacity=".43" /><stop offset="1" stopColor="#f6b739" stopOpacity=".03" /></linearGradient><linearGradient id="chartLine" x1="0" x2="1"><stop offset="0" stopColor="#0b74b8" /><stop offset=".55" stopColor="#f4ad24" /><stop offset="1" stopColor="#0b74b8" /></linearGradient></defs><line x1="0" y1="18" x2="100" y2="18" className="grid-line" /><line x1="0" y1="53" x2="100" y2="53" className="grid-line" /><line x1="0" y1="88" x2="100" y2="88" className="grid-line" />{chartArea && <path d={chartArea} fill="url(#chartFill)" />}{chartLine && <path d={chartLine} fill="none" stroke="url(#chartLine)" strokeWidth="1.8" vectorEffect="non-scaling-stroke" />}{chartPoints.map((point: (typeof chartPoints)[number], index: number) => <circle key={point.time} cx={point.x} cy={point.y} r={hoveredHour === index ? 3.2 : 2.1} className={hoveredHour === index ? 'chart-point active' : 'chart-point'} onMouseEnter={() => setHoveredHour(index)} onFocus={() => setHoveredHour(index)} tabIndex={0} aria-label={`${point.label}: ${point.energy.toFixed(2)} كيلوواط ساعة`} />)}</svg><div className="chart-x-labels">{chartPoints.filter((_point: (typeof chartPoints)[number], index: number) => index % 3 === 0 || index === chartPoints.length - 1).map((point: (typeof chartPoints)[number]) => <span key={point.time}>{point.label}</span>)}</div>{currentPoint && <div className="chart-tooltip" style={{ right: `${100 - currentPoint.x}%` }}><strong>{currentPoint.label}</strong><span>{selectedMode === 'energy' ? `${currentPoint.energy.toFixed(2)} kWh` : `${Math.round(currentPoint.irradiance / 10)}% إشعاع`}</span><small>{Math.round(currentPoint.temperature)}° حرارة</small></div>}</> : <div className="empty-state">لا توجد بيانات ساعية لهذا اليوم.</div>}</div><aside className="chart-insight"><div className="insight-icon"><Zap size={21} /></div><span>الإنتاج المتوقع اليوم</span><strong>{isLoading ? '--' : `${selectedDay?.energy.toFixed(1)} kWh`}</strong><small><Sun size={14} /> أعلى إنتاج بين {selectedDay?.sunrise} و {selectedDay?.sunset}</small></aside></div></section>

        <section className="system-strip card"><div className="system-title"><div className="system-icon"><PanelTop size={21} /></div><div><span>إعدادات المنظومة</span><strong>{settings.panelCount} لوح × {settings.panelWattage} واط = {systemKwp.toFixed(2)} كيلوواط</strong></div></div><div className="system-stats"><div><BatteryCharging size={18} /><span>سعة البطارية</span><strong>{settings.batteryCapacity} kWh</strong></div><div><Sun size={18} /><span>إجمالي 7 أيام</span><strong>{isLoading ? '--' : `${totalEnergy.toFixed(1)} kWh`}</strong></div><div><Activity size={18} /><span>متوسط اليوم</span><strong>{isLoading ? '--' : `${(totalEnergy / Math.max(summaries.length, 1)).toFixed(1)} kWh`}</strong></div></div><button className="system-edit-button" type="button" onClick={openSettings}><Settings2 size={16} /> تخصيص</button></section>

        <section className="card forecast-card"><div className="section-header forecast-header"><div><div className="card-heading"><span>التوقعات التفصيلية</span><CloudSun size={19} /></div><p>بيانات الطقس والإشعاع والإنتاج المتوقع لكل يوم</p></div><button className="refresh-button" type="button" onClick={() => void loadForecast()} disabled={isLoading}><RefreshCw size={16} className={isLoading ? 'spin' : ''} /> تحديث التوقعات</button></div><div className="table-wrap"><table><thead><tr><th>اليوم</th><th>الحرارة</th><th>الإشعاع المائل</th><th>الإنتاج المتوقع</th><th>المطر</th><th>الرياح</th></tr></thead><tbody>{summaries.map((day: DaySummary) => <tr className={selectedDay?.date === day.date ? 'current-row' : ''} key={day.date} onClick={() => setSelectedDate(day.date)}><td><strong>{day.label}</strong><small>{day.date === summaries[0]?.date ? 'اليوم' : 'توقعات قادمة'}</small></td><td><b>{Math.round(day.maxTemperature)}°</b><span className="low-temp"> / {Math.round(day.minTemperature)}°</span></td><td><div className="irradiance-cell"><span className="mini-bar"><i style={{ width: `${Math.min(100, (day.energy / Math.max(systemKwp * 5, 1)) * 100)}%` }} /></span><b>{Math.round(Math.min(100, (day.energy / Math.max(systemKwp * 5, 1)) * 100))}%</b></div></td><td><strong className="energy-value">{day.energy.toFixed(1)} <small>kWh</small></strong></td><td><span className="table-icon"><CloudRain size={15} /> {Math.round(day.rainProbability)}%</span></td><td><span className="table-icon"><Wind size={15} /> {Math.round(day.windSpeed)} كم/س</span></td></tr>)}</tbody></table>{isLoading && <div className="table-loading">جاري تجهيز الجدول...</div>}{!isLoading && summaries.length === 0 && <div className="table-loading">لا توجد توقعات متاحة حالياً.</div>}</div></section>

        <footer className="footer-note"><span><LocateFixed size={15} /> {settings.locationName} • تم تحديث التقرير {lastUpdated ? lastUpdated.toLocaleTimeString('ar-JO', { hour: '2-digit', minute: '2-digit' }) : '—'}</span><span>المصدر: Open‑Meteo Forecast API • بدون مفتاح API</span><span className="share-feedback" role="status">{shareMessage}</span><button type="button" className="share-button footer-share" onClick={() => void shareInfographic()} disabled={isSharing || isLoading}><Share2 size={15} /> {isSharing ? 'جاري التجهيز...' : 'مشاركة الإنفوجرافيك'}</button><button type="button" className="download-button" onClick={exportReport}><Download size={15} /> تصدير CSV</button></footer>
      </div>

      {isSettingsOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsSettingsOpen(false); }}><section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title"><div className="modal-header"><div><p className="section-kicker">تخصيص التقرير</p><h2 id="settings-title">بيانات الموقع والمنظومة</h2></div><button className="modal-close" type="button" aria-label="إغلاق الإعدادات" onClick={() => setIsSettingsOpen(false)}><X size={19} /></button></div><div className="settings-body"><div className="settings-section"><div className="settings-section-title"><MapPin size={18} /><div><strong>الموقع</strong><span>اضغط على الخريطة لتحديد نقطة الألواح بدقة</span></div></div><label className="field full-field"><span>اسم الموقع</span><input value={draftSettings.locationName} onChange={(event) => updateDraft('locationName', event.target.value)} placeholder="مثال: منزلي في المفرق" /></label><div className="coordinates-grid"><label className="field"><span>خط العرض</span><input type="number" step="0.000001" min="-90" max="90" value={draftSettings.latitude} onChange={(event) => updateDraft('latitude', event.target.value)} /></label><label className="field"><span>خط الطول</span><input type="number" step="0.000001" min="-180" max="180" value={draftSettings.longitude} onChange={(event) => updateDraft('longitude', event.target.value)} /></label></div><LocationMap latitude={draftSettings.latitude} longitude={draftSettings.longitude} onChange={updateDraftCoordinates} /><button className="outline-action" type="button" onClick={useCurrentLocation}><LocateFixed size={16} /> استخدام موقعي الحالي</button></div><div className="settings-section"><div className="settings-section-title"><PanelTop size={18} /><div><strong>مواصفات النظام</strong><span>تُستخدم مباشرة في حساب الإنتاج المتوقع</span></div></div><div className="settings-grid"><label className="field"><span>عدد الألواح</span><input type="number" min="1" step="1" value={draftSettings.panelCount} onChange={(event) => updateDraft('panelCount', event.target.value)} /></label><label className="field"><span>قدرة اللوح (واط)</span><input type="number" min="1" step="5" value={draftSettings.panelWattage} onChange={(event) => updateDraft('panelWattage', event.target.value)} /></label><label className="field"><span>حجم البطارية (kWh)</span><input type="number" min="0" step="0.1" value={draftSettings.batteryCapacity} onChange={(event) => updateDraft('batteryCapacity', event.target.value)} /></label><label className="field"><span>ميل الألواح (°)</span><input type="number" min="0" max="90" step="1" value={draftSettings.tilt} onChange={(event) => updateDraft('tilt', event.target.value)} /><button className="field-hint" type="button" onClick={() => setDraftSettings((current: SystemSettings) => ({ ...current, tilt: Math.round(Math.abs(current.latitude)) }))}>المثالي للموقع</button></label><label className="field"><span>الاتجاه / السمت (°)</span><input type="number" min="-180" max="180" step="1" value={draftSettings.azimuth} onChange={(event) => updateDraft('azimuth', event.target.value)} /><small className="field-help">0 جنوب، -90 شرق، 90 غرب</small></label><label className="field"><span>كفاءة النظام (%)</span><input type="number" min="1" max="100" step="1" value={draftSettings.performanceRatio} onChange={(event) => updateDraft('performanceRatio', event.target.value)} /></label><label className="field"><span>معامل الحرارة (%/°C)</span><input type="number" min="0" max="2" step="0.05" value={draftSettings.temperatureCoefficient} onChange={(event) => updateDraft('temperatureCoefficient', event.target.value)} /><small className="field-help">الشائع للألواح: 0.35–0.45</small></label></div></div></div><div className="modal-footer"><span className="storage-note">يحفظ هذا التخصيص على هذا المتصفح</span><button className="reset-button" type="button" onClick={resetSettings}>استعادة الافتراضي</button><div><button className="cancel-button" type="button" onClick={() => setIsSettingsOpen(false)}>إلغاء</button><button className="save-button" type="button" onClick={applySettings}><Save size={16} /> حفظ وتحديث التقرير</button></div></div></section></div>}
    </main>
  );
}

export default App;
