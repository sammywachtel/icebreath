import React from 'react';
import {
  Flame,
  Minus,
  Plus,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Sun,
  Bell,
  Play,
  ShieldAlert,
  Sparkles,
  Check,
} from 'lucide-react';
import { PACE_CONFIG, PaceKey, SessionConfig } from '../types';

interface SetupViewProps {
  config: SessionConfig;
  onChangeConfig: (next: SessionConfig) => void;
  onStartSession: () => void;
  streak: number;
  safetyAcked: boolean;
  onAckSafety: () => void;
}

const PRESETS: {
  id: string;
  name: string;
  subtitle: string;
  breaths: number;
  pace: PaceKey;
}[] = [
  {
    id: 'standard',
    name: 'Standard',
    subtitle: '30 · Medium',
    breaths: 30,
    pace: 'medium',
  },
  {
    id: 'deep',
    name: 'Deep',
    subtitle: '40 · Medium',
    breaths: 40,
    pace: 'medium',
  },
  {
    id: 'gentle',
    name: 'Gentle',
    subtitle: '25 · Slow',
    breaths: 25,
    pace: 'slow',
  },
];

export const SetupView: React.FC<SetupViewProps> = ({
  config,
  onChangeConfig,
  onStartSession,
  streak,
  safetyAcked,
  onAckSafety,
}) => {
  const update = <K extends keyof SessionConfig>(
    key: K,
    value: SessionConfig[K]
  ) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const cycleMilestone = () => {
    const next: 0 | 30 | 60 =
      config.milestoneSeconds === 0
        ? 30
        : config.milestoneSeconds === 30
        ? 60
        : 0;
    update('milestoneSeconds', next);
  };

  return (
    <div className="setup-view">
      <header className="app-header">
        <div>
          <div className="brand-row">
            <span className="brand-dot" />
            <h1 className="app-title">IceBreath</h1>
          </div>
          <p className="app-subtitle">Wim Hof Breathing &amp; Retention Tracker</p>
        </div>
        {streak > 0 && (
          <div className="streak-pill" title="Current daily streak">
            <Flame size={16} />
            <span>{streak}d</span>
          </div>
        )}
      </header>

      {!safetyAcked && (
        <div className="safety-banner" role="alert">
          <div className="safety-banner-top">
            <ShieldAlert size={20} className="safety-icon" />
            <div className="safety-text">
              <strong>Safety first:</strong> Always practice seated or lying
              down. Never practice in water, standing, or while driving.
            </div>
          </div>
          <button
            type="button"
            className="safety-ack-btn"
            onClick={onAckSafety}
          >
            <Check size={15} />
            Got it
          </button>
        </div>
      )}

      {/* Giant Primary Start Breathing CTA at the top for 1-tap start */}
      <div className="setup-cta-wrap setup-cta-top">
        <button
          type="button"
          className="mega-btn mega-cyan"
          onClick={onStartSession}
        >
          <Play size={28} fill="currentColor" />
          <div className="mega-btn-text">
            <span className="mega-btn-title">START BREATHING</span>
            <span className="mega-btn-sub">
              {config.breathsPerRound} breaths · {PACE_CONFIG[config.pace].label}{' '}
              · {config.recoverySeconds}s deep hold ·{' '}
              {config.soundEnabled || config.voiceEnabled
                ? 'Audio ON'
                : 'Muted'}
            </span>
          </div>
        </button>
      </div>

      {/* Color-coded phase legend so users know the exact flow at a glance */}
      <div className="color-legend" aria-label="Session button colors">
        <span className="legend-chip legend-cyan">1. Breathe</span>
        <span className="legend-arrow">→</span>
        <span className="legend-chip legend-amber">2. Hold</span>
        <span className="legend-arrow">→</span>
        <span className="legend-chip legend-emerald">3. Deep Hold</span>
        <span className="legend-arrow">→</span>
        <span className="legend-chip legend-violet">4. End</span>
      </div>

      {/* Quick Presets */}
      <section className="card">
        <div className="section-label">
          <Sparkles size={14} />
          <span>Quick Presets</span>
        </div>
        <div className="preset-grid">
          {PRESETS.map((preset) => {
            const active =
              config.breathsPerRound === preset.breaths &&
              config.pace === preset.pace;
            return (
              <button
                key={preset.id}
                type="button"
                className={`preset-btn ${active ? 'active' : ''}`}
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    breathsPerRound: preset.breaths,
                    pace: preset.pace,
                  })
                }
              >
                <span className="preset-name">{preset.name}</span>
                <span className="preset-sub">{preset.subtitle}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Core Parameters */}
      <section className="card">
        <div className="stepper-list">
          <div className="stepper-row">
            <div>
              <div className="stepper-title">Power Breaths</div>
              <div className="stepper-sub">30–40 deep breaths per round</div>
            </div>
            <div className="stepper-controls">
              <button
                type="button"
                className="stepper-btn"
                aria-label="Decrease breaths"
                onClick={() =>
                  update(
                    'breathsPerRound',
                    Math.max(10, config.breathsPerRound - 5)
                  )
                }
              >
                <Minus size={20} />
              </button>
              <span className="stepper-value">{config.breathsPerRound}</span>
              <button
                type="button"
                className="stepper-btn"
                aria-label="Increase breaths"
                onClick={() =>
                  update(
                    'breathsPerRound',
                    Math.min(60, config.breathsPerRound + 5)
                  )
                }
              >
                <Plus size={20} />
              </button>
            </div>
          </div>

          <div className="stepper-row">
            <div>
              <div className="stepper-title">Deep Breath Hold</div>
              <div className="stepper-sub">Recovery inhale hold (15s std)</div>
            </div>
            <div className="stepper-controls">
              <button
                type="button"
                className="stepper-btn"
                aria-label="Decrease recovery hold seconds"
                onClick={() =>
                  update(
                    'recoverySeconds',
                    Math.max(10, config.recoverySeconds - 1)
                  )
                }
              >
                <Minus size={20} />
              </button>
              <span className="stepper-value">{config.recoverySeconds}s</span>
              <button
                type="button"
                className="stepper-btn"
                aria-label="Increase recovery hold seconds"
                onClick={() =>
                  update(
                    'recoverySeconds',
                    Math.min(30, config.recoverySeconds + 1)
                  )
                }
              >
                <Plus size={20} />
              </button>
            </div>
          </div>
        </div>

        <div className="pace-section">
          <div className="stepper-title">Breathing Pace</div>
          <div className="pace-grid">
            {(['slow', 'medium', 'fast'] as PaceKey[]).map((key) => {
              const spec = PACE_CONFIG[key];
              const active = config.pace === key;
              return (
                <button
                  key={key}
                  type="button"
                  className={`pace-btn ${active ? 'active' : ''}`}
                  onClick={() => update('pace', key)}
                >
                  <span className="pace-name">{spec.label}</span>
                  <span className="pace-desc">{spec.description}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Audio, Eyes-Closed & Automation Options */}
      <section className="card">
        <div className="section-label">
          <span>Audio &amp; Flow Options</span>
        </div>
        <div className="toggle-grid">
          <button
            type="button"
            className={`toggle-pill ${config.soundEnabled ? 'on' : 'off'}`}
            onClick={() => update('soundEnabled', !config.soundEnabled)}
            aria-pressed={config.soundEnabled}
          >
            {config.soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            <span>Audio Cues: {config.soundEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            className={`toggle-pill ${config.voiceEnabled ? 'on' : 'off'}`}
            onClick={() => update('voiceEnabled', !config.voiceEnabled)}
            aria-pressed={config.voiceEnabled}
          >
            {config.voiceEnabled ? <Mic size={18} /> : <MicOff size={18} />}
            <span>Voice: {config.voiceEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            className={`toggle-pill ${config.milestoneSeconds > 0 ? 'on' : ''}`}
            onClick={cycleMilestone}
          >
            <Bell size={18} />
            <span>
              Chime:{' '}
              {config.milestoneSeconds === 0
                ? 'Off'
                : `${config.milestoneSeconds}s`}
            </span>
          </button>

          <button
            type="button"
            className={`toggle-pill ${config.keepAwake ? 'on' : ''}`}
            onClick={() => update('keepAwake', !config.keepAwake)}
          >
            <Sun size={18} />
            <span>Keep Awake</span>
          </button>
        </div>

        <div className="flow-switches">
          <button
            type="button"
            className={`flow-switch-row ${config.autoSwitchToHold ? 'on' : ''}`}
            onClick={() => update('autoSwitchToHold', !config.autoSwitchToHold)}
            aria-pressed={config.autoSwitchToHold}
          >
            <div className="flow-switch-copy">
              <div className="flow-switch-title">
                <span className="dot-indicator amber" />
                <span>Auto-Switch to Breath Hold</span>
              </div>
              <div className="flow-switch-desc">
                {config.autoSwitchToHold
                  ? `Automatically starts Breath Hold after breath ${config.breathsPerRound}`
                  : `Keeps breathing past ${config.breathsPerRound} until you tap Breath Hold`}
              </div>
            </div>
            <span
              className={`switch-badge ${config.autoSwitchToHold ? 'on' : 'off'}`}
            >
              {config.autoSwitchToHold ? 'ON' : 'OFF'}
            </span>
          </button>

          <button
            type="button"
            className={`flow-switch-row ${config.autoEndRecovery ? 'on' : ''}`}
            onClick={() => update('autoEndRecovery', !config.autoEndRecovery)}
            aria-pressed={config.autoEndRecovery}
          >
            <div className="flow-switch-copy">
              <div className="flow-switch-title">
                <span className="dot-indicator violet" />
                <span>Auto-End Deep Breath Hold</span>
              </div>
              <div className="flow-switch-desc">
                {config.autoEndRecovery
                  ? `Automatically ends round after ${config.recoverySeconds}s deep hold`
                  : `Waits for you to tap End Round after ${config.recoverySeconds}s`}
              </div>
            </div>
            <span
              className={`switch-badge ${config.autoEndRecovery ? 'on' : 'off'}`}
            >
              {config.autoEndRecovery ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>
      </section>

      <p className="autosave-hint">
        Your settings are saved automatically for next time.
      </p>
    </div>
  );
};
