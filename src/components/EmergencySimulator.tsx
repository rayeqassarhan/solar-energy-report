import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryLow,
  BatteryCharging,
  Power,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Zap,
  ZapOff,
} from 'lucide-react';
import type { EmergencyDevice, EmergencyScenario } from '@/types';
import type { Translation } from '@/i18n';

type EmergencySimulatorProps = {
  t: Translation;
  batteryCapacity: number;
};

type LogEntry = {
  id: string;
  time: string;
  message: string;
  tone: 'alert' | 'shed' | 'ok' | 'info';
};

const DEVICES: EmergencyDevice[] = [
  { id: 'ev_charger', powerKw: 3.5, essential: false, priority: 5 },
  { id: 'water_heater', powerKw: 2.0, essential: false, priority: 4 },
  { id: 'dishwasher', powerKw: 1.8, essential: false, priority: 3 },
  { id: 'washer', powerKw: 1.5, essential: false, priority: 2 },
  { id: 'secondary_ac', powerKw: 1.2, essential: false, priority: 1 },
  { id: 'fridge', powerKw: 0.25, essential: true, priority: 0 },
  { id: 'security', powerKw: 0.15, essential: true, priority: 0 },
  { id: 'lighting', powerKw: 0.12, essential: true, priority: 0 },
  { id: 'router', powerKw: 0.05, essential: true, priority: 0 },
];

const NON_ESSENTIAL_SHED_ORDER = [...DEVICES]
  .filter((device) => !device.essential)
  .sort((a, b) => b.priority - a.priority);

const formatLogTime = (): string => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
};

