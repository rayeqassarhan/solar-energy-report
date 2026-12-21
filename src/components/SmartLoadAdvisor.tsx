import {
  ArrowRight,
  Car,
  CheckCircle2,
  Clock,
  Flame,
  Sparkles,
  TriangleAlert,
  UtensilsCrossed,
  WashingMachine,
} from 'lucide-react';
import type { ApplianceId, DaySummary, LoadRecommendation, Language } from '@/types';
import type { Translation } from '@/i18n';

type SmartLoadAdvisorProps = {
  t: Translation;
  lang: Language;
  selectedDay?: DaySummary;
  mood: 'optimal' | 'balanced' | 'weak';
  bestAlternative?: DaySummary;
  bestAlternativeGainPct: number;
  items: LoadRecommendation[];
  baseLoadKw: number;
  onBaseLoadChange: (value: number) => void;
  onSelectDate: (date: string) => void;
  isLoading: boolean;
};

const getApplianceIcon = (id: ApplianceId) => {
  switch (id) {
    case 'washer':
      return WashingMachine;
    case 'dishwasher':
      return UtensilsCrossed;
    case 'water_heater':
      return Flame;
    case 'ev_charger':
      return Car;
  }
};

function SmartLoadAdvisor({
  t,
  selectedDay,
  mood,
  bestAlternative,
  bestAlternativeGainPct,
  items,
  baseLoadKw,
  onBaseLoadChange,
  onSelectDate,
  isLoading,
}: SmartLoadAdvisorProps) {
  const moodText = mood === 'optimal'
    ? t.advisorMoodOptimal
    : mood === 'balanced'
      ? t.advisorMoodBalanced
      : t.advisorMoodWeak;

  return (
    <section className="card advisor-card" id="smart-load-advisor">
      <div className="section-header">
        <div>
          <div className="card-heading">
            <span>{t.advisorTitle}</span>
            <Sparkles size={19} />
          </div>
          <p>{t.advisorSubtitle}</p>
        </div>
        <div className="advisor-controls">
          <div className="surplus-pill">
            <span>{t.advisorSurplusLabel}</span>
            <strong>{isLoading ? '--' : `${(selectedDay?.surplusTotal ?? 0).toFixed(1)} kWh`}</strong>
          </div>
        </div>
      </div>

      <div className={`advisor-mood mood-${mood}`}>
        <div className="advisor-mood-main">
          {mood === 'optimal' ? <CheckCircle2 size={18} /> : mood === 'balanced' ? <Clock size={18} /> : <TriangleAlert size={18} />}
          <div>
            <strong>{moodText}</strong>
            {mood === 'weak' && bestAlternative && (
              <small>{t.advisorWeakHint(bestAlternative.label, bestAlternativeGainPct)}</small>
            )}
          </div>
        </div>
        {mood === 'weak' && bestAlternative && (
          <button
            type="button"
            className="advisor-jump-btn"
            onClick={() => onSelectDate(bestAlternative.date)}
          >
            <span>{t.advisorSwitchBestDay}</span>
            <ArrowRight size={14} className="dir-flip-icon" />
          </button>
        )}
      </div>

      <div className="baseload-bar">
        <label htmlFor="baseload-slider">
          <span>{t.advisorBaseLoadAdjust}</span>
          <strong>{baseLoadKw.toFixed(2)} kW</strong>
        </label>
        <input
          id="baseload-slider"
          type="range"
          min="0.2"
          max="2.5"
          step="0.05"
          value={baseLoadKw}
          onChange={(event) => onBaseLoadChange(Number(event.target.value))}
        />
      </div>

      {isLoading ? (
        <div className="chart-loading">{t.calculating}</div>
      ) : (
        <div className="appliances-grid">
          {items.map((item) => {
            const Icon = getApplianceIcon(item.id);
            const info = t.appliances[item.id];
            const statusLabel = item.status === 'optimal'
              ? t.statusOptimal
              : item.status === 'partial'
                ? t.statusPartial
                : t.statusDefer;

            const advice = item.status === 'optimal'
              ? t.optimalAdvice
              : item.status === 'partial'
                ? t.partialAdvice(item.gridOrBatteryNeededKwh.toFixed(1))
                : item.deferToLabel
                  ? t.deferAdvice(item.deferToLabel)
                  : t.deferGeneral;

            return (
              <article className={`appliance-card status-${item.status}`} key={item.id}>
                <div className="appliance-top">
                  <div className="appliance-icon-wrap">
                    <Icon size={19} />
                  </div>
                  <div className="appliance-title">
                    <strong>{info.name}</strong>
                    <small>{info.desc} • {item.powerKw} kW</small>
                  </div>
                  <span className={`status-badge badge-${item.status}`}>{statusLabel}</span>
                </div>

                <div className="appliance-window">
                  <Clock size={14} />
                  <span>{t.recommendedWindow}:</span>
                  <b>{item.status === 'defer' ? (item.deferToLabel ?? t.statusDefer) : `${item.startLabel} – ${item.endLabel}`}</b>
                </div>

                <div className="coverage-row">
                  <span>{t.solarCoverage}</span>
                  <b>{item.solarCoveragePct}%</b>
                </div>
                <div className="coverage-track">
                  <i style={{ width: `${item.solarCoveragePct}%` }} />
                </div>

                <p className="appliance-advice">{advice}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default SmartLoadAdvisor;
