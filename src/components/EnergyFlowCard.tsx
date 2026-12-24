import { ArrowDownUp, BatteryCharging, Home, PlugZap, Sun, TriangleAlert, Zap } from 'lucide-react';
import type { Translation } from '@/i18n';
import type { SystemType } from '@/types';
import type { EnergyFlow } from '@/utils/energyFlow';

type EnergyFlowCardProps = {
  t: Translation;
  flow: EnergyFlow | null;
  systemType: SystemType;
  isLoading: boolean;
};

const pct = (value: number, total: number): number => (total > 0 ? (value / total) * 100 : 0);

function EnergyFlowCard({ t, flow, systemType, isLoading }: EnergyFlowCardProps) {
  const note = systemType === 'offgrid'
    ? t.flowNoteOffgrid
    : systemType === 'gridtied'
      ? t.flowNoteGridtied
      : t.flowNoteHybrid;

  return (
    <section className="card flow-card">
      <div className="section-header">
        <div>
          <div className="card-heading">
            <span>{t.flowTitle}</span>
            <ArrowDownUp size={19} />
          </div>
          <p>{t.flowSubtitle}</p>
        </div>
        <span className={`system-type-badge type-${systemType}`}>{t.systemTypes[systemType].short}</span>
      </div>

      {isLoading ? (
        <div className="chart-loading">{t.calculating}</div>
      ) : !flow ? (
        <div className="chart-loading">{t.flowEmpty}</div>
      ) : (
        <>
          <div className="flow-bars">
            <div className="flow-bar-block">
              <div className="flow-bar-head">
                <Home size={15} />
                <span>{t.flowConsumptionTitle}</span>
                <strong>{flow.loadTotal.toFixed(1)} kWh</strong>
              </div>
              <div className="flow-bar" role="img" aria-label={t.flowConsumptionTitle}>
                {[
                  { key: 'solar', value: flow.coverage.solar, label: t.flowSolarDirect, cls: 'seg-solar' },
                  { key: 'battery', value: flow.coverage.battery, label: t.flowBattery, cls: 'seg-battery' },
                  { key: 'grid', value: flow.coverage.grid, label: t.flowGrid, cls: 'seg-grid' },
                  { key: 'unmet', value: flow.coverage.unmet, label: t.flowUnmet, cls: 'seg-unmet' },
                ].filter((segment) => segment.value > 0.01).map((segment) => (
                  <i
                    key={segment.key}
                    className={`flow-segment ${segment.cls}`}
                    style={{ width: `${pct(segment.value, flow.loadTotal)}%` }}
                    title={`${segment.label} • ${segment.value.toFixed(1)} kWh`}
                  />
                ))}
              </div>
              <div className="flow-legend">
                <span><i className="dot seg-solar" />{t.flowSolarDirect} <b>{flow.coverage.solar.toFixed(1)}</b></span>
                {systemType !== 'gridtied' && (
                  <span><i className="dot seg-battery" />{t.flowBattery} <b>{flow.coverage.battery.toFixed(1)}</b></span>
                )}
                <span><i className="dot seg-grid" />{t.flowGrid} <b>{flow.coverage.grid.toFixed(1)}</b></span>
                <span><i className="dot seg-unmet" />{t.flowUnmet} <b>{flow.coverage.unmet.toFixed(1)}</b></span>
              </div>
            </div>

            <div className="flow-bar-block">
              <div className="flow-bar-head">
                <Sun size={15} />
                <span>{t.flowProductionTitle}</span>
                <strong>{flow.solarTotal.toFixed(1)} kWh</strong>
              </div>
              <div className="flow-bar" role="img" aria-label={t.flowProductionTitle}>
                {[
                  { key: 'self', value: flow.destination.self, label: t.flowSolarDirect, cls: 'seg-solar' },
                  { key: 'battery', value: flow.destination.battery, label: t.flowBattery, cls: 'seg-battery' },
                  { key: 'grid', value: flow.destination.grid, label: t.flowExport, cls: 'seg-export' },
                  { key: 'curtail', value: flow.destination.curtailed, label: t.flowCurtailed, cls: 'seg-curtail' },
                ].filter((segment) => segment.value > 0.01).map((segment) => (
                  <i
                    key={segment.key}
                    className={`flow-segment ${segment.cls}`}
                    style={{ width: `${pct(segment.value, flow.solarTotal)}%` }}
                    title={`${segment.label} • ${segment.value.toFixed(1)} kWh`}
                  />
                ))}
              </div>
              <div className="flow-legend">
                <span><i className="dot seg-solar" />{t.flowSolarDirect} <b>{flow.destination.self.toFixed(1)}</b></span>
                {systemType !== 'gridtied' && (
                  <span><i className="dot seg-battery" />{t.flowBattery} <b>{flow.destination.battery.toFixed(1)}</b></span>
                )}
                <span><i className="dot seg-export" />{t.flowExport} <b>{flow.destination.grid.toFixed(1)}</b></span>
                <span><i className="dot seg-curtail" />{t.flowCurtailed} <b>{flow.destination.curtailed.toFixed(1)}</b></span>
              </div>
            </div>
          </div>

          <div className="flow-kpis">
            <div className="flow-kpi">
              <span>{t.flowSelfConsumption}</span>
              <strong>{flow.selfConsumptionPct}%</strong>
            </div>
            <div className="flow-kpi">
              <span>{t.flowSelfSufficiency}</span>
              <strong>{flow.selfSufficiencyPct}%</strong>
            </div>
            <div className="flow-kpi">
              <span>{t.flowLoadTotal}</span>
              <strong>{flow.loadTotal.toFixed(1)} kWh</strong>
            </div>
            <div className="flow-kpi">
              <span>{t.flowSolarTotal}</span>
              <strong>{flow.solarTotal.toFixed(1)} kWh</strong>
            </div>
            <div className="flow-kpi">
              <PlugZap size={15} />
              <span>{t.flowExport}</span>
              <strong>{flow.exportTotal.toFixed(1)} kWh</strong>
            </div>
            <div className="flow-kpi">
              <Zap size={15} />
              <span>{t.flowGrid}</span>
              <strong>{flow.importTotal.toFixed(1)} kWh</strong>
            </div>
          </div>

          {systemType !== 'gridtied' && flow.batteryUsableKwh > 0 && (
            <p className="flow-battery-note">
              <BatteryCharging size={14} />
              {t.flowBatteryCycle(flow.socStartPct, flow.socEndPct)}
              <span className="flow-battery-cap">• {flow.batteryUsableKwh.toFixed(1)} kWh {t.flowBattery}</span>
            </p>
          )}

          {systemType === 'offgrid' && flow.unmetTotal > 0.01 && (
            <p className="flow-warning">
              <TriangleAlert size={14} />
              {t.flowSummary((flow.loadTotal - flow.unmetTotal).toFixed(1), flow.loadTotal.toFixed(1), flow.selfSufficiencyPct)}
            </p>
          )}

          <p className="flow-note">{note}</p>
        </>
      )}
    </section>
  );
}

export default EnergyFlowCard;