function EmergencySimulator({ t, batteryCapacity }: EmergencySimulatorProps) {
  const [scenario, setScenario] = useState<EmergencyScenario>('low_battery');
  const [isActive, setIsActive] = useState<boolean>(false);
  const [shedIds, setShedIds] = useState<Set<string>>(() => new Set());
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const timersRef = useRef<number[]>([]);

  const clearTimers = (): void => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const effectiveBatteryKwh = Math.max(batteryCapacity, 5);
  const scenarioInfo = t.emergencyScenarios[scenario];
  const soc = isActive ? scenarioInfo.startSoc : 82;
  const usableEnergyKwh = (effectiveBatteryKwh * Math.max(soc - 8, 2)) / 100;

  const { activeLoadKw, savedKw, runtimeHours } = useMemo(() => {
    let active = 0;
    let saved = 0;
    DEVICES.forEach((device) => {
      if (shedIds.has(device.id)) {
        saved += device.powerKw;
      } else {
        active += device.powerKw;
      }
    });
    const hours = usableEnergyKwh / Math.max(active, 0.15);
    return {
      activeLoadKw: Number(active.toFixed(2)),
      savedKw: Number(saved.toFixed(2)),
      runtimeHours: Math.min(99, Number(hours.toFixed(1))),
    };
  }, [shedIds, usableEnergyKwh]);

  const appendLog = (message: string, tone: LogEntry['tone']): void => {
    setLogs((current) => [
      { id: `${Date.now()}-${Math.random()}`, time: formatLogTime(), message, tone },
      ...current.slice(0, 8),
    ]);
  };

  const triggerEmergency = (nextScenario: EmergencyScenario = scenario): void => {
    clearTimers();
    setScenario(nextScenario);
    setIsActive(true);
    setShedIds(new Set());
    setLogs([]);

    const meta = t.emergencyScenarios[nextScenario];
    appendLog(t.emergencyLogEvents.triggered(meta.label, meta.startSoc), 'alert');

    // Stagger automated load shedding so user can watch the protection sequence live.
    NON_ESSENTIAL_SHED_ORDER.forEach((device, index) => {
      const timerId = window.setTimeout(() => {
        setShedIds((prev) => {
          const updated = new Set(prev);
          updated.add(device.id);
          return updated;
        });
        appendLog(
          t.emergencyLogEvents.shedding(t.emergencyDevices[device.id], device.powerKw.toFixed(1)),
          'shed',
        );
      }, 320 + index * 340);
      timersRef.current.push(timerId);
    });

    const finalizeTimer = window.setTimeout(() => {
      const essentialDraw = DEVICES.filter((d) => d.essential).reduce((sum, d) => sum + d.powerKw, 0);
      const totalSaved = NON_ESSENTIAL_SHED_ORDER.reduce((sum, d) => sum + d.powerKw, 0);
      const energyLeft = (effectiveBatteryKwh * Math.max(meta.startSoc - 8, 2)) / 100;
      const newRuntime = Math.min(99, energyLeft / Math.max(essentialDraw, 0.15));
      appendLog(
        t.emergencyLogEvents.stabilized(totalSaved.toFixed(1), newRuntime.toFixed(1)),
        'ok',
      );
    }, 320 + NON_ESSENTIAL_SHED_ORDER.length * 340 + 250);
    timersRef.current.push(finalizeTimer);
  };

  const resetSimulation = (): void => {
    clearTimers();
    setIsActive(false);
    setShedIds(new Set());
    setLogs([{ id: `${Date.now()}`, time: formatLogTime(), message: t.emergencyLogEvents.reset, tone: 'info' }]);
  };

  const toggleDevice = (device: EmergencyDevice): void => {
    if (!isActive || device.essential) {
      return;
    }
    setShedIds((prev) => {
      const updated = new Set(prev);
      const wasShed = updated.has(device.id);
      if (wasShed) {
        updated.delete(device.id);
        appendLog(t.emergencyLogEvents.manualToggleOn(t.emergencyDevices[device.id]), 'info');
      } else {
        updated.add(device.id);
        appendLog(t.emergencyLogEvents.manualToggleOff(t.emergencyDevices[device.id]), 'shed');
      }
      return updated;
    });
  };

  const nonEssential = DEVICES.filter((d) => !d.essential);
  const essential = DEVICES.filter((d) => d.essential);

  return (
    <section className={`card emergency-card ${isActive ? 'is-emergency' : ''}`} id="emergency-simulator">
      <div className="section-header">
        <div>
          <div className="card-heading">
            <span>{t.emergencyTitle}</span>
            {isActive ? <ShieldAlert size={20} className="pulse-icon" /> : <ShieldCheck size={20} />}
          </div>
          <p>{t.emergencySubtitle}</p>
        </div>
        <div className="emergency-header-actions">
          <span className={`sim-state-badge ${isActive ? 'active' : 'standby'}`}>
            {isActive ? t.emergencyActiveBadge : t.emergencyStandbyBadge}
          </span>
          {!isActive ? (
            <button
              type="button"
              id="btn-trigger-emergency"
              className="emergency-trigger-btn"
              onClick={() => triggerEmergency(scenario)}
            >
              <BatteryLow size={16} />
              <span>{t.emergencyStartBtn}</span>
            </button>
          ) : (
            <button
              type="button"
              id="btn-reset-emergency"
              className="emergency-reset-btn"
              onClick={resetSimulation}
            >
              <RotateCcw size={15} />
              <span>{t.emergencyResetBtn}</span>
            </button>
          )}
        </div>
      </div>

      <div className="scenario-row">
        <span className="scenario-label">{t.emergencyScenarioLabel}</span>
        <div className="scenario-pills">
          {(['low_battery', 'cloud_drop', 'grid_outage'] as EmergencyScenario[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`scenario-pill ${scenario === key ? 'selected' : ''}`}
              onClick={() => {
                setScenario(key);
                if (isActive) {
                  triggerEmergency(key);
                }
              }}
            >
              {t.emergencyScenarios[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="emergency-kpis">
        <div className={`em-kpi ${isActive ? 'danger' : 'safe'}`}>
          <span className="em-kpi-label">{t.emergencyBatterySoc}</span>
          <strong>{soc}%</strong>
          <div className="em-soc-bar">
            <i style={{ width: `${soc}%` }} />
          </div>
        </div>
        <div className="em-kpi">
          <span className="em-kpi-label">{t.emergencyPowerSaved}</span>
          <strong className="saved-val">{savedKw.toFixed(1)} kW</strong>
          <small>{isActive ? <ZapOff size={13} /> : <BatteryCharging size={13} />} {scenarioInfo.desc}</small>
        </div>
        <div className="em-kpi">
          <span className="em-kpi-label">{t.emergencyActiveLoad}</span>
          <strong>{activeLoadKw.toFixed(2)} kW</strong>
          <small><Zap size={13} /> {essential.length} / {DEVICES.length}</small>
        </div>
        <div className="em-kpi highlight">
          <span className="em-kpi-label">{t.emergencyEstRuntime}</span>
          <strong>{runtimeHours} <small>{t.emergencyHoursUnit}</small></strong>
          <small>{batteryCapacity > 0 ? `${batteryCapacity} kWh` : '5 kWh ref'}</small>
        </div>
      </div>

      <div className="emergency-grid">
        <div className="device-group">
          <h4><ZapOff size={15} /> {t.emergencyNonEssentialGroup}</h4>
          <div className="device-list">
            {nonEssential.map((device) => {
              const isShed = shedIds.has(device.id);
              return (
                <button
                  type="button"
                  key={device.id}
                  className={`device-item ${isShed ? 'shed' : 'on'} ${isActive ? 'clickable' : ''}`}
                  onClick={() => toggleDevice(device)}
                  disabled={!isActive}
                >
                  <div className="device-item-info">
                    <Power size={14} />
                    <span>{t.emergencyDevices[device.id]}</span>
                  </div>
                  <div className="device-item-meta">
                    <small>{device.powerKw} kW</small>
                    <em className={isShed ? 'pill-shed' : 'pill-on'}>
                      {isShed ? t.emergencyShedBadge : t.emergencyManualOn}
                    </em>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="device-group">
          <h4><ShieldCheck size={15} /> {t.emergencyEssentialGroup}</h4>
          <div className="device-list">
            {essential.map((device) => (
              <div className="device-item protected" key={device.id}>
                <div className="device-item-info">
                  <ShieldCheck size={14} />
                  <span>{t.emergencyDevices[device.id]}</span>
                </div>
                <div className="device-item-meta">
                  <small>{device.powerKw} kW</small>
                  <em className="pill-protected">{t.emergencyProtectedBadge}</em>
                </div>
              </div>
            ))}
          </div>

          <div className="automation-log">
            <h5>{t.emergencyLogTitle}</h5>
            {logs.length === 0 ? (
              <p className="log-empty">{t.emergencyIdleHint}</p>
            ) : (
              <ul>
                {logs.map((entry) => (
                  <li key={entry.id} className={`log-${entry.tone}`}>
                    <time>{entry.time}</time>
                    <span>{entry.message}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default EmergencySimulator;
