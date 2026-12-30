# الخوارزميات

كل خوارزمية هنا مستخرجة من الكود الفعلي، بأسمائها الحقيقية، مع المدخلات والمخرجات
وحالة الحدود والتعقيد. المعادلات الرياضية التفصيلية في [`formulas.md`](./formulas.md)،
والمخططات في [`flowcharts.md`](./flowcharts.md).

| # | الخوارزمية | الملف | التعقيد |
| --- | --- | --- | --- |
| A1 | تطبيع الأجهزة | `solarEngine.ts` (`normalizeAppliances`) | O(n) |
| A2 | تقييد الإعدادات | `solarEngine.ts` (`sanitizeSettings`) | O(n) |
| A3 | تحميل الإعدادات مع الترقية | `solarEngine.ts` (`readStoredSettings`) | O(n) |
| A4 | الطاقة الساعية | `solarEngine.ts` (`calculateHourlyEnergy`) | O(1) |
| A5 | ملخصات الأيام | `solarEngine.ts` (`buildSummaries`) | O(168) |
| A6 | تدفق الطاقة | `energyFlow.ts` (`simulateEnergyFlow`) | O(H) |
| A7 | توصيات الأحمال | `solarEngine.ts` (`computeLoadRecommendations`) | O(A·H·D) |
| A8 | الخطط الجاهزة | `loadPlanner.ts` (`buildPresetStarts`) | O(A·H·D) |
| A9 | خطة الأحمال النهائية | `loadPlanner.ts` (`buildPlannedLoads`) | O(A·D) |
| A10 | التنبيهات | `solarEngine.ts` (`detectForecastAlerts`) | O(H) |
| A11 | محاكي الطوارئ | `EmergencySimulator.tsx` | O(N log N) |
| A12 | تحويل البيانات للرسم | `App.tsx` (`chartPoints`) | O(H) |
| A13 | تخطيط الإنفوجرافيك | `infographic.ts`, `loadInfographic.ts` | O(1) |
| A14 | استراتيجية الكاش | `public/sw.js` | O(1) لكل طلب |

الرموز: `A` عدد الأجهزة (≤12)، `H` ساعات اليوم (24)، `D` أقصى مدة جهاز (≤12).

---

## A1. تطبيع الأجهزة — `normalizeAppliances`

**المدخل:** قيمة غير موثوقة من `localStorage`.
**المخرج:** قائمة أجهزة صالحة، بلا تكرار، بحد 12 جهازاً.

```
لكل عنصر بقيمته وفهرسه:
    إذا لم يكن كائناً ← تجاهل
    powerKw = Number(raw.powerKw)
    إذا لم يكن رقماً منتهياً أو ≤ 0 ← تجاهل العنصر
    id      = نص نظيف ≤ 60 حرفاً، أو appliance-{index}
    name    = نص ≤ 40 حرفاً، ويُحذف إن كان فارغاً
    powerKw = clamp(powerKw, 0.05, 20) بمنزلتين
    duration= clamp(raw.durationHours أو 1, 0.5, 12) بمنزلتين
    kind    = نوع معروف، وإلا نوع العنصر الافتراضي المقابل للفهرس
    essential = true فقط إذا كانت القيمة true صراحة
    إذا تكرر id ← تجاهل
أعد أول 12 عنصراً
```

**حدود مهمة:** مصفوفة غير صالحة تعيد `DEFAULT_APPLIANCES` (أربعة أجهزة).
`essential` تغييبها لا يعني خطأ، بل يعني «غير حرج».

## A2. تقييد الإعدادات — `sanitizeSettings`

**المدخل:** `SystemSettings` كما كتبها المستخدم.
**المخرج:** نفس البنية بقيم داخل المدى، جاهزة للحفظ.

```
num(value, fallback, min, max) = منتهٍ؟ clamp(value,min,max) بمنزلتين : fallback

latitude -90..90          longitude -180..180
panelCount 1..400 (عدد صحيح)   panelWattage 50..1000
batteryCapacity 0..500     baseLoadKw 0..15
tilt 0..90                azimuth -180..180
performanceRatio 1..100   temperatureCoefficient 0..2
systemType معروف؟ نفسه : الافتراضي
DoD 10..100               efficiency 50..100        initialSoc 0..100
appliances = normalizeAppliances(...)
```

