# مساعد الطاقة الشمسية الذكي

لوحة تحكم عربية لمنظومة شمسية منزلية تعمل بالكامل في المتصفح: تجلب توقعات الطقس، تحسب
إنتاج الألواح ساعة بساعة، توزّع الأحمال الثقيلة على ساعات الفائض، تحاكي الطوارئ، وتصدّر
النتيجة صورة جاهزة للمشاركة.

**[تشغيل التطبيق مباشرة](https://rayeqassarhan.github.io/solar-energy-report/)** ·
[الإصدار v1.2.0](https://github.com/rayeqassarhan/solar-energy-report/releases)

![الإصدار](https://img.shields.io/badge/version-1.2.0-0d83c7)
![الواجهة](https://img.shields.io/badge/React-18-149eca)
![اللغة](https://img.shields.io/badge/TypeScript-5-3178c6)
![البناء](https://img.shields.io/badge/Vite-7-646cff)

---

## ماذا يفعل

| الميزة | التفصيل |
| --- | --- |
| توقعات 7 أيام | إشعاع مائل، حرارة، غيوم، أمطار، ريح، شروق وغروب من Open-Meteo |
| حساب الإنتاج | معادلة ساعية بحرارة الخلية (NOCT) وكفاءة النظام والميل والاتجاه |
| تدفق الطاقة | شمسي مباشر، بطارية، شبكة، فائض مُصدَّر أو مُهدر، ونسب الاكتفاء الذاتي |
| جدولة الأحمال | توزيع الغسالة والجلاية والسخان والسيارة على ساعات الفائض، مع بدائل وتبرير |
| محاكي الطوارئ | فصل تلقائي للأحمال غير الحرجة، وقياس الساعات المضافة للبطارية |
| إنفوجرافيك | صورتان 1080×1920: تقرير اليوم وجدول الأحمال، تنزيل أو مشاركة |
| يعمل بلا خادم | كل الحساب في المتصفح، والإعدادات في `localStorage` |
| تطبيق مثبّت | PWA بعامل خدمة، يعمل دون اتصال بعد أول زيارة |
| عربي وإنجليزي | تبديل فوري مع اتجاه RTL/LTR كامل |

## جرّبه الآن

افتح الرابط: <https://rayeqassarhan.github.io/solar-energy-report/>

لا حاجة لحساب ولا لخادم. غيّر الموقع من زر «المفرق، الأردن»، أو افتح «تخصيص» لتضبط
عدد الألواح وقدرتها وسعة البطارية وأجهزة المنزل.

---

## كيف يعمل

```mermaid
flowchart LR
    subgraph EXT["مصادر خارجية"]
        OM["Open-Meteo API<br/>توقعات ساعية ويومية"]
        OSM["OpenStreetMap<br/>بلاطات الخريطة"]
    end

    subgraph APP["التطبيق في المتصفح"]
        FETCH["جلب وتحقق<br/>loadForecast"]
        ENGINE["محرك الحساب<br/>solarEngine"]
        PLAN["جدولة الأحمال<br/>loadPlanner"]
        FLOW["تدفق الطاقة<br/>energyFlow"]
        UI["لوحة التحكم<br/>React"]
        POSTER["مولّد الصور<br/>canvas"]
        STORE["الإعدادات واللقطة<br/>localStorage"]
    end

    OM --> FETCH
    OSM --> UI
    FETCH --> ENGINE
    ENGINE --> PLAN
    ENGINE --> FLOW
    PLAN --> FLOW
    FLOW --> UI
    ENGINE --> UI
    UI --> POSTER
    POSTER --> SHARE["مشاركة أو تنزيل PNG"]
    STORE --> ENGINE
    UI --> STORE
```

### مسار البيانات في سطر واحد

```mermaid
flowchart TD
    A["توقعات خام<br/>168 ساعة"] --> B["ملخصات الأيام<br/>إنتاج، غيوم، نافذة شمسية"]
    B --> C["اليوم المختار"]
    C --> D["توصيات الأحمال<br/>أفضل بداية لكل جهاز"]
    D --> E["خطة الأحمال<br/>تغطية وأسباب"]
    E --> F["محاكاة التدفق<br/>شمس ← بطارية ← شبكة"]
    F --> G["بطاقات الواجهة<br/>ونسب الاكتفاء"]
    C --> H["التنبيهات<br/>تغيّر التوقعات، غيوم، حرارة"]
    E --> I["إنفوجرافيك الجدول"]
    C --> J["إنفوجرافيك اليوم"]
```

المخططات التفصيلية لكل عملية في [`docs/flowcharts.md`](./docs/flowcharts.md).

---

## المعادلة الأساسية

```
E_h = P_kWp × (G / 1000) × (PR / 100) × f_T
f_T = max(0.75, 1 − max(T_cell − 25, 0) × k_T / 100)
T_cell = T_amb + (45 − 20) / 800 × G
```

`G` الإشعاع المائل، `PR` كفاءة النظام، `k_T` معامل الحرارة. الشرح الكامل لكل معادلة،
مع أمثلة رقمية، في [`docs/formulas.md`](./docs/formulas.md).

## البدء السريع

```bash
git clone https://github.com/rayeqassarhan/solar-energy-report.git
cd solar-energy-report
npm install
npm run dev        # http://localhost:12000
```

| الأمر | الوظيفة |
| --- | --- |
| `npm run dev` | خادم تطوير مع تحديث فوري |
| `npm run build` | بناء للإنتاج في `dist/` |
| `npm run preview` | معاينة البناء |
| `npm run lint` | فحص ESLint |
| `npm run typecheck` | فحص أنواع TypeScript |

النشر: كل دفع إلى `main` يشغّل GitHub Actions ويحدّث الصفحة تلقائياً.

## بنية المشروع

```
src/
├─ App.tsx                  لوحة التحكم، الحالة، وأحداث المستخدم
├─ i18n.ts                  كل النصوص بالعربية والإنجليزية
├─ types.ts                 أنواع الإعدادات والأجهزة والتوقعات
├─ components/
│  ├─ SmartLoadAdvisor.tsx  خطط التشغيل والأجهزة
│  ├─ EnergyFlowCard.tsx    بطاقة تدفق الطاقة
│  ├─ EmergencySimulator.tsx محاكي الطوارئ وفصل الأحمال
│  └─ LocationMap.tsx       خريطة اختيار الموقع
└─ utils/
   ├─ solarEngine.ts        الجلب والتحقق وحساب الطاقة والتوصيات والتنبيهات
   ├─ loadPlanner.ts        خطط التشغيل الجاهزة والخطة النهائية
   ├─ energyFlow.ts         محاكاة التدفق ساعة بساعة
   ├─ infographic.ts        إنفوجرافيك اليوم
   ├─ loadInfographic.ts    إنفوجرافيك جدول الأحمال
   ├─ canvasUtils.ts        أدوات الرسم على canvas
   └─ chartColors.ts        تدرّجات ألوان الرسم
docs/                       المعادلات والمخططات والخوارزميات
public/sw.js                عامل الخدمة للعمل دون اتصال
```

## التوثيق

| الملف | المحتوى |
| --- | --- |
| [`docs/formulas.md`](./docs/formulas.md) | كل معادلة في التطبيق، بشرح وأمثلة وحدود النموذج |
| [`docs/flowcharts.md`](./docs/flowcharts.md) | مخططات سير العمليات ودورة حياة عامل الخدمة |
| [`docs/algorithms.md`](./docs/algorithms.md) | الخوارزميات بشبه كود، وحالة الحدود، والتعقيد |
| [`AGENTS.md`](./AGENTS.md) | قواعد العمل على الكود، والبنية، والاصطلاحات |

## حدود مهمة

- التوقعات من نموذج Open-Meteo، ونسبة الخطأ المتوقعة بين ±8% و±25% حسب الغيوم والأمطار.
- حرارة الخلية تُقدَّر بـ NOCT ثابت، فلا يعرف النموذج أثر الريح أو التهوية على الألواح.
- لا يُحسب الغبار ولا الظل المحلي ولا كفاءة العاكس الحقيقية؛ أدخل الكفاءة يدوياً.
- البطارية تُحاكى بحدود سعة وطاقة فقط، دون حدود قدرة شحن أو تفريغ لحظية.
- النتائج تقديرية ولا تُغني عن أنظمة الحماية الكهربائية أو رأي فني مؤهل.

## الترخيص

لم يُضف ملف ترخيص بعد. تواصل مع المالك قبل إعادة الاستخدام أو التوزيع.

---

## English summary

An offline-first Arabic/English dashboard for a home solar system. It pulls a 7-day
Open-Meteo forecast, models hourly PV output with NOCT cell temperature, simulates
hour-by-hour energy flow (solar → battery → grid), schedules heavy appliances onto
surplus hours, demos load shedding in an emergency simulator, and exports PNG
infographics. React 18 + TypeScript + Vite, no backend: settings live in
`localStorage`, and a service worker keeps the app usable offline.

Docs: [formulas](./docs/formulas.md) · [flowcharts](./docs/flowcharts.md) ·
[algorithms](./docs/algorithms.md)
