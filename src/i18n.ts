import type { ApplianceKind, CloudImpactLevel, EmergencyScenario, ForecastAlert, Language, LoadPresetId, SystemType } from '@/types';

export const DEFAULT_LOCATIONS: Record<Language, string> = {
  ar: 'المفرق، الأردن',
  en: 'Al-Mafraq, Jordan',
};

export const isDefaultLocationName = (name: string): boolean => {
  const normalized = name.trim().toLowerCase();
  return normalized === 'المفرق، الأردن' || normalized === 'al-mafraq, jordan' || normalized === 'custom location' || normalized === 'موقع مخصص';
};

export const formatLocalizedLocation = (name: string, lang: Language): string => {
  if (name.trim() === 'المفرق، الأردن' || name.trim().toLowerCase() === 'al-mafraq, jordan') {
    return DEFAULT_LOCATIONS[lang];
  }
  if (name.trim() === 'موقع مخصص' || name.trim().toLowerCase() === 'custom location') {
    return lang === 'ar' ? 'موقع مخصص' : 'Custom Location';
  }
  return name;
};

export const localeForLang = (lang: Language): string => (lang === 'ar' ? 'ar-JO' : 'en-US');

export const formatHour = (time: string, lang: Language): string => {
  const hour = Number(time.slice(11, 13));
  const minute = time.slice(14, 16);
  const h12 = hour % 12 || 12;
  if (lang === 'ar') {
    return `${h12}:${minute} ${hour >= 12 ? 'م' : 'ص'}`;
  }
  return `${h12}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`;
};

export const formatHourCompact = (time: string, lang: Language): string => {
  const hour = Number(time.slice(11, 13));
  const h12 = hour % 12 || 12;
  if (lang === 'ar') {
    return `${h12}${hour >= 12 ? 'م' : 'ص'}`;
  }
  return `${h12}${hour >= 12 ? 'p' : 'a'}`;
};

export const formatDate = (date: string, weekday: 'long' | 'short', lang: Language): string =>
  new Intl.DateTimeFormat(localeForLang(lang), { weekday, day: 'numeric', month: 'short' }).format(
    new Date(`${date}T12:00:00`),
  );

export const formatWeekdayShort = (date: string, lang: Language): string =>
  new Intl.DateTimeFormat(localeForLang(lang), { weekday: 'short' }).format(new Date(`${date}T12:00:00`));

export const formatTime = (time: string, lang: Language): string => {
  const [hourPart, minute] = time.slice(11, 16).split(':');
  const hour = Number(hourPart);
  const h12 = hour % 12 || 12;
  if (lang === 'ar') {
    return `${h12}:${minute} ${hour >= 12 ? 'م' : 'ص'}`;
  }
  return `${h12}:${minute} ${hour >= 12 ? 'PM' : 'AM'}`;
};

export const formatClock = (date: Date, lang: Language): string =>
  date.toLocaleTimeString(localeForLang(lang), { hour: '2-digit', minute: '2-digit' });

export const formatDisplayDate = (date: Date, lang: Language): string =>
  new Intl.DateTimeFormat(localeForLang(lang), { day: 'numeric', month: 'long', year: 'numeric' }).format(date);