**لماذا:** بدونها كان أي رقم شاذ يُفشل `isValidSettings`، فتُرفض عملية الحفظ كلها برسالة عامة.
الآن تُصلح القيمة وتُحفظ، والتحقق يبقى حاجزاً أخيراً.

## A3. تحميل الإعدادات مع الترقية — `readStoredSettings`

```
اقرأ solar-report-settings-v2
إذا لا يوجد ← DEFAULT_SETTINGS
حلّل JSON
دمج: DEFAULT_SETTINGS ثم المحفوظ ثم إصلاحات الحقول الجديدة
    baseLoadKw و systemType و DoD و efficiency و initialSoc: إن كانت غير رقمية استخدم الافتراضي
    appliances = normalizeAppliances
أعد isValidSettings(النتيجة) ? النتيجة : DEFAULT_SETTINGS
أي استثناء ← DEFAULT_SETTINGS
```

هذه هي طبقة الترقية: إعدادات محفوظة من نسخة قديمة تفتقد `systemType` أو `appliances`
تُكمَّل تلقائياً بدل أن تُفقد.

## A4. الطاقة الساعية — `calculateHourlyEnergy`

```
T_cell = T_amb + (NOCT - 20)/800 × G          NOCT = 45
f_T    = max(0.75, 1 - max(T_cell - 25, 0) × k_T/100)
E_h    = (panelCount × panelWattage / 1000) × (G / 1000) × (PR / 100) × f_T
```

**المدخل:** `G` الإشعاع المائل W/m²، `T` حرارة الجو، الإعدادات.
**المخرج:** kWh لتلك الساعة.
**حالة حدود:** `G = 0` تعطي صفراً، والحد 0.75 يمنع معاملاً سالباً في الحرارة الشديدة.

## A5. ملخصات الأيام — `buildSummaries`

```
1) املأ خريطة: التاريخ ← ساعات
   لكل ساعة في hourly.time:
       date = أول 10 محارف، hourOfDay = المحارف 11-12
       energy  = A4(...)
       surplus = max(0, energy - baseLoadKw)
       أضف HourPoint

2) لكل يوم في daily.time:
       مرشّح = الساعات التي G > 40، وإن لم توجد فالساعات 7..17
       avgCloud / avgIrr = متوسط المرشّح
       peakIrr = أقصى G في اليوم
       peakHour = الساعة ذات أعلى energy
       energy = مجموع الساعات، surplusTotal = مجموع الفائض
       tempDerating = مجموع (E×(1-f_T)) ÷ مجموع E × 100، بسقف 25
       errorMargin = clamp(7 + index×0.9 + cloud/100×8 + rain/100×5, 8, 25)
       impact = avgCloud<30 ? optimal : avgCloud<65 ? moderate : heavy
```

**التعقيد:** 168 ساعة لكل جلب، خطي بالكامل.
**حدود:** يوم بلا ساعات (تاريخ مفقود في `hourly`) يعطي طاقة صفراً ونافذة فارغة،
وتتعامل معه بقية الدوال باعتباره «لا بيانات».

## A6. تدفق الطاقة — `simulateEnergyFlow`

خوارزمية جشعة (greedy) بترتيب ثابت: الشمس للحمل أولاً، ثم الشحن، ثم التفريغ، ثم الشبكة.

```
1) loads = [baseLoad] × 24
   لكل جهاز مخطط:
       end = start + duration
       لكل ساعة i داخل [start, end):
           loads[i] += power × min(1, end - i)

2) إذا gridtied: usable = 0
   وإلا: usable = capacity × DoD/100، oneWay = sqrt(clamp(η,50,100)/100)
         SOC = usable × initialSoc/100

3) لكل ساعة:
       self      = min(load, solar)
       surplus   = solar - self
       remaining = load  - self

       إذا usable > 0:
           headroom = max(0, usable - SOC) / oneWay
           charge   = min(surplus, headroom)
           SOC      = min(usable, SOC + charge × oneWay)
           surplus -= charge
           available = SOC × oneWay
           discharge = min(remaining, available)
           SOC       = max(0, SOC - discharge / oneWay)
           remaining -= discharge

       حسب النوع:
           offgrid : curtailed = surplus، unmet = remaining
           غير ذلك : export = surplus،    import = remaining

4) اجمع الأعمدة واحسب:
       selfConsumption = selfTotal / solarTotal
       supplied        = max(loadTotal - import - unmet, 0)
       selfSufficiency = supplied / loadTotal
```

