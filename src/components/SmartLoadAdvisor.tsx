import {
  ArrowRight,
  Car,
  CheckCircle2,
  Clock,
  Flame,
  Info,
  Share2,
  Sparkles,
  TriangleAlert,
  UtensilsCrossed,
  Wand2,
  WashingMachine,
} from 'lucide-react';
import type { ApplianceId, DaySummary, LoadPlanSource, LoadPresetId, PlannedLoad } from '@/types';
import type { Translation } from '@/i18n';
import { LOAD_PRESETS, hourOptionsFor, summarizePlan } from '@/utils/loadPlanner';

type SmartLoadAdvisorProps = {
  t: Translation;
  selectedDay?: DaySummary;
  mood: 'optimal' | 'balanced' | 'weak';
  bestAlternative?: DaySummary;
  bestAlternativeGainPct: number;
  baseLoadKw: number;
  onBaseLoadChange: (value: number) => void;
  onSelectDate: (date: string) => void;
  isLoading: boolean;
  loads: PlannedLoad[];
  planSource: LoadPlanSource;
  onApplyPreset: (preset: LoadPresetId) => void;
  onChangeStart: (id: ApplianceId, index: number) => void;
  onAutoPick: (id: ApplianceId) => void;
  onShare: () => void;
  isSharing: boolean;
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
  baseLoadKw,
  onBaseLoadChange,
  onSelectDate,
  isLoading,
  loads,
  planSource,
  onApplyPreset,
  onChangeStart,
  onAutoPick,
  onShare,
  isSharing,
}: SmartLoadAdvisorProps) {
  const moodText = mood === 'optimal'
    ? t.advisorMoodOptimal
    : mood === 'balanced'
      ? t.advisorMoodBalanced
      : t.advisorMoodWeak;
  const summary = summarizePlan(loads);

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

      <div className="preset-row">
        <span className="preset-label">{t.loadPresetLabel}</span>
        <div className="preset-chips" role="group" aria-label={t.loadPresetLabel}>
          {LOAD_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`preset-chip ${planSource === preset ? 'selected' : ''}`}
              onClick={() => onApplyPreset(preset)}
              title={t.loadPresets[preset].desc}
            >
              {t.loadPresets[preset].label}
            </button>
          ))}
          {planSource === 'custom' && <span className="preset-chip selected custom">{t.loadCustomPreset}</span>}
        </div>
      </div>

      {planSource !== 'custom' && (
        <p className="preset-hint">
          <Info size={13} />
          {t.loadPresets[planSource].desc}
        </p>
      )}

      {isLoading ? (
        <div className="chart-loading">{t.calculating}</div>
      ) : (
        <>
          {selectedDay && loads.length > 0 && (
            <div className="plan-timeline" aria-label={t.loadInfoTimeline}>
              {loads.map((load) => {
                const startHour = selectedDay.hours[load.startHourIndex]?.hourOfDay ?? 0;
                const left = (startHour / 24) * 100;
                const width = (load.durationHours / 24) * 100;
                return (
                  <div className="plan-timeline-row" key={load.id}>
                    <span className="plan-timeline-name">{t.appliances[load.id].name}</span>
                    <div className="plan-timeline-track">
                      <i
                        className={`plan-block status-${load.status}`}
                        style={{ insetInlineStart: `${left}%`, width: `${width}%` }}
                      >
                        {load.durationHours}h
                      </i>
                    </div>
                  </div>
                );
              })}
              <div className="plan-timeline-axis">
                {[0, 6, 12, 18, 24].map((hour) => (
                  <span key={hour} style={{ insetInlineStart: `${(hour / 24) * 100}%` }}>{hour}</span>
                ))}
              </div>
            </div>
          )}

          <div className="appliances-grid">
            {loads.map((load) => {
              const Icon = getApplianceIcon(load.id);
              const info = t.appliances[load.id];
              const statusLabel = load.status === 'optimal'
                ? t.statusOptimal
                : load.status === 'partial'
                  ? t.statusPartial
                  : t.statusDefer;

              return (
                <article className={`appliance-card status-${load.status}`} key={load.id}>
                  <div className="appliance-top">
                    <div className="appliance-icon-wrap">
                      <Icon size={19} />
                    </div>
                    <div className="appliance-title">
                      <strong>{info.name}</strong>
                      <small>{info.desc} • {load.powerKw} kW</small>
                    </div>
                    <span className={`status-badge badge-${load.status}`}>{statusLabel}</span>
                  </div>

                  <div className="appliance-window">
                    <Clock size={14} />
                    <label htmlFor={`load-start-${load.id}`}>{t.loadEditTimeLabel}</label>
                    <select
                      id={`load-start-${load.id}`}
                      value={load.startHourIndex}
                      onChange={(event) => onChangeStart(load.id, Number(event.target.value))}
                      disabled={!selectedDay}
                    >
                      {(selectedDay ? hourOptionsFor(selectedDay, load.id) : []).map((option) => (
                        <option key={option.index} value={option.index}>{option.label}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="auto-pick-btn"
                      onClick={() => onAutoPick(load.id)}
                      title={t.loadAutoPick}
                      aria-label={t.loadAutoPick}
                    >
                      <Wand2 size={13} />
                    </button>
                  </div>
                  <p className="appliance-range">{load.startLabel} – {load.endLabel}</p>

                  <div className="coverage-row">
                    <span>{t.solarCoverage}</span>
                    <b>{load.solarCoveragePct}%</b>
                  </div>
                  <div className="coverage-track">
                    <i style={{ width: `${load.solarCoveragePct}%` }} />
                  </div>

                  <div className="load-reasons">
                    <span className="load-reasons-title">{t.loadWhyTitle}</span>
                    <ul>
                      {load.reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="plan-footer">
            <div className="plan-summary">
              <strong>{t.loadPlanSummary(summary.coveredKwh.toFixed(1), summary.totalKwh.toFixed(1), summary.coveragePct)}</strong>
              <small>{summary.gridKwh > 0 ? t.loadPlanGridNote(summary.gridKwh.toFixed(1)) : t.loadInfoZeroGrid}</small>
            </div>
            <button
              type="button"
              className="plan-share-btn"
              onClick={onShare}
              disabled={isSharing || loads.length === 0}
            >
              <Share2 size={15} />
              <span>{isSharing ? t.preparing : t.loadShareBtn}</span>
            </button>
          </div>
        </>
      )}
    </section>
  );
}

export default SmartLoadAdvisor;
