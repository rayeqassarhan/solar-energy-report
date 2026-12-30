# مخططات سير العمليات

كل مخطط هنا يطابق كوداً فعلياً في المشروع. الملفات مرسومة بـ Mermaid، وتُعرض مباشرة على GitHub.

| العملية | الملف المسؤول | القسم |
| --- | --- | --- |
| إقلاع التطبيق وتسجيل عامل الخدمة | `src/main.tsx`, `src/App.tsx` | [1](#1-إقلاع-التطبيق) |
| جلب التوقعات والتحقق منها | `src/App.tsx` (`loadForecast`) | [2](#2-جلب-التوقعات-والتحقق-منها) |
| خط أنابيب البيانات حتى الشاشة | `src/App.tsx`, `src/utils/solarEngine.ts` | [3](#3-خط-أنابيب-البيانات) |
| التحديث التلقائي | `src/App.tsx` (visibility effect) | [4](#4-التحديث-التلقائي) |
| حفظ الإعدادات | `src/App.tsx` (`applySettings`), `sanitizeSettings` | [5](#5-حفظ-الإعدادات) |
| جدولة الأحمال | `src/utils/loadPlanner.ts` | [6](#6-جدولة-الأحمال) |
| محاكاة تدفق الطاقة | `src/utils/energyFlow.ts` | [7](#7-محاكاة-تدفق-الطاقة) |
| محاكي الطوارئ | `src/components/EmergencySimulator.tsx` | [8](#8-محاكي-الطوارئ) |
| تصدير الإنفوجرافيك ومشاركته | `src/utils/infographic.ts`, `loadInfographic.ts` | [9](#9-تصدير-الإنفوجرافيك) |
| عامل الخدمة والتثبيت | `public/sw.js`, `src/main.tsx` | [10](#10-عامل-الخدمة-والتثبيت) |
| اللغة والثيم | `src/App.tsx` | [11](#11-اللغة-والثيم) |

---

## 1. إقلاع التطبيق

```mermaid
flowchart TD
    A["فتح الصفحة index.html"] --> B["main.tsx: createRoot"]
    B --> C["App.tsx: تهيئة الحالة من localStorage"]
    C --> C1["settings من solar-report-settings-v2"]
    C --> C2["lang من solar-report-lang-v1"]
    C --> C3["theme من solar-report-theme-v1 أو تفضيل النظام"]
    C --> C4["previousSnapshot من solar-report-last-forecast-v1"]
    C1 --> D["أول رسم: isLoading = true"]
    D --> E["effect: loadForecast مع AbortController"]
    B --> F["تسجيل sw.js بعد حدث load"]
    F --> G{"أول زيارة؟"}
    G -- نعم --> H["install ثم activate ثم claim"]
    G -- لا --> I["SW يحدّث نفسه عند NEXT"]
```

## 2. جلب التوقعات والتحقق منها

```mermaid
flowchart TD
    A["loadForecast"] --> B["بناء URLSearchParams"]
    B --> B1["lat, lon, timezone=auto, forecast_days=7"]
    B --> B2["hourly: temperature, global_tilted_irradiance, precipitation_probability, wind_speed, cloud_cover"]
    B --> B3["daily: sunrise, sunset, T_max, T_min, rain_max, wind_max"]
    B --> B4["tilt, azimuth من الإعدادات"]
    B1 --> C["fetch api.open-meteo.com"]
    C --> D{"response.ok ؟"}
    D -- لا --> E["رمي serviceError"]
    D -- نعم --> F["json()"]
    F --> G{"isForecastResponse ؟"}
    G -- لا --> H["رمي incompleteError"]
    G -- نعم --> I["setRawForecast + setLastUpdated"]
    E --> J{"AbortError ؟"}
    H --> J
    J -- نعم --> K["تجاهل بصمت (طلب ملغى)"]
    J -- لا --> L["setErrorMessage"]
    K --> M["finally: setIsLoading(false)"]
    L --> M
    I --> M
```

التحقق (`isForecastResponse`) يفحص وجود مصفوفات `hourly.time` و`temperature_2m` و`daily.time/sunrise/sunset/temperature_2m_max/min` قبل أي حساب.

## 3. خط أنابيب البيانات

```mermaid
flowchart LR
    A["rawForecast"] --> B["buildSummaries"]
    A --> S["saveForecastSnapshot مرة واحدة لكل جلب"]
    B --> C["summaries: 7 أيام"]
    C --> D["selectedDay"]
    C --> P["findBestDay: peakDay"]
    C --> T["totalEnergy"]
    D --> E["computeLoadRecommendations"]
    D --> F["detectForecastAlerts"]
    E --> G["smartStarts"]
    G --> H["buildPresetStarts أو manualStarts"]
    H --> I["plannedLoads"]
    I --> J["simulateEnergyFlow"]
    D --> K["chartPoints للرسم"]
    I --> L["posterRecommendations للإنفوجرافيك"]
```

كل سهم هنا `useMemo`. تغيير أي مدخل يعيد حساب ما يعتمد عليه فقط، لا الصفحة كاملة.

## 4. التحديث التلقائي

```mermaid
flowchart TD
    A["visibilitychange: التبويب صار مرئياً"] --> B{"Date.now - lastFetchTs > 15 دقيقة؟"}
    B -- لا --> C["لا شيء"]
    B -- نعم --> D["loadForecast بلا إشارة إلغاء"]
    D --> E["تحديث البيانات والطوابع الزمنية"]
    E --> F["إعادة بناء summaries والبطاقات"]
```

لا يوجد مؤقت دوري؛ التحديث يحدث عند فتح الصفحة، أو تغيير الإحداثيات/الميل/الاتجاه، أو الرجوع إلى التبويب بعد 15 دقيقة.

## 5. حفظ الإعدادات

```mermaid
flowchart TD
    A["زر التخصيص"] --> B["setDraftSettings(settings) وفتح النافذة"]
    B --> C["تعديل: أرقام، نوع النظام، الأجهزة، الخريطة، الموقع الحالي"]
    C --> D["حفظ وتحديث"]
    D --> E["sanitizeSettings: تقييد كل حقل في مداه"]
    E --> F["normalizeAppliances: قدرة 0.05-20 kW، مدة 0.5-12 h، حتى 12 جهازاً"]
    F --> G{"isValidSettings ؟"}
    G -- لا --> H["setErrorMessage(invalidSettings) والنافذة تبقى مفتوحة"]
    G -- نعم --> I["localStorage.setItem"]
    I --> J{"تغيّرت الإحداثيات؟"}
    J -- نعم --> K["إعادة الجلب تلقائياً عبر effect"]
    J -- لا --> L["إعادة الحساب من التوقعات المحفوظة"]
    K --> M["setManualStarts({}) وإغلاق النافذة"]
    L --> M
```

## 6. جدولة الأحمال

```mermaid
flowchart TD
    A["خطة التشغيل"] --> B{"المصدر"}
    B -- ذكية --> C["smartStarts من التوصيات"]
    B -- "حول الذروة / صباحية / مسائية / أقصى توفير" --> D["buildPresetStarts"]
    B -- يدوي --> E["manualStarts"]
    C --> F["effectiveStarts"]
    D --> F
    E --> F
    F --> G["buildPlannedLoads: لكل جهاز"]
    G --> H["clampStart: 0 إلى hours - ceil(duration)"]
    H --> I["coverageAt: مجموع min(power, surplus) لكل ساعة"]
    I --> J["solarCoveragePct و gridKwh"]
    J --> K{"التغطية"}
    K -- "75% فأكثر" --> L["optimal"]
    K -- "38-74%" --> M["partial"]
    K -- "أقل من 38%" --> N["defer مع أفضل يوم بديل"]
    L --> O["summarizePlan + أسباب مقروءة"]
    M --> O
    N --> O
    O --> P["مشاركة الجدول كإنفوجرافيك"]
```

## 7. محاكاة تدفق الطاقة

```mermaid
flowchart TD
    A["simulateEnergyFlow(day, settings, plannedLoads)"] --> B["بناء الحمل الساعي: baseLoad + الأجهزة داخل نافذتها"]
    B --> C{"النظام متصل بالشبكة؟"}
    C -- نعم --> D["usableKwh = 0"]
    C -- لا --> E["usableKwh = capacity × DoD/100"]
    E --> F["oneWay = sqrt(clamp(roundTrip, 50, 100)/100)"]
    F --> G["SOC = usableKwh × initialSoc/100"]
    D --> H["لكل ساعة من 24"]
    G --> H
    H --> I["self = min(load, solar)"]
    I --> J["surplus = solar - self، remaining = load - self"]
    J --> K{"عندنا بطارية؟"}
    K -- نعم --> L["شحن: min(surplus, headroom/oneWay)، SOC += charge × oneWay"]
    L --> M["تفريغ: min(remaining, SOC × oneWay)"]
    K -- لا --> N["تخطي البطارية"]
    M --> O{"نوع النظام"}
    N --> O
    O -- offgrid --> P["curtailed = المتبقى، unmet = العجز"]
    O -- gridtied --> Q["export = المتبقى، import = العجز"]
    O -- hybrid --> R["export = ما بعد البطارية، import = العجز"]
    P --> S["جمع اليوم + النسب"]
    Q --> S
    R --> S
    S --> T["coverage و destination و selfConsumption و selfSufficiency"]
```

## 8. محاكي الطوارئ

```mermaid
stateDiagram-v2
    [*] --> Standby
    Standby --> Running: "تفعيل محاكاة الطوارئ"
    Running --> Running: "تغيير السيناريو يعيد التشغيل"
    Running --> Shedding: "مؤقتات 320ms + 340ms لكل جهاز"
    Shedding --> Stabilized: "آخر جهاز + 250ms"
    Stabilized --> Standby: "إعادة تعيين"
    Running --> Standby: "إعادة تعيين"
```

```mermaid
sequenceDiagram
    participant U as المستخدم
    participant C as EmergencySimulator
    participant T as المؤقتات
    U->>C: تفعيل المحاكاة (سيناريو)
    C->>C: isActive = true، مسح الفصل والسجل
    C->>C: soc = startSoc للسيناريو
    loop كل جهاز غير حرج، الأثقل أولاً
        C->>T: setTimeout(index × 340 + 320)
        T->>C: أضف الجهاز إلى shedIds واكتب سطر سجل
    end
    C->>T: setTimeout(النهاية)
    T->>C: احسب essentialDraw واكتب الساعات المضافة
    U->>C: نقرة على جهاز غير حرج
    C->>C: تبديل الحالة + إعادة حساب runtime
    U->>C: إعادة تعيين
    C->>C: إلغاء كل المؤقتات والعودة إلى الجاهزية
```

## 9. تصدير الإنفوجرافيك

```mermaid
sequenceDiagram
    participant U as المستخدم
    participant A as App
    participant G as مولّد الصورة
    participant B as المتصفح
    U->>A: تصدير إنفوجرافيك اليوم
    A->>A: فتح المعاينة و isGenerating = true
    A->>G: createDailyInfographicBlob(settings, day, recs, lang)
    G->>B: await document.fonts.ready
    G->>G: رسم 1080×1920 على canvas باتجاه صحيح
    G->>B: canvas.toBlob(image/png)
    B-->>A: Blob
    A->>A: URL.createObjectURL للمعاينة
    U->>A: مشاركة
    A->>B: navigator.share مع ملف PNG
    alt المشاركة غير مدعومة أو فشلت
        A->>B: تنزيل الملف عبر رابط مؤقت
    end
    A->>A: إلغاء الـ URL القديم عند الاستبدال أو الإغلاق
```

المسار نفسه يتكرر لإنفوجرافيك جدول الأحمال عبر `createLoadScheduleInfographicBlob`.

## 10. عامل الخدمة والتثبيت

```mermaid
flowchart TD
    A["main.tsx: تسجيل sw.js"] --> B["install: cache.addAll لقائمة PRECACHE"]
    B --> C["skipWaiting"]
    C --> D["activate: حذف كل كاش قديم غير CACHE_NAME"]
    D --> E["clients.claim"]
    E --> F{"نوع الطلب"}
    F -- "مسار داخلي أو ليس GET" --> G["تجاهل: الشبكة كما هي"]
    F -- "تنقّل صفحة" --> H["الشبكة أولاً ثم index.html من الكاش"]
    H --> H1["تخزين الرد فقط إذا ok و text/html"]
    F -- "ملف ثابت" --> I["الكاش أولاً مع تحديث في الخلفية"]
    A --> J{"beforeinstallprompt متاح؟"}
    J -- نعم --> K["زر التثبيت يستدعي prompt"]
    J -- لا --> L["إرشاد iOS أو إرشاد المتصفح"]
```

عند تحديث عامل الخدمة يستدعي `controllerchange` إعادة تحميل الصفحة مرة واحدة، حتى يرى المستخدم البناء الجديد.

## 11. اللغة والثيم

```mermaid
flowchart LR
    A["زر EN / ع"] --> B["setLang"]
    B --> C["document.lang و document.dir و document.title"]
    B --> D["localStorage: solar-report-lang-v1"]
    B --> E["translations[lang] لإعادة رسم كل النصوص"]
    B --> F["إعادة بناء summaries لأن أسماء الأيام تُنسّق باللغة"]
    G["زر الثيم"] --> H["document.dataset.theme"]
    H --> I["meta theme-color"]
    H --> J["localStorage: solar-report-theme-v1"]
```

---

## ملاحظات على القراءة

- كل مخطط يبدأ من دالة أو حدث حقيقي في الكود، لا من وصف نظري.
- عند تغيير أي دالة مذكورة هنا، حدّث مخططها معها.
- المعادلات التفصيلية في [`formulas.md`](./formulas.md)، والخطوات الخوارزمية في [`algorithms.md`](./algorithms.md).

آخر تحديث: v1.2.0