**التعقيد:** O(H) بعد بناء الأحمال.
**الحدود:** `usable = 0` تعني «لا بطارية» فلا قسمة على صفر. الحساب ساعة بساعة
لا يعرف حدود قدرة الشحن/التفريغ (C-rate)، وهو تبسيط موثّق.

## A7. توصيات الأحمال — `computeLoadRecommendations`

```
1) systemKwp = max(1, P_kWp)
   fullSunHours = energy(اليوم) / systemKwp
   mood = optimal إذا fullSunHours ≥ 4 و surplusTotal ≥ 12
          weak    إذا fullSunHours < 2.5 أو surplusTotal < 6
          balanced غير ذلك

2) bestAlternative = أفضل يوم إذا كان energy > 1.15 × energy(اليوم)
   gain% = (best - today) / max(today, 0.5) × 100

3) remaining = نسخة قابلة للتعديل من الفائض الساعي

4) لكل جهاز:
       required = power × duration
       لكل بداية s ممكنة:
           covered = Σ min(power, remaining[i])
           score   = 1.15 × covered + 0.08 × Σ surplus[i]
       اختر أعلى score
       احجز: remaining[i] -= min(0.65 × power, remaining[i])
       coverage = min(100, covered / max(required, 0.1) × 100)
       status = coverage ≥ 75 ? optimal : (coverage < 38 أو mood = weak) ? defer : partial
       gridOrBattery = max(0, required - covered)
```

**الفكرة:** الجشع يمنع تكديس كل الأجهزة في ساعة الذروة نفسها؛ الحجز 0.65 يوزّعها.
**التعقيد:** O(A · H · D) — بحد أقصى 12 × 24 × 12 ≈ 3.5 ألف خطوة، لا شيء يُذكر.
**حدود:** الجهاز الأخير قد يقع في نافذة أضعف لأن الأقوياء حجزوا قبلها.

## A8. الخطط الجاهزة — `buildPresetStarts`

```
peakIndex = فهرس أعلى ساعة إنتاج
لكل جهاز بترتيبه order:
    smart    : smartStarts[id] أو أفضل بداية مستقلة
    morning  : أول ساعة G > 80 (أو 7 صباحاً) + order
    noon     : peakIndex - floor(duration/2) + order
    evening  : ساعة 16 + order
    max      : أفضل بداية مستقلة (بلا حجز متبادل)
    start = clamp(start, 0, hours - ceil(duration))
```

`max` تعطي أعلى تغطية فردية، و`smart` توازن بين التغطية والتوزيع.
كلتاهما O(A·H·D) لأن `coverageAt` تمر على ساعات المدة.

## A9. خطة الأحمال النهائية — `buildPlannedLoads`

```
لكل جهاز:
    startIndex = clamp(starts[id] أو أفضل بداية, 0, hours - ceil(duration))
    required   = power × duration
    covered    = coverageAt(startIndex) مع وزن جزئي للساعة الأخيرة
    coverage%  = min(100, covered / max(required, 0.1) × 100)
    gridKwh    = max(0, required - covered)
    reasons    = [تغطية كاملة/جزئية/منخفضة] + [تقاطع الذروة] + [توزيع بعد السابق]
                 + [حرارة ≥ 32°] + [بداية ≥ 16:00]  ← أول ثلاثة فقط
```

`summarizePlan` تجمع `required` و`covered` و`grid` وتعيد نسبة تغطية واحدة للخطة.

## A10. التنبيهات — `detectForecastAlerts`

قواعد مرتبة، كل قاعدة تُضيف تنبيهاً مستقلاً:

```
1) إن وُجدت لقطة سابقة في نفس الموقع (|Δlat| و|Δlon| < 0.05):
       delta% = (energy - prev) / prev × 100
       إذا |delta| ≥ 18 ← snapshot_shift، severity = delta ≤ -20 ? high : medium

2) إذا لليوم يوم سابق:
       drop% = (energy - prevDay) / prevDay × 100
       إذا drop ≤ -22 ← day_drop، high إذا ≤ -35
   وإلا (اليوم الأول) وإذا الغد أقل من 0.72 × اليوم ← day_drop للغد

3) أقصى قفزة غيوم بين 8ص و4م:
       إذا ≥ 38 ← cloud_swing، high إذا ≥ 60

4) إذا rain ≥ 50% أو wind ≥ 45 ← weather_risk، high إذا ≥ 70% أو ≥ 60

5) إذا Tmax ≥ 38 و derating ≥ 5 ← heat_derating (info)
```