export type Translation = {
  documentTitle: string;
  brandEyebrow: string;
  brandTitle: string;
  saasBadge: string;
  autoSyncLabel: string;
  langSwitch: string;
  shareReport: string;
  exportInfographic: string;
  preparing: string;
  openSettingsAria: string;
  emergencyQuickBtn: string;

  heroKicker: string;
  heroTitle: string;
  heroCopy: string;
  liveUpdatedPrefix: string;

  peakEnergyTitle: string;
  ofCapacity: string;
  bestExpectedDay: string;
  calculating: string;
  kwhUnit: string;
  kwhLong: string;
  kwUnit: string;

  temperatureTitle: string;
  high: string;
  low: string;
  sunrise: string;
  sunset: string;

  weatherImpactTitle: string;
  cloudCover: string;
  tiltedIrradiance: string;
  peakIrradiance: string;
  rainChance: string;
  windSpeed: string;
  windUnit: string;
  heatDerating: string;
  cloudImpact: Record<CloudImpactLevel, { label: string; desc: string }>;

  chartTitle: string;
  chartSubtitle: string;
  modeEnergy: string;
  modeIrradiance: string;
  modeCloud: string;
  selectDayAria: string;
  chartLoading: string;
  noHourlyData: string;
  chartExpectedToday: string;
  peakWindowText: (start: string, end: string) => string;
  peakOutputLabel: (time: string, value: string) => string;
  tooltipIrradiance: (val: number) => string;
  tooltipCloud: (val: number) => string;
  tooltipTemp: (val: number) => string;

  systemSettingsLabel: string;
  systemSummary: (count: number, watt: number, kwp: string) => string;
  batteryCapacityLabel: string;
  baseLoadLabel: string;
  total7Days: string;
  dailyAverage: string;
  customize: string;

  // Smart Load Advisor
  advisorTitle: string;
  advisorSubtitle: string;
  advisorSurplusLabel: string;
  advisorBaseLoadAdjust: string;
  advisorMoodOptimal: string;
  advisorMoodBalanced: string;
  advisorMoodWeak: string;
  advisorWeakHint: (bestDay: string, gainPct: number) => string;
  advisorSwitchBestDay: string;
  statusOptimal: string;
  statusPartial: string;
  statusDefer: string;
  solarCoverage: string;
  recommendedWindow: string;
  deferAdvice: (dayLabel: string) => string;
  deferGeneral: string;
  optimalAdvice: string;
  partialAdvice: (needed: string) => string;
  applianceKinds: Record<ApplianceKind, { name: string; desc: string }>;

  // System type & battery knobs
  systemTypeLabel: string;
  systemTypeHint: string;
  systemTypes: Record<SystemType, { label: string; short: string; desc: string }>;
  batterySectionTitle: string;
  batteryDodLabel: string;
  batteryDodHelp: string;
  batteryEfficiencyLabel: string;
  batteryEfficiencyHelp: string;
  batteryInitialSocLabel: string;
  batteryInitialSocHelp: string;

  // Appliance editor
  appliancesSection: string;
  appliancesSectionHint: string;
  applianceAdd: string;
  applianceNameLabel: string;
  applianceNamePlaceholder: string;
  applianceKindLabel: string;
  appliancePowerLabel: string;
  applianceDurationLabel: string;
  applianceDailyKwh: (kwh: string) => string;
  applianceRemove: string;
  applianceEssentialLabel: string;
  applianceEssentialHelp: string;
  applianceLimitHint: string;
  applianceManage: string;

  // Energy flow card
  flowTitle: string;
  flowSubtitle: string;
  flowConsumptionTitle: string;
  flowProductionTitle: string;
  flowSolarDirect: string;
  flowBattery: string;
  flowGrid: string;
  flowUnmet: string;
  flowExport: string;
  flowCurtailed: string;
  flowSelfConsumption: string;
  flowSelfSufficiency: string;
  flowLoadTotal: string;
  flowSolarTotal: string;
  flowBatteryCycle: (start: number, end: number) => string;
  flowSocNow: (soc: number) => string;
  flowNoteOffgrid: string;
  flowNoteGridtied: string;
  flowNoteHybrid: string;
  flowEmpty: string;
  flowSummary: (covered: string, total: string, pct: number) => string;

  // Editable load schedule
  loadPresetLabel: string;
  loadPresets: Record<LoadPresetId, { label: string; desc: string }>;
  loadCustomPreset: string;
  loadEditTimeLabel: string;
  loadAutoPick: string;
  loadWhyTitle: string;
  loadShareBtn: string;
  loadShareModalTitle: string;
  loadShareModalNote: string;
  loadPlanSummary: (covered: string, total: string, pct: number) => string;
  loadPlanGridNote: (kwh: string) => string;
  loadReasonFullSolar: string;
  loadReasonPartialSolar: (kwh: string) => string;
  loadReasonLowSurplus: (kwh: string) => string;
  loadReasonPeak: (time: string) => string;
  loadReasonStagger: (name: string) => string;
  loadReasonHeat: (temp: number) => string;
  loadReasonLate: string;
  loadInfoTitle: string;
  loadInfoSubtitle: string;
  loadInfoTotal: string;
  loadInfoCovered: string;
  loadInfoGrid: string;
  loadInfoTimeline: string;
  loadInfoWhy: string;
  loadInfoFooter: string;
  loadInfoZeroGrid: string;

  // Theme & PWA
  themeToLight: string;
  themeToDark: string;
  installApp: string;
  installAppHint: string;
  installIosHint: string;
  installDone: string;
  chartLegendLow: string;
  chartLegendHigh: string;

  // Alerts & Disclaimer
  alertsHeading: string;
  errorRetry: string;
  fetchError: string;
  serviceError: string;
  incompleteError: string;
  geoUnsupported: string;
  geoDenied: string;
  invalidSettings: string;
  storageError: string;
  alertText: (alert: ForecastAlert, dayLabel?: string) => { title: string; body: string };

  disclaimerTitle: string;
  disclaimerMarginLabel: string;
  disclaimerBody: (margin: number) => string;
  disclaimerConfidenceHigh: string;
  disclaimerConfidenceMedium: string;
  disclaimerConfidenceLow: string;

  // Emergency Simulator
  emergencyTitle: string;
  emergencySubtitle: string;
  emergencyStartBtn: string;
  emergencyResetBtn: string;
  emergencyActiveBadge: string;
  emergencyStandbyBadge: string;
  emergencyScenarioLabel: string;
  emergencyScenarios: Record<EmergencyScenario, { label: string; desc: string; startSoc: number; sunFactor: number }>;
  emergencyBatterySoc: string;
  emergencyPowerSaved: string;
  emergencyActiveLoad: string;
  emergencyEstRuntime: string;
  emergencyHoursUnit: string;
  emergencyEssentialGroup: string;
  emergencyNonEssentialGroup: string;
  emergencyShedBadge: string;
  emergencyProtectedBadge: string;
  emergencyManualOn: string;
  emergencyLogTitle: string;
  emergencyIdleHint: string;
  emergencyNoEssential: string;
  emergencyNoNonEssential: string;
  emergencyCapacityRef: (kwh: number) => string;
  emergencyLogEvents: {
    triggered: (scenario: string, soc: number) => string;
    shedding: (name: string, kw: string) => string;
    stabilized: (saved: string, runtime: string) => string;
    manualToggleOn: (name: string) => string;
    manualToggleOff: (name: string) => string;
    reset: string;
  };

  // Forecast Table
  forecastTitle: string;
  forecastSubtitle: string;
  refreshBtn: string;
  colDay: string;
  colTemp: string;
  colCloud: string;
  colIrradiance: string;
  colEnergy: string;
  colRain: string;
  colWind: string;
  todayBadge: string;
  upcomingBadge: string;
  tableLoading: string;
  noForecasts: string;

  // Footer
  shareDone: string;
  downloadDone: string;
  shareFailed: string;

  // Infographic Modal & Canvas
  infographicModalKicker: string;
  infographicModalTitle: string;
  infographicModalNote: string;
  closePreviewAria: string;
  infographicDownloadBtn: string;
  infographicShareBtn: string;
  infographicLoading: string;
  infographicHeaderEyebrow: string;
  infographicDailyReport: string;
  infographicGeneratedAt: string;
  infographicCloudLabel: string;
  infographicIrradianceLabel: string;
  infographicRainLabel: string;
  infographicWindLabel: string;
  infographicChartTitle: string;
  infographicLoadsTitle: string;
  infographicSystemFooter: (count: number, watt: number, kwp: string, battery: number | null) => string;
  infographicErrorNote: (margin: number) => string;
  infographicDeferBadge: string;
  infographicBestBadge: string;

  // Settings modal
  settingsKicker: string;
  settingsTitle: string;
  closeSettingsAria: string;
  locationSection: string;
  locationMapHint: string;
  locationNameLabel: string;
  locationNamePlaceholder: string;
  latitudeLabel: string;
  longitudeLabel: string;
  mapAriaLabel: string;
  useCurrentLocation: string;
  systemSection: string;
  systemSectionHint: string;
  panelCountLabel: string;
  panelWattageLabel: string;
  batteryInputLabel: string;
  gridTiedNoBattery: string;
  baseLoadInputLabel: string;
  baseLoadHelp: string;
  tiltLabel: string;
  optimalForLocation: string;
  azimuthLabel: string;
  azimuthHelp: string;
  prLabel: string;
  tempCoeffLabel: string;
  tempCoeffHelp: string;
  storageNote: string;
  resetDefaults: string;
  cancel: string;
  saveAndUpdate: string;
};

