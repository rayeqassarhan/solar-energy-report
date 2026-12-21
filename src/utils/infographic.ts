import { formatClock, formatLocalizedLocation, translations } from '@/i18n';
import type { DaySummary, Language, LoadRecommendation, SystemSettings } from '@/types';
import { WATERMARK_TEXT } from '@/utils/solarEngine';

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void => {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

const drawText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  font: string,
  color: string,
  align: CanvasTextAlign,
): void => {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
};

export const createDailyInfographicBlob = async (
  settings: SystemSettings,
  selectedDay: DaySummary,
  recommendations: LoadRecommendation[],
  lang: Language,
): Promise<Blob | null> => {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed with fallback font
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }

  const t = translations[lang];
  const isRtl = lang === 'ar';
  const startAlign: CanvasTextAlign = isRtl ? 'right' : 'left';
  const endAlign: CanvasTextAlign = isRtl ? 'left' : 'right';
  const pad = 54;
  const contentW = canvas.width - pad * 2;
  const xStart = isRtl ? canvas.width - pad : pad;
  const xEnd = isRtl ? pad : canvas.width - pad;

  const systemKwp = (settings.panelCount * settings.panelWattage) / 1000;
  const capacityPct = Math.min(100, Math.round((selectedDay.energy / Math.max(systemKwp * 5, 1)) * 100));
  const locName = formatLocalizedLocation(settings.locationName, lang);

  // Set direction on canvas context if supported (modern browsers)
  if ('direction' in ctx) {
    (ctx as CanvasRenderingContext2D & { direction: CanvasDirection }).direction = isRtl ? 'rtl' : 'ltr';
  }

  // Background
  ctx.fillStyle = '#f3f8ff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle decorative ambient glows
  const topGlow = ctx.createRadialGradient(isRtl ? 180 : 900, 120, 40, isRtl ? 180 : 900, 120, 520);
  topGlow.addColorStop(0, 'rgba(13, 131, 199, 0.14)');
  topGlow.addColorStop(1, 'rgba(13, 131, 199, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, canvas.width, 650);

  // 1. Header Banner (0 -> 255)
  const headerGrad = ctx.createLinearGradient(0, 0, canvas.width, 255);
  headerGrad.addColorStop(0, '#062456');
  headerGrad.addColorStop(0.55, '#0a4b91');
  headerGrad.addColorStop(1, '#0e82bd');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, canvas.width, 255);

  // Subtle concentric rings on opposite side
  const ringCx = isRtl ? 120 : canvas.width - 120;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ringCx, 125, 120, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ringCx, 125, 175, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Sun emblem
  ctx.beginPath();
  ctx.arc(ringCx, 125, 48, 0, Math.PI * 2);
  ctx.fillStyle = '#f6b739';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ringCx, 125, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#fff5d1';
  ctx.fill();

  drawText(ctx, t.infographicHeaderEyebrow, xStart, 68, '700 20px "Space Grotesk", sans-serif', '#9ed9f7', startAlign);
  drawText(ctx, t.infographicDailyReport, xStart, 134, '800 54px Cairo, sans-serif', '#ffffff', startAlign);
  drawText(ctx, `${locName}  •  ${selectedDay.label}`, xStart, 192, '600 26px Cairo, sans-serif', '#d7eefc', startAlign);
  drawText(ctx, `${t.infographicGeneratedAt}: ${formatClock(new Date(), lang)}`, xStart, 232, '500 20px Cairo, sans-serif', '#9fd2ee', startAlign);

  // 2. Hero Daily Energy Card (285 -> 540)
  const heroY = 285;
  const heroH = 255;
  drawRoundedRect(ctx, pad, heroY, contentW, heroH, 30);
  const heroGrad = ctx.createLinearGradient(pad, heroY, pad + contentW, heroY + heroH);
  heroGrad.addColorStop(0, '#0a3a94');
  heroGrad.addColorStop(0.65, '#0b74bd');
  heroGrad.addColorStop(1, '#1097bc');
  ctx.fillStyle = heroGrad;
  ctx.fill();

  // Capacity ring inside hero card
  const gaugeCx = isRtl ? pad + 150 : pad + contentW - 150;
  const gaugeCy = heroY + heroH / 2;
  const gaugeR = 82;
  ctx.beginPath();
  ctx.arc(gaugeCx, gaugeCy, gaugeR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 18;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(gaugeCx, gaugeCy, gaugeR, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * capacityPct) / 100);
  ctx.strokeStyle = '#f8bf3e';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.stroke();

  drawText(ctx, `${capacityPct}%`, gaugeCx, gaugeCy + 10, '800 44px "Space Grotesk", sans-serif', '#ffffff', 'center');
  drawText(ctx, t.ofCapacity, gaugeCx, gaugeCy + 42, '600 18px Cairo, sans-serif', '#cde9fb', 'center');

  const heroTextX = isRtl ? pad + contentW - 44 : pad + 44;
  drawText(ctx, t.chartExpectedToday, heroTextX, heroY + 62, '700 25px Cairo, sans-serif', '#bee3f8', startAlign);
  drawText(ctx, `${selectedDay.energy.toFixed(1)} kWh`, heroTextX, heroY + 148, '800 80px "Space Grotesk", Cairo, sans-serif', '#ffffff', startAlign);

  // Peak & cloud badge inside hero
  const impactInfo = t.cloudImpact[selectedDay.cloudImpactLevel];
  const pillColor = selectedDay.cloudImpactLevel === 'optimal'
    ? '#2ca77d'
    : selectedDay.cloudImpactLevel === 'moderate'
      ? '#e68c16'
      : '#d4544d';
  const pillW = 240;
  const pillX = isRtl ? heroTextX - pillW : heroTextX;
  drawRoundedRect(ctx, pillX, heroY + 178, pillW, 48, 24);
  ctx.fillStyle = pillColor;
  ctx.fill();
  drawText(ctx, impactInfo.label, pillX + pillW / 2, heroY + 210, '700 22px Cairo, sans-serif', '#ffffff', 'center');

  // 3. 2x2 Big Stat Cards (570 -> 885)
  const gap = 22;
  const cardW = (contentW - gap) / 2;
  const cardH = 146;
  const row1Y = 570;
  const row2Y = row1Y + cardH + gap;

  const statCards = [
    {
      x: isRtl ? pad + cardW + gap : pad,
      y: row1Y,
      accent: '#f09e18',
      label: t.temperatureTitle,
      value: `${Math.round(selectedDay.maxTemperature)}° / ${Math.round(selectedDay.minTemperature)}°`,
      sub: `${t.sunrise} ${selectedDay.sunrise} • ${t.sunset} ${selectedDay.sunset}`,
    },
    {
      x: isRtl ? pad : pad + cardW + gap,
      y: row1Y,
      accent: '#0d83c7',
      label: t.infographicCloudLabel,
      value: `${selectedDay.avgCloudCover}%`,
      sub: `${t.infographicIrradianceLabel}: ${selectedDay.avgIrradiance} W/m²`,
    },
    {
      x: isRtl ? pad + cardW + gap : pad,
      y: row2Y,
      accent: '#147f8f',
      label: t.infographicRainLabel,
      value: `${Math.round(selectedDay.rainProbability)}%`,
      sub: `${t.heatDerating}: -${selectedDay.tempDeratingPct}%`,
    },
    {
      x: isRtl ? pad : pad + cardW + gap,
      y: row2Y,
      accent: '#3b82f6',
      label: t.infographicWindLabel,
      value: `${Math.round(selectedDay.windSpeed)} ${t.windUnit}`,
      sub: `${t.peakIrradiance}: ${selectedDay.peakIrradiance} W/m²`,
    },
  ];

  statCards.forEach((card) => {
    drawRoundedRect(ctx, card.x, card.y, cardW, cardH, 24);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#d3e3f2';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Accent bar
    ctx.fillStyle = card.accent;
    drawRoundedRect(ctx, isRtl ? card.x + cardW - 14 : card.x + 4, card.y + 24, 10, cardH - 48, 5);
    ctx.fill();

    const innerX = isRtl ? card.x + cardW - 34 : card.x + 34;
    drawText(ctx, card.label, innerX, card.y + 42, '700 22px Cairo, sans-serif', '#53647f', startAlign);
    drawText(ctx, card.value, innerX, card.y + 94, '800 40px "Space Grotesk", Cairo, sans-serif', '#062356', startAlign);
    drawText(ctx, card.sub, innerX, card.y + 128, '600 18px Cairo, sans-serif', '#6d7f9b', startAlign);
  });

  // 4. Hourly Output Bar Chart (918 -> 1255)
  const chartCardY = 918;
  const chartCardH = 335;
  drawRoundedRect(ctx, pad, chartCardY, contentW, chartCardH, 26);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#d3e3f2';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawText(ctx, t.infographicChartTitle, xStart, chartCardY + 50, '800 28px Cairo, sans-serif', '#062356', startAlign);
  drawText(ctx, `${selectedDay.peakHour} (${selectedDay.peakEnergy.toFixed(1)} kWh)`, xEnd, chartCardY + 48, '700 22px "Space Grotesk", Cairo, sans-serif', '#e68c16', endAlign);

  const daytime = selectedDay.hours.filter((h) => h.hourOfDay >= 6 && h.hourOfDay <= 19);
  const bars = daytime.length > 0 ? daytime : selectedDay.hours.slice(6, 20);
  const maxBar = Math.max(...bars.map((h) => h.energy), 0.5);

  const plotLeft = pad + 34;
  const plotRight = pad + contentW - 34;
  const plotTop = chartCardY + 95;
  const plotBottom = chartCardY + chartCardH - 64;
  const plotH = plotBottom - plotTop;
  const plotW = plotRight - plotLeft;

  // Baseline grid lines
  ctx.strokeStyle = '#e5eef6';
  ctx.lineWidth = 2;
  [plotTop, plotTop + plotH / 2, plotBottom].forEach((gy) => {
    ctx.beginPath();
    ctx.moveTo(plotLeft, gy);
    ctx.lineTo(plotRight, gy);
    ctx.stroke();
  });

  const step = plotW / Math.max(bars.length, 1);
  const barW = Math.max(24, step * 0.62);
  bars.forEach((hour, idx) => {
    const hVal = Math.max(6, (hour.energy / maxBar) * plotH);
    const bx = plotLeft + idx * step + (step - barW) / 2;
    const by = plotBottom - hVal;

    const isPeak = hour.energy >= selectedDay.peakEnergy * 0.94 && hour.energy > 0.2;
    const grad = ctx.createLinearGradient(0, by, 0, plotBottom);
    if (isPeak) {
      grad.addColorStop(0, '#f59e0b');
      grad.addColorStop(1, '#facc15');
    } else {
      grad.addColorStop(0, '#0d83c7');
      grad.addColorStop(1, '#6ec2ea');
    }

    drawRoundedRect(ctx, bx, by, barW, hVal, 10);
    ctx.fillStyle = grad;
    ctx.fill();

    if (isPeak || idx % 3 === 0 || idx === bars.length - 1) {
      if (hour.energy >= 0.4) {
        drawText(ctx, hour.energy.toFixed(1), bx + barW / 2, by - 10, '700 17px "Space Grotesk", sans-serif', '#0b4f9b', 'center');
      }
    }
    if (idx % 2 === 0 || idx === bars.length - 1) {
      drawText(ctx, hour.shortLabel, bx + barW / 2, plotBottom + 34, '700 19px "Space Grotesk", Cairo, sans-serif', '#53647f', 'center');
    }
  });

  // 5. Smart Load Scheduling Section (1285 -> 1678)
  const loadsCardY = 1285;
  const loadsCardH = 390;
  drawRoundedRect(ctx, pad, loadsCardY, contentW, loadsCardH, 26);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#d3e3f2';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawText(ctx, t.infographicLoadsTitle, xStart, loadsCardY + 52, '800 28px Cairo, sans-serif', '#062356', startAlign);

  recommendations.slice(0, 4).forEach((rec, index) => {
    const rowY = loadsCardY + 78 + index * 74;
    drawRoundedRect(ctx, pad + 26, rowY, contentW - 52, 62, 16);
    ctx.fillStyle = index % 2 === 0 ? '#f4f9ff' : '#eef5fd';
    ctx.fill();

    const appName = t.appliances[rec.id].name;
    const statusBg = rec.status === 'optimal' ? '#e1f6ed' : rec.status === 'partial' ? '#fff3d6' : '#fde8e7';
    const statusColor = rec.status === 'optimal' ? '#147a57' : rec.status === 'partial' ? '#a56200' : '#b23630';
    const badgeText = rec.status === 'defer'
      ? t.infographicDeferBadge
      : `${rec.solarCoveragePct}%`;

    const nameX = isRtl ? pad + contentW - 52 : pad + 52;
    drawText(ctx, appName, nameX, rowY + 39, '700 24px Cairo, sans-serif', '#062356', startAlign);

    const timeText = rec.status === 'defer'
      ? (rec.deferToLabel ? `→ ${rec.deferToLabel}` : t.statusDefer)
      : `${rec.startLabel} – ${rec.endLabel}`;
    drawText(ctx, timeText, canvas.width / 2, rowY + 39, '700 22px "Space Grotesk", Cairo, sans-serif', '#0b4f9b', 'center');

    const badgeW = 128;
    const badgeX = isRtl ? pad + 44 : pad + contentW - 44 - badgeW;
    drawRoundedRect(ctx, badgeX, rowY + 12, badgeW, 38, 19);
    ctx.fillStyle = statusBg;
    ctx.fill();
    drawText(ctx, badgeText, badgeX + badgeW / 2, rowY + 38, '800 20px "Space Grotesk", Cairo, sans-serif', statusColor, 'center');
  });

  // 6. Disclaimer & Error Margin Strip (1704 -> 1790)
  const discY = 1704;
  drawRoundedRect(ctx, pad, discY, contentW, 82, 20);
  ctx.fillStyle = '#fff8e8';
  ctx.fill();
  ctx.strokeStyle = '#f2d38a';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawText(
    ctx,
    `⚠  ${t.infographicErrorNote(selectedDay.errorMarginPct)}`,
    canvas.width / 2,
    discY + 50,
    '700 23px Cairo, sans-serif',
    '#7c5206',
    'center',
  );

  // Subtle diagonal watermark preserved
  ctx.save();
  ctx.translate(canvas.width / 2, 1080);
  ctx.rotate(-Math.PI / 6);
  drawText(ctx, WATERMARK_TEXT, 0, 0, '700 50px "Space Grotesk", Cairo, sans-serif', 'rgba(6, 35, 86, 0.055)', 'center');
  ctx.restore();

  // 7. Footer (1815 -> 1920)
  ctx.fillStyle = '#062456';
  ctx.fillRect(0, 1815, canvas.width, 105);

  drawText(
    ctx,
    t.infographicSystemFooter(settings.panelCount, settings.panelWattage, systemKwp.toFixed(2), settings.batteryCapacity),
    canvas.width / 2,
    1858,
    '700 22px Cairo, "Space Grotesk", sans-serif',
    '#ffffff',
    'center',
  );
  drawText(
    ctx,
    `${t.infographicSourceFooter}  •  ${WATERMARK_TEXT}`,
    canvas.width / 2,
    1895,
    '500 18px "Space Grotesk", Cairo, sans-serif',
    '#9ed2ee',
    'center',
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
};