**التعقيد:** O(H) لقاعدة الغيوم، والباقي ثابت.
**حدود:** قاعدة (1) لا تعمل في أول زيارة، لأنها تحتاج لقطة محفوظة من جلسة سابقة.

## A11. محاكي الطوارئ — `EmergencySimulator`

```
devices = settings.appliances ← {id, name, powerKw, essential}
shedOrder = غير الحرجة مرتبة تنازلياً حسب powerKw

عند التفعيل:
    isActive = true، امسح shedIds والسجل
    soc = startSoc للسيناريو
    لكل جهاز في shedOrder بترتيبه i:
        بعد (320 + i×340) مللي ثانية: أضفه إلى shedIds واكتب سطر سجل
    بعد النهاية + 250 مللي ثانية:
        essentialDraw = مجموع قدرات الأجهزة الحرجة
        saved         = مجموع shedOrder
        runtime       = min(99, usable / max(essentialDraw, 0.15))

usable = max(capacity, 5) × max(soc - 8, 2) / 100
runtime الحالي = usable / max(loadNonShed, 0.15)
```

**التعقيد:** الفرز O(N log N) بحد 12 جهازاً، والتحديث O(N) لكل نقرة.
**الحدود:**
- كل الأجهزة حرجة ← لا شيء يُفصل، و`runtime` يبقى كما هو.
- لا جهاز حرج ← `essentialDraw = 0`، فيُستخدم 0.15 kW كحد أدنى لتفادي القسمة على صفر.
- المؤقتات تُلغى عند إعادة التعيين وعند إغلاق المكوّن (`useEffect` تنظيف).

## A12. تحويل البيانات للرسم — `chartPoints`

```
maxValue = cloud ? 100 : max(values, الحد الأدنى للمقياس)
ratio    = clamp(value / maxValue, 0, 1)
x        = index / (H - 1) × 100
y        = 88 - (value / maxValue) × 70
cloudY   = 88 - (clamp(cloud,0,100) / 100) × 70
لون المقطع بين نقطتين = outputColor((ratio[i-1] + ratio[i]) / 2)
```

التنعيم بمتوسط النقطتين يجعل تدرّج اللون بين المقاطع متصلاً بدل قفزات حادة.

## A13. تخطيط الإنفوجرافيك — `infographic.ts`, `loadInfographic.ts`

```
1) await document.fonts.ready
2) canvas 1080×1920، ctx.direction حسب اللغة
3) heights: رأس ثابت + كتلة إحصاءات + كتلة رسم + كتلة تخطيط + تذييل
   loads: أول 4 صفوف معروضة، والباقي يظهر كشارة +N
4) ارسم ثم canvas.toBlob('image/png')
```

ارتفاع كل قسم مشتق من عدد العناصر المعروضة، فلا يخرج المحتوى عن حدود الصورة
حتى مع 12 جهازاً. الناتج معادلات تخطيط لا طاقة.

## A14. استراتيجية الكاش — `public/sw.js`

```
دورة الحياة:
    install  : addAll(PRECACHE) ثم skipWaiting
    activate : احذف كل كاش ≠ CACHE_NAME ثم clients.claim

عند كل GET من نفس الأصل:
    إذا المسار داخلي (/src/ أو Vite) ← لا تدخّل
    إذا تنقّل صفحة ← الشبكة أولاً
                     خزّن الرد فقط إذا ok و text/html
                     عند الفشل أعد index.html من الكاش
    غير ذلك ← الكاش أولاً، وحدّث في الخلفية
```

رفع `CACHE_NAME` في كل إصدار يضمن حذف الكاش القديم، وإعادة التحميل عند
`controllerchange` تُظهر البناء الجديد فوراً.

---

## جدول التعقيد الكلي

| العملية | عند كل جلب (7 أيام) |
| --- | --- |
| بناء الملخصات | 168 حساب ساعة |
| جدولة الأحمال | ≤ 3.5 ألف مقارنة لكل يوم معروض |
| تدفق الطاقة | 24 خطوة |
| التنبيهات | 24 خطوة |
| الرسم | 24 نقطة |

كل شيء يجري في المتصفح، بلا خادم، وحجم البيانات المتداول أقل من 20 كيلوبايت لكل جلب
قبل الضغط.

آخر تحديث: v1.2.0
