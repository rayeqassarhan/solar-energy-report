import { formatClock, formatLocalizedLocation, translations } from '@/i18n';
import type { DaySummary, Language, LoadPlanSource, PlannedLoad, SystemSettings } from '@/types';
import { drawRoundedRect, drawText, drawWrappedText } from '@/utils/canvasUtils';
import { summarizePlan } from '@/utils/loadPlanner';
import { WATERMARK_TEXT } from '@/utils/solarEngine';

const STATUS_COLORS = {
  optimal: { from: '#18b08a', to: '#0e8f6f', soft: '#e3f8f0', text: '#0b6b52' },
  partial: { from: '#f2b13c', to: '#e0901a', soft: '#fdf3dd', text: '#9a5d04' },
  defer: { from: '#ef7f72', to: '#d95a4d', soft: '#fdeceb', text: '#a8372d' },
};

export const createLoadScheduleInfographicBlob = async (
  settings: SystemSettings,
  day: DaySummary,
  loads: PlannedLoad[],
  planSource: LoadPlanSource,
  lang: Language,
): Promise<Blob | null> => {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // fall back to system fonts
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
  const pad = 54;
  const contentW = canvas.width - pad * 2;
  const xStart = isRtl ? canvas.width - pad : pad;
  const locName = formatLocalizedLocation(settings.locationName, lang);
  const summary = summarizePlan(loads);
  // The fixed 1080x1920 layout has room for four appliance rows; extras are summarised as a count.
  const shownLoads = loads.slice(0, 4);
  const hiddenCount = loads.length - shownLoads.length;
  const planLabel = planSource === 'custom' ? t.loadCustomPreset : t.loadPresets[planSource].label;

  if ('direction' in ctx) {
    (ctx as CanvasRenderingContext2D & { direction: CanvasDirection }).direction = isRtl ? 'rtl' : 'ltr';
  }

  ctx.fillStyle = '#f2faf7';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const glow = ctx.createRadialGradient(isRtl ? 880 : 200, 140, 40, isRtl ? 880 : 200, 140, 520);
  glow.addColorStop(0, 'rgba(24, 176, 138, 0.16)');
  glow.addColorStop(1, 'rgba(24, 176, 138, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, 640);

  // Header
  const headerGrad = ctx.createLinearGradient(0, 0, canvas.width, 285);
  headerGrad.addColorStop(0, '#04302e');
  headerGrad.addColorStop(0.55, '#0b6b60');
  headerGrad.addColorStop(1, '#13a68c');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, canvas.width, 285);

  const emblemX = isRtl ? 140 : canvas.width - 140;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  [95, 140].forEach((radius) => {
    ctx.beginPath();
    ctx.arc(emblemX, 140, radius, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.restore();
  ctx.beginPath();
  ctx.arc(emblemX, 140, 52, 0, Math.PI * 2);
  ctx.fillStyle = '#f7c34a';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(emblemX, 140, 24, 0, Math.PI * 2);
  ctx.fillStyle = '#fff6d8';
  ctx.fill();

  drawText(ctx, t.infographicHeaderEyebrow, xStart, 72, '700 20px "Space Grotesk", sans-serif', '#8fe3cd', startAlign);
  drawText(ctx, t.loadInfoTitle, xStart, 146, '800 54px Cairo, sans-serif', '#ffffff', startAlign);
  drawText(ctx, `${t.loadInfoSubtitle}  •  ${day.label}`, xStart, 198, '600 25px Cairo, sans-serif', '#c9f3e6', startAlign);
  drawText(ctx, `${locName}  •  ${t.infographicGeneratedAt}: ${formatClock(new Date(), lang)}`, xStart, 246, '500 20px Cairo, sans-serif', '#9fded0', startAlign);

  // Summary card
  const sumY = 315;
  const sumH = 205;
  drawRoundedRect(ctx, pad, sumY, contentW, sumH, 28);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cfe9e0';
  ctx.lineWidth = 2;
  ctx.stroke();

  const stats = [
    { label: t.loadInfoTotal, value: `${summary.totalKwh.toFixed(1)}`, unit: 'kWh', color: '#0b3b4a' },
    { label: t.loadInfoCovered, value: `${summary.coveragePct}%`, unit: `${summary.coveredKwh.toFixed(1)} kWh`, color: '#0e8f6f' },
    { label: t.loadInfoGrid, value: `${summary.gridKwh.toFixed(1)}`, unit: 'kWh', color: summary.gridKwh > 0.05 ? '#c9781a' : '#0e8f6f' },
  ];
  const statW = contentW / 3;
  stats.forEach((stat, index) => {
    const centerX = pad + statW * index + statW / 2;
    if (index > 0) {
      ctx.strokeStyle = '#e3f0eb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pad + statW * index, sumY + 42);
      ctx.lineTo(pad + statW * index, sumY + sumH - 42);
      ctx.stroke();
    }
    drawText(ctx, stat.label, centerX, sumY + 62, '700 22px Cairo, sans-serif', '#5c7a75', 'center');
    drawText(ctx, stat.value, centerX, sumY + 130, '800 58px "Space Grotesk", Cairo, sans-serif', stat.color, 'center');
    drawText(ctx, stat.unit, centerX, sumY + 168, '600 21px "Space Grotesk", Cairo, sans-serif', '#7d9591', 'center');
  });

  // Timeline card
  const timeY = 555;
  const timeH = 370;
  drawRoundedRect(ctx, pad, timeY, contentW, timeH, 26);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cfe9e0';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawText(ctx, t.loadInfoTimeline, xStart, timeY + 50, '800 28px Cairo, sans-serif', '#0b3b4a', startAlign);
  drawRoundedRect(ctx, isRtl ? pad + 26 : pad + contentW - 176, timeY + 26, 150, 40, 20);
  ctx.fillStyle = '#e3f8f0';
  ctx.fill();
  drawText(ctx, planLabel, (isRtl ? pad + 26 : pad + contentW - 176) + 75, timeY + 53, '700 19px Cairo, sans-serif', '#0b6b52', 'center');

  const firstStart = Math.min(...shownLoads.map((load) => day.hours[load.startHourIndex]?.hourOfDay ?? 8));
  const lastEnd = Math.max(...shownLoads.map((load) => day.hours[load.endHourIndex]?.hourOfDay ?? 18));
  const domainStart = Math.max(0, Math.min(6, Math.floor(firstStart) - 1));
  const domainEnd = Math.min(24, Math.max(20, Math.ceil(lastEnd) + 1));
  const span = Math.max(1, domainEnd - domainStart);

  const labelW = 190;
  const trackLeft = isRtl ? pad + 40 : pad + labelW + 30;
  const trackRight = isRtl ? pad + contentW - labelW - 30 : pad + contentW - 40;
  const trackW = trackRight - trackLeft;
  const toX = (hour: number): number => trackLeft + ((hour - domainStart) / span) * trackW;

  const rowsTop = timeY + 92;
  const rowH = 54;
  ctx.strokeStyle = '#edf6f2';
  ctx.lineWidth = 1.5;
  for (let hour = Math.ceil(domainStart / 2) * 2; hour <= domainEnd; hour += 2) {
    const x = toX(hour);
    ctx.beginPath();
    ctx.moveTo(x, rowsTop - 8);
    ctx.lineTo(x, rowsTop + rowH * shownLoads.length + 4);
    ctx.stroke();
  }

  shownLoads.forEach((load, index) => {
    const rowY = rowsTop + index * rowH;
    const startHour = day.hours[load.startHourIndex]?.hourOfDay ?? 0;
    const endHour = Math.min(24, startHour + load.durationHours);
    const nameX = isRtl ? trackRight + labelW : pad + 40;
    const nameAlign: CanvasTextAlign = isRtl ? 'right' : 'left';

    drawText(ctx, load.name, nameX, rowY + 34, '700 22px Cairo, sans-serif', '#123c4a', nameAlign);

    const x1 = toX(startHour);
    const x2 = Math.max(toX(endHour), x1 + 44);
    const colors = STATUS_COLORS[load.status];
    const blockGrad = ctx.createLinearGradient(x1, rowY, x2, rowY + 40);
    blockGrad.addColorStop(0, colors.from);
    blockGrad.addColorStop(1, colors.to);
    drawRoundedRect(ctx, Math.min(x1, x2), rowY, Math.abs(x2 - x1), 40, 12);
    ctx.fillStyle = blockGrad;
    ctx.fill();
    drawText(
      ctx,
      `${load.solarCoveragePct}%`,
      Math.min(x1, x2) + Math.abs(x2 - x1) / 2,
      rowY + 27,
      '800 18px "Space Grotesk", Cairo, sans-serif',
      '#ffffff',
      'center',
    );
  });

  const axisY = rowsTop + rowH * shownLoads.length + 24;
  for (let hour = Math.ceil(domainStart / 2) * 2; hour <= domainEnd; hour += 2) {
    drawText(ctx, `${hour}:00`, toX(hour), axisY, '600 16px "Space Grotesk", sans-serif', '#7d9591', 'center');
  }

  // Per-appliance reasons card
  const loadsY = 955;
  const rowCardH = 148;
  const loadsH = 70 + rowCardH * shownLoads.length;
  drawRoundedRect(ctx, pad, loadsY, contentW, loadsH, 26);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = '#cfe9e0';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawText(ctx, t.loadInfoWhy, xStart, loadsY + 46, '800 28px Cairo, sans-serif', '#0b3b4a', startAlign);

  shownLoads.forEach((load, index) => {
    const rowY = loadsY + 66 + index * rowCardH;
    const colors = STATUS_COLORS[load.status];
    drawRoundedRect(ctx, pad + 22, rowY, contentW - 44, rowCardH - 14, 18);
    ctx.fillStyle = index % 2 === 0 ? '#f5fbf8' : '#eef8f4';
    ctx.fill();

    const nameX = isRtl ? pad + contentW - 44 : pad + 44;
    drawText(ctx, load.name, nameX, rowY + 36, '800 23px Cairo, sans-serif', '#123c4a', startAlign);
    drawText(
      ctx,
      `${load.startLabel} – ${load.endLabel}  •  ${load.powerKw} kW`,
      nameX,
      rowY + 64,
      '700 19px "Space Grotesk", Cairo, sans-serif',
      '#0e8f6f',
      startAlign,
    );

    const badgeW = 116;
    const badgeX = isRtl ? pad + 44 : pad + contentW - 44 - badgeW;
    drawRoundedRect(ctx, badgeX, rowY + 16, badgeW, 36, 18);
    ctx.fillStyle = colors.soft;
    ctx.fill();
    drawText(ctx, `${load.solarCoveragePct}%`, badgeX + badgeW / 2, rowY + 41, '800 19px "Space Grotesk", sans-serif', colors.text, 'center');

    const reasonWidth = contentW - 44 - badgeW - 70;
    load.reasons.slice(0, 2).forEach((reason, reasonIndex) => {
      drawWrappedText(
        ctx,
        `• ${reason}`,
        nameX,
        rowY + 94 + reasonIndex * 26,
        reasonWidth,
        '600 16px Cairo, sans-serif',
        '#54736d',
        startAlign,
        21,
        1,
      );
    });
  });

  if (hiddenCount > 0) {
    drawText(
      ctx,
      `+${hiddenCount}`,
      isRtl ? pad + 40 : pad + contentW - 40,
      loadsY + 46,
      '800 22px "Space Grotesk", Cairo, sans-serif',
      '#7d9591',
      isRtl ? 'left' : 'right',
    );
  }

  // Day insights strip
  const insightY = loadsY + loadsH + 28;
  drawRoundedRect(ctx, pad, insightY, contentW, 150, 22);
  ctx.fillStyle = '#fff8e6';
  ctx.fill();
  ctx.strokeStyle = '#f0d391';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawText(ctx, `☀  ${t.peakWindowText(day.sunrise, day.sunset)}`, xStart, insightY + 46, '700 22px Cairo, sans-serif', '#8a5c0a', startAlign);
  drawText(
    ctx,
    `${t.advisorSurplusLabel}: ${day.surplusTotal.toFixed(1)} kWh  •  ${t.peakOutputLabel(day.peakHour, day.peakEnergy.toFixed(1))}`,
    xStart,
    insightY + 82,
    '600 19px Cairo, sans-serif',
    '#8a5c0a',
    startAlign,
  );
  drawText(
    ctx,
    `${t.infographicSystemFooter(settings.panelCount, settings.panelWattage, ((settings.panelCount * settings.panelWattage) / 1000).toFixed(2), settings.systemType === 'gridtied' ? null : settings.batteryCapacity)}`,
    xStart,
    insightY + 118,
    '600 19px Cairo, sans-serif',
    '#8a5c0a',
    startAlign,
  );

  // Footer
  ctx.fillStyle = '#04302e';
  ctx.fillRect(0, 1815, canvas.width, 105);
  drawText(ctx, t.loadInfoFooter, canvas.width / 2, 1858, '700 22px Cairo, sans-serif', '#ffffff', 'center');
  drawText(
    ctx,
    WATERMARK_TEXT,
    canvas.width / 2,
    1896,
    '500 18px "Space Grotesk", Cairo, sans-serif',
    '#8fe3cd',
    'center',
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
};