export const translations: Record<Language, Translation> = {
  ar: {
    documentTitle: 'مساعد الطاقة الشمسية الذكي | Solar SaaS',
    brandEyebrow: 'SOLAR AI ASSISTANT • SAAS',
    brandTitle: 'مساعد الطاقة الشمسية الذكي',
    saasBadge: 'سحابي',
    autoSyncLabel: 'تحديث تلقائي نشط',
    langSwitch: 'EN',
    shareReport: 'مشاركة',
    exportInfographic: 'تصدير إنفوجرافيك اليوم',
    preparing: 'جاري التجهيز...',
    openSettingsAria: 'فتح إعدادات المنظومة',
    emergencyQuickBtn: 'محاكاة طوارئ',

    heroKicker: 'تحليل سحابي فوري لإنتاج منظومتك وإدارة الأحمال',
    heroTitle: 'تقرير الطاقة والمساعد اليومي',
    heroCopy: 'يتحدث تلقائياً عند الفتح ليعرض توقعات الإشعاع، الغطاء السحابي، وأفضل أوقات التشغيل للأجهزة الثقيلة.',
    liveUpdatedPrefix: 'آخر مزامنة:',

    peakEnergyTitle: 'ذروة الطاقة الشمسية',
    ofCapacity: 'من السعة',
    bestExpectedDay: 'أفضل يوم متوقع',
    calculating: 'جاري الحساب...',
    kwhUnit: 'kWh',
    kwhLong: 'كيلوواط ساعة',
    kwUnit: 'kW',

    temperatureTitle: 'درجة الحرارة والشروق',
    high: 'العظمى',
    low: 'الصغرى',
    sunrise: 'الشروق',
    sunset: 'الغروب',

    weatherImpactTitle: 'مؤشر الطقس والإشعاع',
    cloudCover: 'الغطاء السحابي',
    tiltedIrradiance: 'متوسط الإشعاع المائل',
    peakIrradiance: 'الذروة',
    rainChance: 'احتمال الأمطار',
    windSpeed: 'سرعة الرياح',
    windUnit: 'كم/س',
    heatDerating: 'فقد الحرارة',
    cloudImpact: {
      optimal: { label: 'أداء مثالي', desc: 'سماء صافية وتأثير سحابي ضئيل على الإنتاج' },
      moderate: { label: 'تأثير متوسط', desc: 'غيوم متفرقة قد تقلل الإنتاج مؤقتاً خلال النهار' },
      heavy: { label: 'تأثير مرتفع', desc: 'غطاء سحابي كثيف يخفض الإشعاع؛ راقب الأحمال الثقيلة' },
    },

    chartTitle: 'منحنى الإنتاج والإشعاع والغيوم',
    chartSubtitle: 'مقارنة الإنتاج المتوقع والإشعاع الشمسي وتأثير الغطاء السحابي بالساعة',
    modeEnergy: 'الإنتاج kWh',
    modeIrradiance: 'الإشعاع W/m²',
    modeCloud: 'الغيوم %',
    selectDayAria: 'اختيار اليوم',
    chartLoading: 'جاري جلب البيانات السحابية من Open‑Meteo...',
    noHourlyData: 'لا توجد بيانات ساعية لهذا اليوم.',
    chartExpectedToday: 'إجمالي اليوم المحدد',
    peakWindowText: (start, end) => `النافذة الشمسية: ${start} – ${end}`,
    peakOutputLabel: (time, value) => `أعلى ذروة عند ${time} (${value} kWh)`,
    tooltipIrradiance: (val) => `${Math.round(val)} W/m² إشعاع`,
    tooltipCloud: (val) => `${Math.round(val)}% غيوم`,
    tooltipTemp: (val) => `${Math.round(val)}° حرارة`,

    systemSettingsLabel: 'إعدادات المنظومة',
    systemSummary: (count, watt, kwp) => `${count} لوح × ${watt} واط = ${kwp} كيلوواط`,
    batteryCapacityLabel: 'سعة البطارية',
    baseLoadLabel: 'الحمل الأساسي',
    total7Days: 'إجمالي 7 أيام',
    dailyAverage: 'متوسط اليوم',
    customize: 'تخصيص',

    advisorTitle: 'إدارة الأحمال الذكية',
    advisorSubtitle: 'خوارزمية جدولة تقترح أنسب وقت لتشغيل الأحمال الثقيلة بناءً على فائض الطاقة المتوقع',
    advisorSurplusLabel: 'فائض اليوم المتاح',
    advisorBaseLoadAdjust: 'الحمل الأساسي للمنزل (kW)',
    advisorMoodOptimal: 'يوم ممتاز لتشغيل الأحمال الثقيلة بكفاءة شمسية عالية',
    advisorMoodBalanced: 'فائض متوسط — وزّع تشغيل الأجهزة حول ساعات الذروة',
    advisorMoodWeak: 'إنتاجية ضعيفة متوقعة — يُنصح بتأجيل الأحمال الثقيلة لتفادي استنزاف البطارية',
    advisorWeakHint: (bestDay, gainPct) => `أفضل بديل قادم: ${bestDay} (إنتاج أعلى بنسبة +${gainPct}%)`,
    advisorSwitchBestDay: 'عرض أفضل يوم',
    statusOptimal: 'وقت أمثل',
    statusPartial: 'تغطية جزئية',
    statusDefer: 'يُنصح بالتأجيل',
    solarCoverage: 'التغطية الشمسية',
    recommendedWindow: 'أفضل نافذة',
    deferAdvice: (dayLabel) => `الإنتاج ضعيف؛ أجّل التشغيل إلى ${dayLabel} لتوفير البطارية.`,
    deferGeneral: 'فائض الطاقة منخفض؛ أجّل التشغيل أو قسّم الاستهلاك.',
    optimalAdvice: 'فائض شمسي كافٍ لتغطية التشغيل بالكامل دون ضغط على البطارية.',
    partialAdvice: (needed) => `يحتاج دعماً إضافياً يقارب ${needed} kWh من البطارية أو الشبكة.`,
    applianceKinds: {
      washer: { name: 'الغسالة', desc: 'دورة غسيل كاملة' },
      dishwasher: { name: 'الجلاية', desc: 'غسيل وتجفيف' },
      water_heater: { name: 'سخان المياه', desc: 'تسخين كهربائي' },
      ev_charger: { name: 'شحن السيارة الكهربائية', desc: 'شحن منزلي متوسط' },
      ac: { name: 'المكيف', desc: 'تبريد أو تدفئة' },
      fridge: { name: 'الثلاجة', desc: 'تشغيل مستمر' },
      oven: { name: 'الفرن الكهربائي', desc: 'طهي' },
      pump: { name: 'مضخة المياه', desc: 'رفع أو ري' },
      other: { name: 'جهاز آخر', desc: 'حمل مخصص' },
    },

    systemTypeLabel: 'نوع نظام الطاقة',
    systemTypeHint: 'اختر التوصيلة الفعلية لمنظومتك — يتغير بها حساب الفائض والبيع والشراء',
    systemTypes: {
      offgrid: {
        label: 'منفصل عن الشبكة',
        short: 'منفصل',
        desc: 'الفائض يُخزَّن في البطارية ويُستهلك ليلاً منها، ولا بيع ولا شراء من الشبكة',
      },
      gridtied: {
        label: 'متصل بالشبكة',
        short: 'متصل',
        desc: 'الفائض النهاري يُباع للشبكة، والاستهلاك الليلي يُشترى منها (بدون بطارية)',
      },
      hybrid: {
        label: 'هايبرد',
        short: 'هايبرد',
        desc: 'يستهلك من الشمس ويخزّن الفائض، ويبيع ما زاد عن البطارية، ويشتري عند فراغها',
      },
    },
    batterySectionTitle: 'إعدادات البطارية',
    batteryDodLabel: 'عمق التفريغ المسموح (%)',
    batteryDodHelp: 'النسبة القابلة للاستخدام من سعة البطارية قبل الفصل',
    batteryEfficiencyLabel: 'الكفاءة الذهاب والعودة (%)',
    batteryEfficiencyHelp: 'تشمل خسائر الشحن والتفريغ والتحويل',
    batteryInitialSocLabel: 'نسبة الشحن بداية اليوم (%)',
    batteryInitialSocHelp: 'نقطة البداية لشحن البطارية عند حساب تدفق الطاقة',

    appliancesSection: 'الأجهزة الكهربائية',
    appliancesSectionHint: 'أضف أجهزتك وحدّد قدرتها ومدة تشغيلها — تُحسب ضمن استهلاك اليوم وخطة التشغيل',
    applianceAdd: 'إضافة جهاز',
    applianceNameLabel: 'اسم الجهاز',
    applianceNamePlaceholder: 'اتركه فارغاً لاستخدام اسم النوع',
    applianceKindLabel: 'النوع',
    appliancePowerLabel: 'القدرة (kW)',
    applianceDurationLabel: 'المدة (ساعة)',
    applianceDailyKwh: (kwh) => `${kwh} kWh يومياً`,
    applianceRemove: 'حذف',
    applianceEssentialLabel: 'حمل حرج',
    applianceEssentialHelp: 'الأحمال الحرجة لا تُفصل تلقائياً في محاكي الطوارئ (مثل الثلاجة والراوتر).',
    applianceLimitHint: 'حتى ١٢ جهازاً، بقدرة قصوى ٢٠ kW ومدة ١٢ ساعة لكل جهاز.',
    applianceManage: 'إدارة الأجهزة',

    flowTitle: 'تدفق الطاقة اليوم',
    flowSubtitle: 'كيف تُغطّى أحمالك، وأين يذهب كل كيلوواط تنتجه الألواح — حسب نوع النظام المختار',
    flowConsumptionTitle: 'مصادر تغطية الاستهلاك',
    flowProductionTitle: 'مصير الإنتاج الشمسي',
    flowSolarDirect: 'شمسي مباشر',
    flowBattery: 'من البطارية',
    flowGrid: 'من الشبكة',
    flowUnmet: 'غير مغطّى',
    flowExport: 'مُصدَّر للشبكة',
    flowCurtailed: 'فائض مُهدر',
    flowSelfConsumption: 'نسبة الاستهلاك الذاتي',
    flowSelfSufficiency: 'نسبة الاكتفاء الذاتي',
    flowLoadTotal: 'إجمالي الاستهلاك',
    flowSolarTotal: 'إجمالي الإنتاج',
    flowBatteryCycle: (start, end) => `البطارية: تبدأ ${start}% وتنتهي ${end}%`,
    flowSocNow: (soc) => `شحن البطارية الآن ${soc}%`,
    flowNoteOffgrid: 'لا يوجد بيع ولا شراء من الشبكة؛ الفائض الذي يتجاوز البطارية يُهدر، والعجز الليلي يبقى غير مغطى.',
    flowNoteGridtied: 'بدون بطارية: كل فائض نهاري يُباع، وكل استهلاك ليلي يُشترى من الشبكة.',
    flowNoteHybrid: 'البطارية أولاً ثم الشبكة: يُباع الفائض عن البطارية نهاراً، ويُشترى النقص بعد فراغها ليلاً.',
    flowEmpty: 'لا توجد بيانات كافية لحساب تدفق الطاقة.',
    flowSummary: (covered, total, pct) => `غطّت المنظومة ${covered} من ${total} kWh (${pct}%)`,

    loadPresetLabel: 'خطة التشغيل المقترحة',
    loadPresets: {
      smart: { label: 'الذكية', desc: 'توزيع تلقائي يوازن بين الفائض الشمسي ومنع تزامن الأحمال' },
      noon: { label: 'حول الذروة', desc: 'تجميع التشغيل في أقوى ساعات الإنتاج' },
      morning: { label: 'صباحية', desc: 'تبدأ من أول إشعاع قوي قبل اشتداد الحرارة' },
      evening: { label: 'مسائية', desc: 'بعد العصر — مناسبة لمن يعود للمنزل متأخراً' },
      max: { label: 'أقصى توفير', desc: 'كل جهاز في أفضل ساعة له دون مراعاة التوزيع' },
    },
    loadCustomPreset: 'خطة مخصصة',
    loadEditTimeLabel: 'وقت البدء',
    loadAutoPick: 'اختيار أفضل وقت',
    loadWhyTitle: 'لماذا هذا الوقت؟',
    loadShareBtn: 'مشاركة الجدول كإنفوجرافيك',
    loadShareModalTitle: 'معاينة إنفوجرافيك جدول الأحمال',
    loadShareModalNote: 'ملصق عمودي 1080×1920 جاهز للإرسال على واتساب مع سبب اختيار كل وقت.',
    loadPlanSummary: (covered, total, pct) => `التغطية الشمسية للخطة: ${covered} من ${total} kWh (${pct}%)`,
    loadPlanGridNote: (kwh) => `يُسحب ${kwh} kWh من البطارية أو الشبكة`,
    loadReasonFullSolar: 'الفائض الشمسي يغطي الجهاز بالكامل دون سحب من البطارية أو الشبكة.',
    loadReasonPartialSolar: (kwh) => `تغطية شمسية جيدة، والفارق ${kwh} kWh يُسحب من البطارية أو الشبكة.`,
    loadReasonLowSurplus: (kwh) => `الفائض ضعيف في هذه الساعة؛ يحتاج ${kwh} kWh إضافية — جرّب وقتاً أقرب للظهيرة.`,
    loadReasonPeak: (time) => `يتقاطع مع ذروة الإنتاج (${time}).`,
    loadReasonStagger: (name) => `موزّع بعد «${name}» لتجنّب التحميل المتزامن على العاكس.`,
    loadReasonHeat: (temp) => `حرارة السطح تصل ${temp}°، والتبكير يقلّل فقد الألواح الحراري.`,
    loadReasonLate: 'بعد العصر يتراجع الإنتاج، لذا يُفضّل نقل الأحمال الثقيلة قبل 4 م.',
    loadInfoTitle: 'خطة تشغيل الأحمال',
    loadInfoSubtitle: 'جدول عائلي مبني على توقعات الشمس',
    loadInfoTotal: 'إجمالي الأحمال',
    loadInfoCovered: 'مغطى بالشمس',
    loadInfoGrid: 'بطارية / شبكة',
    loadInfoTimeline: 'الخط الزمني لليوم',
    loadInfoWhy: 'لماذا هذه الأوقات؟',
    loadInfoFooter: 'شارك الجدول مع أسرتك ليعرف الجميع وقت تشغيل كل جهاز',
    loadInfoZeroGrid: 'كل الأحمال مغطاة تقريباً بالطاقة الشمسية — دون سحب من الشبكة',
    themeToLight: 'الوضع النهاري',
    themeToDark: 'الوضع الليلي',
    installApp: 'تثبيت التطبيق',
    installAppHint: 'ثبّت المساعد على جهازك ليعمل كتطبيق مستقل',
    installIosHint: 'من Safari: زر المشاركة ← إضافة إلى الشاشة الرئيسية',
    installDone: 'تم تثبيت التطبيق على جهازك.',
    chartLegendLow: 'إنتاج منخفض',
    chartLegendHigh: 'إنتاج مرتفع',

    alertsHeading: 'تنبيهات تغيّر التوقعات',
    errorRetry: 'إعادة المحاولة',
    fetchError: 'تعذر تحميل بيانات الطقس حالياً. تحقق من الإحداثيات أو أعد المحاولة.',
    serviceError: 'تعذر الوصول إلى خدمة الطقس',
    incompleteError: 'استجابة الطقس غير مكتملة',
    geoUnsupported: 'المتصفح لا يدعم تحديد الموقع الحالي. أدخل الإحداثيات يدوياً.',
    geoDenied: 'لم نتمكن من قراءة موقعك الحالي. تحقق من صلاحية الموقع في المتصفح.',
    invalidSettings: 'تحقق من قيم الإحداثيات ومواصفات المنظومة قبل الحفظ.',
    storageError: 'تعذر حفظ الإعدادات على هذا المتصفح.',
    alertText: (alert, dayLabel) => {
      const target = dayLabel || alert.date || '';
      if (alert.kind === 'snapshot_shift') {
        const up = (alert.deltaPct ?? 0) > 0;
        return {
          title: 'تغيّر ملحوظ عن التنبؤ السابق',
          body: `توقعات يوم ${target} ${up ? 'ارتفعت' : 'انخفضت'} بنسبة ${Math.abs(alert.deltaPct ?? 0)}% مقارنة بآخر مزامنة محفوظة.`,
        };
      }
      if (alert.kind === 'day_drop') {
        return {
          title: 'انخفاض حاد بين الأيام',
          body: `من المتوقع تراجع إنتاج يوم ${target} بنسبة ${Math.abs(alert.deltaPct ?? 0)}% مقارنة باليوم السابق. خطّط للأحمال مسبقاً.`,
        };
      }
      if (alert.kind === 'cloud_swing') {
        return {
          title: 'تقلّب سريع بالغطاء السحابي',
          body: `تذبذب حاد بالغيوم/الإشعاع متوقع حوالي ${alert.timeLabel ?? ''} قد يسبب هبوطاً مفاجئاً بالطاقة (بنسبة تصل إلى ${alert.value ?? 0}%).`,
        };
      }
      if (alert.kind === 'heat_derating') {
        return {
          title: 'تأثير الحرارة المرتفعة على الألواح',
          body: `الحرارة العظمى (${alert.value ?? 0}°م) تقلّل كفاءة التحويل مؤقتاً خلال منتصف النهار.`,
        };
      }
      return {
        title: 'تحذير طقس مؤثر على المنظومة',
        body: `احتمال أمطار أو رياح مرتفعة يوم ${target} (${alert.value ?? 0}%)؛ يُنصح بحماية الأحمال والبطارية.`,
      };
    },

    disclaimerTitle: 'الشفافية وإخلاء المسؤولية ونسبة الخطأ الاحتمالي',
    disclaimerMarginLabel: 'نسبة الخطأ المتوقعة لليوم:',
    disclaimerBody: (margin) =>
      `تُعد هذه التوقعات تقديرية وتعتمد على نماذج الطقس المفتوحة (Open‑Meteo) مع نسبة خطأ احتمالي تقارب ±${margin}% بناءً على كثافة الغيوم واحتمال الأمطار. قد يختلف الإنتاج الفعلي بسبب الغبار على الألواح، الظلال المحلية، زاوية التثبيت الفعلية، أو حالة البطارية والإنفرتر. لا تُغني البيانات عن أنظمة الحماية الكهربائية الفعلية.`,
    disclaimerConfidenceHigh: 'موثوقية عالية',
    disclaimerConfidenceMedium: 'موثوقية متوسطة',
    disclaimerConfidenceLow: 'تذبذب مرتفع',

    emergencyTitle: 'محاكاة الطوارئ وحماية البطارية التفاعلية',
    emergencySubtitle: 'اختبر كيف يقوم النظام بأتمتة فصل الأحمال غير الضرورية فوراً لحماية البطارية وتمديد زمن التشغيل عند الأزمات',
    emergencyStartBtn: 'تفعيل محاكاة الطوارئ',
    emergencyResetBtn: 'إنهاء المحاكاة واستعادة الأحمال',
    emergencyActiveBadge: 'وضع الحماية نشط',
    emergencyStandbyBadge: 'وضع الجاهزية (طبيعي)',
    emergencyScenarioLabel: 'سيناريو المحاكاة:',
    emergencyScenarios: {
      low_battery: { label: 'انخفاض حرج بالبطارية (18%)', desc: 'يُفعّل فصل الأحمال الثقيلة فوراً لإيقاف الاستنزاف', startSoc: 18, sunFactor: 0.25 },
      cloud_drop: { label: 'هبوط مفاجئ بالإشعاع (-65%)', desc: 'مرور غيوم كثيفة يخفض التوليد فجأة ويختبر الاستجابة', startSoc: 32, sunFactor: 0.35 },
      grid_outage: { label: 'انقطاع الشبكة الكهربائية', desc: 'الاعتماد الكامل على البطارية مع تأمين الأحمال الحرجة فقط', startSoc: 44, sunFactor: 0.1 },
    },
    emergencyBatterySoc: 'شحن البطارية المحاكى',
    emergencyPowerSaved: 'القدرة الموفَّرة فوراً',
    emergencyActiveLoad: 'الحمل المتبقي',
    emergencyEstRuntime: 'الزمن المتبقي التقديري',
    emergencyHoursUnit: 'ساعة',
    emergencyEssentialGroup: 'أحمال حرجة (محمية وتبقى قيد التشغيل)',
    emergencyNonEssentialGroup: 'أحمال غير ضرورية (فصل تلقائي فوري)',
    emergencyShedBadge: 'مفصول تلقائياً',
    emergencyProtectedBadge: 'محمي ويعمل',
    emergencyManualOn: 'يعمل',
    emergencyLogTitle: 'سجل الأتمتة الفوري',
    emergencyIdleHint: 'اضغط «تفعيل محاكاة الطوارئ» لمشاهدة تسلسل فصل الأحمال التلقائي وقياس الساعات المضافة للبطارية.',
    emergencyNoEssential: 'لم تحدّد أي جهاز كحمل حرج. افتح الإعدادات وفعّل «حمل حرج» على الأجهزة التي لا تريد فصلها.',
    emergencyNoNonEssential: 'كل أجهزتك محدّدة كأحمال حرجة، لذلك لا يوجد ما يُفصل تلقائياً.',
    emergencyCapacityRef: (kwh) => `${kwh} kWh (مرجع أدنى)`,
    emergencyLogEvents: {
      triggered: (scenario, soc) => `تم رصد حالة طوارئ: ${scenario} (الشحن ${soc}%).`,
      shedding: (name, kw) => `أتمتة الفصل: تم إيقاف «${name}» وتوفير ${kw} kW.`,
      stabilized: (saved, runtime) => `استقر النظام — تم توفير ${saved} kW وتمديد التشغيل إلى نحو ${runtime} ساعة.`,
      manualToggleOn: (name) => `تحكم يدوي: إعادة تشغيل «${name}» وإعادة حساب الزمن المتبقي.`,
      manualToggleOff: (name) => `تحكم يدوي: فصل «${name}» لتخفيف الحمل على البطارية.`,
      reset: 'تم إنهاء المحاكاة واستعادة الحالة الطبيعية لجميع الأحمال.',
    },

    forecastTitle: 'التوقعات التفصيلية لـ 7 أيام',
    forecastSubtitle: 'انقر على أي يوم لعرض منحناه الساعي وتوصيات إدارة الأحمال والإنفوجرافيك الخاص به',
    refreshBtn: 'تحديث التوقعات',
    colDay: 'اليوم',
    colTemp: 'الحرارة',
    colCloud: 'الغيوم',
    colIrradiance: 'الإشعاع',
    colEnergy: 'الإنتاج المتوقع',
    colRain: 'المطر',
    colWind: 'الرياح',
    todayBadge: 'اليوم',
    upcomingBadge: 'توقعات قادمة',
    tableLoading: 'جاري تجهيز الجدول...',
    noForecasts: 'لا توجد توقعات متاحة حالياً.',

    shareDone: 'تم تجهيز الإنفوجرافيك للمشاركة.',
    downloadDone: 'تم تنزيل الإنفوجرافيك العمودي (9:16) للهاتف.',
    shareFailed: 'تعذر إنشاء الإنفوجرافيك حالياً. حاول مرة أخرى.',

    infographicModalKicker: 'تصميم عمودي محسّن للهواتف (9:16)',
    infographicModalTitle: 'معاينة وتصدير إنفوجرافيك التقرير اليومي',
    infographicModalNote: 'مقاس 1080×1920 بخطوط كبيرة وتباين عالٍ ليكون مقروءاً ومريحاً على الهاتف دون أي تكبير.',
    closePreviewAria: 'إغلاق المعاينة',
    infographicDownloadBtn: 'تنزيل PNG للهاتف',
    infographicShareBtn: 'مشاركة مباشرة',
    infographicLoading: 'جاري رسم الإنفوجرافيك العمودي...',
    infographicHeaderEyebrow: 'SOLAR AI ASSISTANT • DAILY BRIEF',
    infographicDailyReport: 'التقرير الشمسي اليومي',
    infographicGeneratedAt: 'تم التحديث',
    infographicCloudLabel: 'الغطاء السحابي',
    infographicIrradianceLabel: 'الإشعاع المائل',
    infographicRainLabel: 'احتمال المطر',
    infographicWindLabel: 'الرياح',
    infographicChartTitle: 'الإنتاج المتوقع بالساعة (kWh)',
    infographicLoadsTitle: 'توصيات تشغيل الأحمال الثقيلة',
    infographicSystemFooter: (count, watt, kwp, battery) => `${count} لوح × ${watt}W = ${kwp} kWp${battery === null ? '' : ` • بطارية ${battery} kWh`}`,
    infographicErrorNote: (margin) => `توقع تقديري • هامش الخطأ الاحتمالي ±${margin}%`,
    infographicDeferBadge: 'تأجيل',
    infographicBestBadge: 'الأفضل',

    settingsKicker: 'تخصيص المنظومة',
    settingsTitle: 'بيانات الموقع والمنظومة',
    closeSettingsAria: 'إغلاق الإعدادات',
    locationSection: 'الموقع',
    locationMapHint: 'اضغط على الخريطة لتحديد نقطة الألواح بدقة',
    locationNameLabel: 'اسم الموقع',
    locationNamePlaceholder: 'مثال: منزلي في المفرق',
    latitudeLabel: 'خط العرض',
    longitudeLabel: 'خط الطول',
    mapAriaLabel: 'خريطة اختيار موقع الألواح',
    useCurrentLocation: 'استخدام موقعي الحالي',
    systemSection: 'مواصفات النظام',
    systemSectionHint: 'تُستخدم مباشرة في حساب الإنتاج وإدارة الأحمال ومحاكاة البطارية',
    panelCountLabel: 'عدد الألواح',
    panelWattageLabel: 'قدرة اللوح (واط)',
    batteryInputLabel: 'حجم البطارية (kWh)',
    gridTiedNoBattery: 'النظام المتصل بالشبكة يعمل بدون بطارية: الشبكة هي المخزن. لذلك لا يوجد حجم بطارية أو عمق تفريغ في هذا الوضع.',
    baseLoadInputLabel: 'الحمل الأساسي (kW)',
    baseLoadHelp: 'استهلاك المنزل الثابت (ثلاجة، راوتر، إنارة...)',
    tiltLabel: 'ميل الألواح (°)',
    optimalForLocation: 'المثالي للموقع',
    azimuthLabel: 'الاتجاه / السمت (°)',
    azimuthHelp: '0 جنوب، -90 شرق، 90 غرب',
    prLabel: 'كفاءة النظام (%)',
    tempCoeffLabel: 'معامل الحرارة (%/°C)',
    tempCoeffHelp: 'الشائع للألواح: 0.35–0.45',
    storageNote: 'تُحفظ الإعدادات محلياً على هذا المتصفح',
    resetDefaults: 'استعادة الافتراضي',
    cancel: 'إلغاء',
    saveAndUpdate: 'حفظ وتحديث التقرير',
  },
  en: {
    documentTitle: 'Smart Solar Energy Assistant | SaaS',
    brandEyebrow: 'SOLAR AI ASSISTANT • SAAS',
    brandTitle: 'Smart Solar Assistant',
    saasBadge: 'Cloud',
    autoSyncLabel: 'Auto-sync active',
    langSwitch: 'عربي',
    shareReport: 'Share',
    exportInfographic: 'Export Daily Infographic',
    preparing: 'Preparing...',
    openSettingsAria: 'Open system settings',
    emergencyQuickBtn: 'Emergency Sim',

    heroKicker: 'Instant cloud analytics for solar output & load control',
    heroTitle: 'Daily Solar & Load Brief',
    heroCopy: 'Auto-refreshes on open with irradiance, cloud cover impact, and optimal windows for heavy appliances.',
    liveUpdatedPrefix: 'Last sync:',

    peakEnergyTitle: 'Solar Output Peak',
    ofCapacity: 'of capacity',
    bestExpectedDay: 'Best forecast day',
    calculating: 'Calculating...',
    kwhUnit: 'kWh',
    kwhLong: 'kWh',
    kwUnit: 'kW',

    temperatureTitle: 'Temperature & Sun',
    high: 'High',
    low: 'Low',
    sunrise: 'Sunrise',
    sunset: 'Sunset',

    weatherImpactTitle: 'Weather & Irradiance Index',
    cloudCover: 'Cloud Cover',
    tiltedIrradiance: 'Avg Tilted Irradiance',
    peakIrradiance: 'Peak',
    rainChance: 'Rain Probability',
    windSpeed: 'Wind Speed',
    windUnit: 'km/h',
    heatDerating: 'Heat loss',
    cloudImpact: {
      optimal: { label: 'Optimal Yield', desc: 'Clear skies with minimal cloud attenuation' },
      moderate: { label: 'Moderate Impact', desc: 'Scattered clouds may briefly dip solar generation' },
      heavy: { label: 'High Attenuation', desc: 'Dense clouds lower irradiance; monitor heavy loads' },
    },

    chartTitle: 'Hourly Yield, Irradiance & Cloud Curve',
    chartSubtitle: 'Compare expected kWh output, tilted irradiance, and cloud cover hour by hour',
    modeEnergy: 'Output kWh',
    modeIrradiance: 'Irradiance W/m²',
    modeCloud: 'Clouds %',
    selectDayAria: 'Select day',
    chartLoading: 'Fetching cloud forecast from Open‑Meteo...',
    noHourlyData: 'No hourly data available for this day.',
    chartExpectedToday: 'Selected day total',
    peakWindowText: (start, end) => `Solar window: ${start} – ${end}`,
    peakOutputLabel: (time, value) => `Peak at ${time} (${value} kWh)`,
    tooltipIrradiance: (val) => `${Math.round(val)} W/m² irradiance`,
    tooltipCloud: (val) => `${Math.round(val)}% clouds`,
    tooltipTemp: (val) => `${Math.round(val)}° temp`,

    systemSettingsLabel: 'System Profile',
    systemSummary: (count, watt, kwp) => `${count} panels × ${watt}W = ${kwp} kWp`,
    batteryCapacityLabel: 'Battery Size',
    baseLoadLabel: 'Base Load',
    total7Days: '7-Day Total',
    dailyAverage: 'Daily Avg',
    customize: 'Customize',

    advisorTitle: 'Smart Load Scheduling',
    advisorSubtitle: 'Algorithm recommends the best run window for heavy appliances based on forecast solar surplus',
    advisorSurplusLabel: 'Daily Solar Surplus',
    advisorBaseLoadAdjust: 'Home base load (kW)',
    advisorMoodOptimal: 'Great solar day — ideal for running heavy appliances directly from surplus',
    advisorMoodBalanced: 'Moderate surplus — stagger appliances around midday peak',
    advisorMoodWeak: 'Weak production expected — defer heavy loads to protect battery reserves',
    advisorWeakHint: (bestDay, gainPct) => `Better day ahead: ${bestDay} (+${gainPct}% higher output)`,
    advisorSwitchBestDay: 'View Best Day',
    statusOptimal: 'Optimal',
    statusPartial: 'Partial',
    statusDefer: 'Defer',
    solarCoverage: 'Solar Coverage',
    recommendedWindow: 'Best Window',
    deferAdvice: (dayLabel) => `Weak output today; defer to ${dayLabel} to preserve battery.`,
    deferGeneral: 'Low surplus forecast; postpone or split consumption.',
    optimalAdvice: 'Sufficient solar surplus to run without draining the battery.',
    partialAdvice: (needed) => `Needs ~${needed} kWh support from battery or grid.`,
    applianceKinds: {
      washer: { name: 'Washing Machine', desc: 'Full wash cycle' },
      dishwasher: { name: 'Dishwasher', desc: 'Wash & heat dry' },
      water_heater: { name: 'Water Heater', desc: 'Electric tank boost' },
      ev_charger: { name: 'EV Charger', desc: 'Home Level 1/2 top-up' },
      ac: { name: 'Air Conditioner', desc: 'Cooling or heating' },
      fridge: { name: 'Refrigerator', desc: 'Continuous duty' },
      oven: { name: 'Electric Oven', desc: 'Cooking' },
      pump: { name: 'Water Pump', desc: 'Lifting or irrigation' },
      other: { name: 'Other Appliance', desc: 'Custom load' },
    },

    systemTypeLabel: 'Energy system type',
    systemTypeHint: 'Pick how your system is actually wired — surplus, export and import change with it',
    systemTypes: {
      offgrid: {
        label: 'Off-grid',
        short: 'Off-grid',
        desc: 'Surplus charges the battery and runs the night load; nothing is bought or sold',
      },
      gridtied: {
        label: 'Grid-tied',
        short: 'Grid-tied',
        desc: 'Daytime surplus is sold to the grid; night consumption is bought back (no battery)',
      },
      hybrid: {
        label: 'Hybrid',
        short: 'Hybrid',
        desc: 'Consumes solar, stores surplus, sells whatever the battery cannot take, buys when it is empty',
      },
    },
    batterySectionTitle: 'Battery settings',
    batteryDodLabel: 'Usable depth of discharge (%)',
    batteryDodHelp: 'Share of the pack you allow the inverter to use before cutoff',
    batteryEfficiencyLabel: 'Round-trip efficiency (%)',
    batteryEfficiencyHelp: 'Accounts for charge, discharge and conversion losses',
    batteryInitialSocLabel: 'State of charge at day start (%)',
    batteryInitialSocHelp: 'Starting point for the daily flow simulation',

    appliancesSection: 'Electrical appliances',
    appliancesSectionHint: 'Add your own appliances with power and runtime — they feed the daily load and schedule',
    applianceAdd: 'Add appliance',
    applianceNameLabel: 'Appliance name',
    applianceNamePlaceholder: 'Leave empty to use the type name',
    applianceKindLabel: 'Type',
    appliancePowerLabel: 'Power (kW)',
    applianceDurationLabel: 'Duration (hours)',
    applianceDailyKwh: (kwh) => `${kwh} kWh / day`,
    applianceRemove: 'Remove',
    applianceEssentialLabel: 'Essential load',
    applianceEssentialHelp: 'Essential loads are never shed first in the emergency simulator (fridge, router…).',
    applianceLimitHint: 'Up to 12 appliances, max 20 kW and 12 hours each.',
    applianceManage: 'Manage appliances',

    flowTitle: 'Energy flow today',
    flowSubtitle: 'How your load is covered and where every kWh from the panels goes — based on the selected system type',
    flowConsumptionTitle: 'Where consumption comes from',
    flowProductionTitle: 'Where production goes',
    flowSolarDirect: 'Direct solar',
    flowBattery: 'From battery',
    flowGrid: 'From grid',
    flowUnmet: 'Unmet',
    flowExport: 'Exported',
    flowCurtailed: 'Curtailed',
    flowSelfConsumption: 'Self-consumption',
    flowSelfSufficiency: 'Self-sufficiency',
    flowLoadTotal: 'Total consumption',
    flowSolarTotal: 'Total production',
    flowBatteryCycle: (start, end) => `Battery: starts ${start}% and ends ${end}%`,
    flowSocNow: (soc) => `Battery now ${soc}%`,
    flowNoteOffgrid: 'Nothing is bought or sold: surplus beyond the battery is curtailed, and night shortfall stays unmet.',
    flowNoteGridtied: 'No battery: every daytime surplus is sold, and night consumption is bought from the grid.',
    flowNoteHybrid: 'Battery first, then grid: excess beyond the battery is sold, and the rest is bought at night.',
    flowEmpty: 'Not enough data to compute the energy flow.',
    flowSummary: (covered, total, pct) => `System covered ${covered} of ${total} kWh (${pct}%)`,

    loadPresetLabel: 'Suggested schedule',
    loadPresets: {
      smart: { label: 'Smart', desc: 'Auto-balanced to solar surplus while avoiding load clashes' },
      noon: { label: 'Around peak', desc: 'Clusters loads in the strongest production hours' },
      morning: { label: 'Morning', desc: 'Starts at first strong sun, before heat derating' },
      evening: { label: 'Evening', desc: 'After 4 PM — handy if you are home late' },
      max: { label: 'Max savings', desc: 'Each appliance at its own best hour, no staggering' },
    },
    loadCustomPreset: 'Custom plan',
    loadEditTimeLabel: 'Start time',
    loadAutoPick: 'Pick best time',
    loadWhyTitle: 'Why this time?',
    loadShareBtn: 'Share schedule infographic',
    loadShareModalTitle: 'Load schedule infographic preview',
    loadShareModalNote: '1080×1920 portrait poster ready for WhatsApp, including the reason behind each slot.',
    loadPlanSummary: (covered, total, pct) => `Plan solar coverage: ${covered} of ${total} kWh (${pct}%)`,
    loadPlanGridNote: (kwh) => `${kwh} kWh drawn from battery or grid`,
    loadReasonFullSolar: 'Solar surplus covers this appliance fully — nothing pulled from the battery or the grid.',
    loadReasonPartialSolar: (kwh) => `Good solar coverage; the remaining ${kwh} kWh comes from battery or grid.`,
    loadReasonLowSurplus: (kwh) => `Surplus is thin at this hour; needs ${kwh} kWh extra — try closer to midday.`,
    loadReasonPeak: (time) => `Overlaps the production peak (${time}).`,
    loadReasonStagger: (name) => `Staggered after "${name}" to avoid overloading the inverter.`,
    loadReasonHeat: (temp) => `Roof temperature reaches ${temp}°, an earlier start avoids heat losses.`,
    loadReasonLate: 'After 4 PM production fades, so heavy loads are better moved earlier.',
    loadInfoTitle: 'Household load schedule',
    loadInfoSubtitle: 'A family plan built on the sun forecast',
    loadInfoTotal: 'Total loads',
    loadInfoCovered: 'Solar covered',
    loadInfoGrid: 'Battery / grid',
    loadInfoTimeline: 'Day timeline',
    loadInfoWhy: 'Why these times?',
    loadInfoFooter: 'Share this plan with your family so everyone knows when to run each appliance',
    loadInfoZeroGrid: 'Almost every load is covered by solar — no grid draw needed',
    themeToLight: 'Light mode',
    themeToDark: 'Dark mode',
    installApp: 'Install app',
    installAppHint: 'Install the assistant to run it as a standalone app',
    installIosHint: 'On Safari: Share → Add to Home Screen',
    installDone: 'App installed on your device.',
    chartLegendLow: 'Low output',
    chartLegendHigh: 'High output',

    alertsHeading: 'Forecast Volatility Alerts',
    errorRetry: 'Retry',
    fetchError: 'Could not load weather data. Verify coordinates or try again.',
    serviceError: 'Unable to reach weather service',
    incompleteError: 'Incomplete weather response',
    geoUnsupported: 'Geolocation is not supported in this browser. Enter coordinates manually.',
    geoDenied: 'Could not read your location. Check browser location permissions.',
    invalidSettings: 'Please check coordinates and system specs before saving.',
    storageError: 'Unable to save settings in this browser.',
    alertText: (alert, dayLabel) => {
      const target = dayLabel || alert.date || '';
      if (alert.kind === 'snapshot_shift') {
        const up = (alert.deltaPct ?? 0) > 0;
        return {
          title: 'Forecast Shifted vs Last Check',
          body: `Expected yield for ${target} moved ${up ? 'up' : 'down'} by ${Math.abs(alert.deltaPct ?? 0)}% since your last synced snapshot.`,
        };
      }
      if (alert.kind === 'day_drop') {
        return {
          title: 'Sharp Day-over-Day Drop',
          body: `Solar output on ${target} is forecast to drop ${Math.abs(alert.deltaPct ?? 0)}% from the previous day. Plan heavy loads ahead.`,
        };
      }
      if (alert.kind === 'cloud_swing') {
        return {
          title: 'Rapid Cloud Volatility',
          body: `Fast cloud/irradiance swing expected around ${alert.timeLabel ?? ''} (up to ${alert.value ?? 0}% sudden change).`,
        };
      }
      if (alert.kind === 'heat_derating') {
        return {
          title: 'High Temperature Efficiency Loss',
          body: `Peak ambient temperature (${alert.value ?? 0}°C) reduces panel conversion efficiency around midday.`,
        };
      }
      return {
        title: 'Weather Risk Advisory',
        body: `High rain or wind risk on ${target} (${alert.value ?? 0}%); prioritize battery reserve.`,
      };
    },

    disclaimerTitle: 'Transparency, Disclaimer & Error Margin',
    disclaimerMarginLabel: 'Estimated error margin today:',
    disclaimerBody: (margin) =>
      `Forecasts are estimates powered by open NWP weather models (Open‑Meteo) with an expected probabilistic margin of ±${margin}% depending on cloud density and rain probability. Actual yield can differ due to dust/soiling, local shading, true mounting angle, or inverter/battery efficiency. Always rely on certified hardware protection.`,
    disclaimerConfidenceHigh: 'High Confidence',
    disclaimerConfidenceMedium: 'Moderate Confidence',
    disclaimerConfidenceLow: 'High Volatility',

    emergencyTitle: 'Interactive Emergency & Battery Protection Sim',
    emergencySubtitle: 'Preview how the assistant automatically sheds non-essential loads to protect your battery and extend runtime instantly',
    emergencyStartBtn: 'Trigger Emergency Sim',
    emergencyResetBtn: 'End Sim & Restore Loads',
    emergencyActiveBadge: 'Protection Active',
    emergencyStandbyBadge: 'Standby (Normal)',
    emergencyScenarioLabel: 'Scenario:',
    emergencyScenarios: {
      low_battery: { label: 'Critical Low Battery (18%)', desc: 'Immediately sheds heavy loads to halt battery drain', startSoc: 18, sunFactor: 0.25 },
      cloud_drop: { label: 'Sudden Cloud Drop (-65%)', desc: 'Dense clouds slash generation to test automated response', startSoc: 32, sunFactor: 0.35 },
      grid_outage: { label: 'Grid Power Outage', desc: 'Islanded battery mode keeping only essential loads alive', startSoc: 44, sunFactor: 0.1 },
    },
    emergencyBatterySoc: 'Simulated Battery SOC',
    emergencyPowerSaved: 'Power Shed Instantly',
    emergencyActiveLoad: 'Remaining Load',
    emergencyEstRuntime: 'Est. Runtime',
    emergencyHoursUnit: 'hrs',
    emergencyEssentialGroup: 'Critical Loads (Protected Online)',
    emergencyNonEssentialGroup: 'Non-Essential Loads (Auto-Shed)',
    emergencyShedBadge: 'Auto-Shed',
    emergencyProtectedBadge: 'Protected',
    emergencyManualOn: 'Online',
    emergencyLogTitle: 'Live Automation Log',
    emergencyIdleHint: 'Click "Trigger Emergency Sim" to watch automated load-shedding protect battery runtime in real time.',
    emergencyNoEssential: 'No appliance is marked as essential yet. Open settings and tick "Essential load" for the ones that must stay on.',
    emergencyNoNonEssential: 'Every appliance is marked essential, so there is nothing to shed.',
    emergencyCapacityRef: (kwh) => `${kwh} kWh (minimum reference)`,
    emergencyLogEvents: {
      triggered: (scenario, soc) => `Emergency detected: ${scenario} (SOC ${soc}%).`,
      shedding: (name, kw) => `Auto-shed: disconnected "${name}" — saved ${kw} kW.`,
      stabilized: (saved, runtime) => `Battery stabilized — ${saved} kW shed, est. runtime ~${runtime} hrs.`,
      manualToggleOn: (name) => `Manual override: restored "${name}" and recalculated runtime.`,
      manualToggleOff: (name) => `Manual override: disconnected "${name}" to conserve battery.`,
      reset: 'Simulation ended — normal operation restored for all loads.',
    },

    forecastTitle: '7-Day Detailed Forecast',
    forecastSubtitle: 'Click any day to inspect its hourly curve, smart load schedule, and daily infographic',
    refreshBtn: 'Refresh Forecast',
    colDay: 'Day',
    colTemp: 'Temp',
    colCloud: 'Clouds',
    colIrradiance: 'Irradiance',
    colEnergy: 'Forecast Yield',
    colRain: 'Rain',
    colWind: 'Wind',
    todayBadge: 'Today',
    upcomingBadge: 'Upcoming',
    tableLoading: 'Building forecast table...',
    noForecasts: 'No forecast data available.',

    shareDone: 'Infographic ready to share.',
    downloadDone: 'Vertical mobile infographic (9:16) downloaded.',
    shareFailed: 'Could not generate infographic right now. Please try again.',

    infographicModalKicker: 'Phone-Optimized Vertical Layout (9:16)',
    infographicModalTitle: 'Daily Infographic Preview & Export',
    infographicModalNote: '1080×1920 crisp portrait canvas designed to be read comfortably on phones with zero zooming.',
    closePreviewAria: 'Close preview',
    infographicDownloadBtn: 'Download PNG',
    infographicShareBtn: 'Share Now',
    infographicLoading: 'Rendering vertical infographic...',
    infographicHeaderEyebrow: 'SOLAR AI ASSISTANT • DAILY BRIEF',
    infographicDailyReport: 'Daily Solar Report',
    infographicGeneratedAt: 'Updated',
    infographicCloudLabel: 'Cloud Cover',
    infographicIrradianceLabel: 'Irradiance',
    infographicRainLabel: 'Rain Chance',
    infographicWindLabel: 'Wind',
    infographicChartTitle: 'Hourly Forecast Output (kWh)',
    infographicLoadsTitle: 'Optimal Heavy Load Windows',
    infographicSystemFooter: (count, watt, kwp, battery) => `${count} panels × ${watt}W = ${kwp} kWp${battery === null ? '' : ` • ${battery} kWh battery`}`,
    infographicErrorNote: (margin) => `Estimate only • Expected error margin ±${margin}%`,
    infographicDeferBadge: 'Defer',
    infographicBestBadge: 'Best',

    settingsKicker: 'System Setup',
    settingsTitle: 'Location & Solar Specs',
    closeSettingsAria: 'Close settings',
    locationSection: 'Location',
    locationMapHint: 'Click on the map to pin exact array coordinates',
    locationNameLabel: 'Location Name',
    locationNamePlaceholder: 'e.g. Home in Al-Mafraq',
    latitudeLabel: 'Latitude',
    longitudeLabel: 'Longitude',
    mapAriaLabel: 'Map to pick solar panel coordinates',
    useCurrentLocation: 'Use Current Location',
    systemSection: 'Array & Battery Specs',
    systemSectionHint: 'Used directly for output forecasts, smart load advisor, and emergency sim',
    panelCountLabel: 'Panel Count',
    panelWattageLabel: 'Panel Wattage (W)',
    batteryInputLabel: 'Battery Size (kWh)',
    gridTiedNoBattery: 'A grid-tied system runs without a battery: the grid is the buffer, so there is no battery size or depth of discharge here.',
    baseLoadInputLabel: 'Base Load (kW)',
    baseLoadHelp: 'Always-on home draw (fridge, router, lights...)',
    tiltLabel: 'Tilt Angle (°)',
    optimalForLocation: 'Optimal for site',
    azimuthLabel: 'Azimuth (°)',
    azimuthHelp: '0 South, -90 East, 90 West',
    prLabel: 'Performance Ratio (%)',
    tempCoeffLabel: 'Temp Coefficient (%/°C)',
    tempCoeffHelp: 'Typical panels: 0.35–0.45',
    storageNote: 'Settings are stored locally in this browser',
    resetDefaults: 'Reset Defaults',
    cancel: 'Cancel',
    saveAndUpdate: 'Save & Refresh',
  },
};
