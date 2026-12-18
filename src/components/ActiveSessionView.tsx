import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  Volume2,
  VolumeX,
  Sun,
  X,
  Wind,
  Timer,
  ArrowUpCircle,
  CheckCircle2,
  Award,
  BarChart3,
  RotateCcw,
} from 'lucide-react';
import {
  BreathStep,
  PACE_CONFIG,
  RoundRecord,
  SessionConfig,
  SessionPhase,
  SessionRecord,
} from '../types';
import { audioEngine } from '../utils/audio';
import {
  formatDeltaSeconds,
  formatDurationMs,
  formatDurationShort,
} from '../utils/format';

interface ActiveSessionViewProps {
  config: SessionConfig;
  phase: Exclude<SessionPhase, 'setup'>;
  onPhaseChange: (next: SessionPhase) => void;
  onToggleSound: () => void;
  onCompleteSession: (record: SessionRecord) => void;
  onUpdateSessionNote: (sessionId: string, note: string) => void;
  onViewHistory: () => void;
  wakeLocked: boolean;
  previousBestMs: number;
}

const QUICK_TAGS = ['Calm', 'Tingling', 'Energized', 'Empty stomach', 'Morning'];

export const ActiveSessionView: React.FC<ActiveSessionViewProps> = ({
  config,
  phase,
  onPhaseChange,
  onToggleSound,
  onCompleteSession,
  onUpdateSessionNote,
  onViewHistory,
  wakeLocked,
  previousBestMs,
}) => {
  const paceSpec = PACE_CONFIG[config.pace];

  const [sessionStartIso] = useState(() => new Date().toISOString());
  const sessionStartPerf = useRef<number>(performance.now());

  const [roundNumber, setRoundNumber] = useState(1);
  const [completedRounds, setCompletedRounds] = useState<RoundRecord[]>([]);
  const [savedSession, setSavedSession] = useState<SessionRecord | null>(null);
  const [note, setNote] = useState('');

  // Breathing phase state
  const [breathCount, setBreathCount] = useState(1);
  const [breathStep, setBreathStep] = useState<BreathStep>('inhale');
  const breathCountRef = useRef(1);
  const breathingStartRef = useRef<number>(performance.now());
  const breathingAccumRef = useRef<number>(0);

  // Retention stopwatch state (high-accuracy timestamp math)
  const retentionStartRef = useRef<number>(0);
  const retentionAccumRef = useRef<number>(0);
  const [retentionMs, setRetentionMs] = useState(0);
  const lastMilestoneRef = useRef<number>(0);

  // Recovery countdown state
  const recoveryStartRef = useRef<number>(0);
  const recoveryAccumRef = useRef<number>(0);
  const [recoveryElapsedMs, setRecoveryElapsedMs] = useState(0);
  const recoveryDoneCuePlayedRef = useRef<boolean>(false);
  const lastCountdownTickRef = useRef<number>(-1);

  // Pause & confirm exit state
  const [paused, setPaused] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  // Latest config refs for clean timer callbacks
  const configRef = useRef(config);
  configRef.current = config;

  const playCue = useCallback(
    (fn: () => void) => {
      if (configRef.current.soundEnabled) {
        fn();
      }
    },
    []
  );

  const speakCue = useCallback((text: string) => {
    if (configRef.current.voiceEnabled) {
      audioEngine.speak(text);
    }
  }, []);

  // Transition to Breath Hold (Retention)
  const enterRetention = useCallback(() => {
    // Freeze Stage 1 (Power Breathing) duration
    const finalBreathing = paused
      ? breathingAccumRef.current
      : breathingAccumRef.current +
        (performance.now() - breathingStartRef.current);
    breathingAccumRef.current = finalBreathing;

    retentionAccumRef.current = 0;
    retentionStartRef.current = performance.now();
    lastMilestoneRef.current = 0;
    setRetentionMs(0);
    setPaused(false);
    setConfirmExit(false);
    playCue(() => audioEngine.playRetentionGong());
    speakCue('Let the air out, and hold.');
    audioEngine.vibrate([60, 40, 60]);
    onPhaseChange('retention');
  }, [onPhaseChange, paused, playCue, speakCue]);

  // Transition to Deep Breath Hold (Recovery 15s)
  const enterRecovery = useCallback(() => {
    // Freeze final retention duration
    const finalRetention = paused
      ? retentionAccumRef.current
      : retentionAccumRef.current +
        (performance.now() - retentionStartRef.current);
    retentionAccumRef.current = finalRetention;
    setRetentionMs(finalRetention);

    recoveryAccumRef.current = 0;
    recoveryStartRef.current = performance.now();
    recoveryDoneCuePlayedRef.current = false;
    lastCountdownTickRef.current = -1;
    setRecoveryElapsedMs(0);
    setPaused(false);
    setConfirmExit(false);
    playCue(() => audioEngine.playRecoveryStart());
    speakCue(`Take a deep breath in and hold for ${configRef.current.recoverySeconds} seconds.`);
    audioEngine.vibrate(80);
    onPhaseChange('recovery');
  }, [onPhaseChange, paused, playCue, speakCue]);

  // End current round -> Between Rounds screen
  const finishRound = useCallback(() => {
    const finalRecovery = paused
      ? recoveryAccumRef.current
      : recoveryAccumRef.current +
        (performance.now() - recoveryStartRef.current);

    const record: RoundRecord = {
      roundNumber,
      breathsCompleted: breathCountRef.current,
      breathingMs: Math.max(0, Math.round(breathingAccumRef.current)),
      retentionMs: Math.max(0, Math.round(retentionAccumRef.current)),
      recoveryMs: Math.max(0, Math.round(finalRecovery)),
    };

    setCompletedRounds((prev) => [...prev, record]);
    setPaused(false);
    setConfirmExit(false);
    playCue(() => audioEngine.playRoundComplete());
    speakCue(`Round ${roundNumber} complete.`);
    audioEngine.vibrate([40, 40, 100]);
    onPhaseChange('between_rounds');
  }, [onPhaseChange, paused, playCue, roundNumber, speakCue]);

  // Start next round (or restart round 1)
  const startNextRound = useCallback(() => {
    audioEngine.unlock();
    const nextRoundNum = completedRounds.length + 1;
    setRoundNumber(nextRoundNum);
    breathCountRef.current = 1;
    breathingAccumRef.current = 0;
    breathingStartRef.current = performance.now();
    setBreathCount(1);
    setBreathStep('inhale');
    setRetentionMs(0);
    setRecoveryElapsedMs(0);
    setPaused(false);
    setConfirmExit(false);
    speakCue(`Round ${nextRoundNum}. Breathe in deeply.`);
    audioEngine.vibrate(50);
    onPhaseChange('breathing');
  }, [completedRounds.length, onPhaseChange, speakCue]);

  // Save entire session and show Summary
  const finishAndSaveSession = useCallback(() => {
    if (completedRounds.length === 0) {
      onPhaseChange('setup');
      return;
    }
    const retentions = completedRounds.map((r) => r.retentionMs);
    const bestRetentionMs = Math.max(...retentions);
    const avgRetentionMs = Math.round(
      retentions.reduce((a, b) => a + b, 0) / retentions.length
    );
    const record: SessionRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      startedAt: sessionStartIso,
      completedAt: new Date().toISOString(),
      pace: config.pace,
      targetBreaths: config.breathsPerRound,
      rounds: completedRounds,
      bestRetentionMs,
      avgRetentionMs,
      totalDurationMs: Math.round(performance.now() - sessionStartPerf.current),
    };
    setSavedSession(record);
    onCompleteSession(record);
    onPhaseChange('summary');
  }, [
    completedRounds,
    config.breathsPerRound,
    config.pace,
    onCompleteSession,
    onPhaseChange,
    sessionStartIso,
  ]);

  // Toggle Pause/Resume safely preserving timers
  const togglePause = () => {
    if (!paused) {
      if (phase === 'breathing') {
        breathingAccumRef.current +=
          performance.now() - breathingStartRef.current;
      } else if (phase === 'retention') {
        retentionAccumRef.current +=
          performance.now() - retentionStartRef.current;
        setRetentionMs(retentionAccumRef.current);
      } else if (phase === 'recovery') {
        recoveryAccumRef.current +=
          performance.now() - recoveryStartRef.current;
        setRecoveryElapsedMs(recoveryAccumRef.current);
      }
      setPaused(true);
    } else {
      if (phase === 'breathing') {
        breathingStartRef.current = performance.now();
      } else if (phase === 'retention') {
        retentionStartRef.current = performance.now();
      } else if (phase === 'recovery') {
        recoveryStartRef.current = performance.now();
      }
      setPaused(false);
    }
  };

  // Initial voice cue on Round 1 start
  useEffect(() => {
    if (phase === 'breathing' && roundNumber === 1 && breathCount === 1) {
      speakCue('Round 1. Breathe in deeply.');
    }
    // Only on initial mount of breathing round 1
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Phase 1: Power Breathing Cycle Engine
  useEffect(() => {
    if (phase !== 'breathing' || paused) return;

    const isFinalTargetBreath = breathCount === config.breathsPerRound;
    if (breathStep === 'inhale') {
      playCue(() => audioEngine.playInhale(paceSpec.inhaleMs, isFinalTargetBreath));
      if (isFinalTargetBreath) {
        speakCue('Last breath. Deep in.');
      }
      const timer = window.setTimeout(() => {
        setBreathStep('exhale');
      }, paceSpec.inhaleMs);
      return () => window.clearTimeout(timer);
    } else {
      playCue(() => audioEngine.playExhale(paceSpec.exhaleMs));
      const timer = window.setTimeout(() => {
        if (breathCount >= config.breathsPerRound && config.autoSwitchToHold) {
          enterRetention();
          return;
        }
        const nextCount = breathCount + 1;
        breathCountRef.current = nextCount;
        setBreathCount(nextCount);
        setBreathStep('inhale');
      }, paceSpec.exhaleMs);
      return () => window.clearTimeout(timer);
    }
  }, [
    phase,
    paused,
    breathStep,
    breathCount,
    config.breathsPerRound,
    config.autoSwitchToHold,
    paceSpec.inhaleMs,
    paceSpec.exhaleMs,
    enterRetention,
    playCue,
    speakCue,
  ]);

  // Phase 2: Retention Stopwatch Loop
  useEffect(() => {
    if (phase !== 'retention' || paused) return;

    const id = window.setInterval(() => {
      const elapsed =
        retentionAccumRef.current +
        (performance.now() - retentionStartRef.current);
      setRetentionMs(elapsed);

      const milestone = configRef.current.milestoneSeconds;
      if (milestone > 0) {
        const elapsedSec = Math.floor(elapsed / 1000);
        const bucket = Math.floor(elapsedSec / milestone);
        if (bucket > lastMilestoneRef.current && elapsedSec >= milestone) {
          lastMilestoneRef.current = bucket;
          playCue(() => audioEngine.playMilestoneBell());
          const mins = Math.floor(elapsedSec / 60);
          const secs = elapsedSec % 60;
          if (mins > 0 && secs === 0) {
            speakCue(`${mins} ${mins === 1 ? 'minute' : 'minutes'}.`);
          } else if (mins === 0) {
            speakCue(`${secs} seconds.`);
          } else {
            speakCue(`${mins} minute ${secs}.`);
          }
        }
      }
    }, 100);

    return () => window.clearInterval(id);
  }, [phase, paused, playCue, speakCue]);

  // Phase 3: Recovery Countdown Loop
  useEffect(() => {
    if (phase !== 'recovery' || paused) return;

    const targetMs = config.recoverySeconds * 1000;

    const id = window.setInterval(() => {
      const elapsed =
        recoveryAccumRef.current +
        (performance.now() - recoveryStartRef.current);
      setRecoveryElapsedMs(elapsed);

      const remainingSec = Math.ceil((targetMs - elapsed) / 1000);
      if (
        remainingSec <= 3 &&
        remainingSec >= 1 &&
        remainingSec !== lastCountdownTickRef.current
      ) {
        lastCountdownTickRef.current = remainingSec;
        playCue(() => audioEngine.playTick());
      }

      if (elapsed >= targetMs && !recoveryDoneCuePlayedRef.current) {
        recoveryDoneCuePlayedRef.current = true;
        playCue(() => audioEngine.playRoundComplete());
        speakCue('Let it go.');
        audioEngine.vibrate([50, 50, 80]);
        if (configRef.current.autoEndRecovery) {
          finishRound();
        }
      }
    }, 80);

    return () => window.clearInterval(id);
  }, [
    phase,
    paused,
    config.recoverySeconds,
    finishRound,
    playCue,
    speakCue,
  ]);

  // Derived recovery countdown values
  const recoveryTargetMs = config.recoverySeconds * 1000;
  const recoveryRemainingMs = Math.max(0, recoveryTargetMs - recoveryElapsedMs);
  const recoveryRemainingSec = Math.ceil(recoveryRemainingMs / 1000);
  const recoveryFinished = recoveryElapsedMs >= recoveryTargetMs;
  const recoveryProgress = Math.min(1, recoveryElapsedMs / recoveryTargetMs);

  const phaseThemeClass =
    phase === 'breathing'
      ? 'theme-cyan'
      : phase === 'retention'
      ? 'theme-amber'
      : phase === 'recovery'
      ? 'theme-emerald'
      : 'theme-slate';

  // Summary Screen
  if (phase === 'summary' && savedSession) {
    const isNewPB =
      previousBestMs > 0 && savedSession.bestRetentionMs > previousBestMs;
    const maxRoundMs = Math.max(
      1,
      ...savedSession.rounds.map((r) => r.retentionMs)
    );

    const handleNoteChange = (val: string) => {
      setNote(val);
      onUpdateSessionNote(savedSession.id, val);
    };

    const toggleQuickTag = (tag: string) => {
      const parts = note
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const exists = parts.includes(tag);
      const next = exists
        ? parts.filter((p) => p !== tag).join(', ')
        : [...parts, tag].join(', ');
      handleNoteChange(next);
    };

    return (
      <div className="session-screen theme-slate summary-screen">
        <div className="summary-content">
          <div className="summary-hero">
            <div className="summary-badge">
              <CheckCircle2 size={28} />
              <span>Session Saved</span>
            </div>
            <h2 className="summary-title">Great Breath Work</h2>
            <p className="summary-sub">
              Take a calm minute to return to normal breathing and notice how
              your body feels.
            </p>
            {isNewPB && (
              <div className="pb-banner">
                <Award size={18} />
                <span>New Personal Best Hold!</span>
              </div>
            )}
          </div>

          <div className="session-top-actions dual-stack summary-top-actions">
            <button
              type="button"
              className="mega-btn mega-cyan"
              onClick={() => onPhaseChange('setup')}
            >
              <RotateCcw size={24} />
              <div className="mega-btn-text">
                <span className="mega-btn-title">DONE / NEW SESSION</span>
                <span className="mega-btn-sub">Return to setup screen</span>
              </div>
            </button>
            <button
              type="button"
              className="secondary-wide-btn"
              onClick={onViewHistory}
            >
              <BarChart3 size={20} />
              <span>View Progress &amp; History</span>
            </button>
          </div>

          <div className="summary-stats-grid">
            <div className="stat-box">
              <span className="stat-label">Best Hold</span>
              <span className="stat-val accent-amber">
                {formatDurationMs(savedSession.bestRetentionMs)}
              </span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Avg Hold</span>
              <span className="stat-val accent-cyan">
                {formatDurationMs(savedSession.avgRetentionMs)}
              </span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Rounds</span>
              <span className="stat-val">{savedSession.rounds.length}</span>
            </div>
            <div className="stat-box">
              <span className="stat-label">Total Time</span>
              <span className="stat-val">
                {formatDurationShort(savedSession.totalDurationMs)}
              </span>
            </div>
          </div>

          <div className="card">
            <div className="section-label">
              <span>Round Breakdown</span>
            </div>
            <div className="round-bars">
              {savedSession.rounds.map((r) => {
                const pct = Math.max(
                  12,
                  Math.round((r.retentionMs / maxRoundMs) * 100)
                );
                return (
                  <div key={r.roundNumber} className="round-bar-group">
                    <div className="round-bar-row">
                      <span className="round-bar-label">R{r.roundNumber}</span>
                      <div className="round-bar-track">
                        <div
                          className="round-bar-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="round-bar-val">
                        {formatDurationMs(r.retentionMs)}
                      </span>
                    </div>
                    <div className="round-bar-stages">
                      <span>
                        Breathe{' '}
                        {r.breathingMs !== undefined
                          ? formatDurationMs(r.breathingMs)
                          : '—'}{' '}
                        ({r.breathsCompleted}×)
                      </span>
                      <span>·</span>
                      <span>Deep hold {formatDurationMs(r.recoveryMs)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="section-label">
              <span>Session Notes (optional)</span>
            </div>
            <div className="tag-row">
              {QUICK_TAGS.map((tag) => {
                const selected = note
                  .split(',')
                  .map((s) => s.trim())
                  .includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`note-tag ${selected ? 'selected' : ''}`}
                    onClick={() => toggleQuickTag(tag)}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              className="note-input"
              placeholder="How did this session feel?"
              value={note}
              onChange={(e) => handleNoteChange(e.target.value)}
            />
          </div>
        </div>
      </div>
    );
  }

  // Active Session Screens (Breathing, Retention, Recovery, Between Rounds)
  const latestRound = completedRounds[completedRounds.length - 1];
  const prevRound =
    completedRounds.length >= 2
      ? completedRounds[completedRounds.length - 2]
      : null;
  const displayDotCount = Math.min(
    8,
    Math.max(roundNumber, completedRounds.length)
  );

  return (
    <div className={`session-screen ${phaseThemeClass}`}>
      {/* Top Status & Safe Controls */}
      <header className="session-topbar">
        <div className="topbar-left">
          {!confirmExit ? (
            <button
              type="button"
              className="icon-pill-btn"
              aria-label="Exit session"
              onClick={() => setConfirmExit(true)}
            >
              <X size={20} />
            </button>
          ) : (
            <div className="confirm-exit-bar">
              <button
                type="button"
                className="confirm-exit-yes"
                onClick={() => {
                  if (completedRounds.length > 0) {
                    finishAndSaveSession();
                  } else {
                    onPhaseChange('setup');
                  }
                }}
              >
                {completedRounds.length > 0 ? 'Save & Exit' : 'End'}
              </button>
              <button
                type="button"
                className="confirm-exit-no"
                onClick={() => setConfirmExit(false)}
              >
                Cancel
              </button>
            </div>
          )}

          {phase !== 'between_rounds' && !confirmExit && (
            <button
              type="button"
              className={`icon-pill-btn ${paused ? 'active-warn' : ''}`}
              aria-label={paused ? 'Resume' : 'Pause'}
              onClick={togglePause}
            >
              {paused ? <Play size={18} /> : <Pause size={18} />}
            </button>
          )}
        </div>

        <div className="round-indicator">
          <span className="round-indicator-text">
            {phase === 'between_rounds'
              ? `ROUND ${completedRounds.length} DONE`
              : `ROUND ${roundNumber}`}
          </span>
          <div className="round-dots">
            {Array.from({ length: displayDotCount }).map((_, idx) => {
              const rNum = idx + 1;
              const isDone = rNum <= completedRounds.length;
              const isCurrent =
                phase !== 'between_rounds' && rNum === roundNumber;
              return (
                <span
                  key={rNum}
                  className={`round-dot ${isDone ? 'done' : ''} ${
                    isCurrent ? 'current' : ''
                  }`}
                />
              );
            })}
          </div>
        </div>

        <div className="topbar-right">
          {wakeLocked && (
            <span
              className="wakelock-badge"
              title="Screen kept awake"
              aria-label="Screen wake lock active"
            >
              <Sun size={16} />
            </span>
          )}
          <button
            type="button"
            className={`icon-pill-btn ${
              !config.soundEnabled && !config.voiceEnabled ? 'muted-pill' : ''
            }`}
            aria-label={
              config.soundEnabled || config.voiceEnabled
                ? 'Mute all audio cues'
                : 'Enable audio cues'
            }
            onClick={onToggleSound}
          >
            {config.soundEnabled || config.voiceEnabled ? (
              <Volume2 size={18} />
            ) : (
              <VolumeX size={18} />
            )}
            <span className="pill-tiny-label">
              {config.soundEnabled || config.voiceEnabled ? 'Sound' : 'Muted'}
            </span>
          </button>
        </div>
      </header>

      {/* MASSIVE, COLOR-CODED ACTION ZONE — CONSISTENTLY AT THE TOP */}
      <section className="session-top-actions" aria-label="Session controls">
        {phase === 'breathing' && (
          <button
            type="button"
            className={`mega-btn mega-amber ${
              !config.autoSwitchToHold && breathCount >= config.breathsPerRound
                ? 'mega-pulse-amber'
                : ''
            }`}
            onClick={enterRetention}
          >
            <Timer size={30} />
            <div className="mega-btn-text">
              <span className="mega-btn-title">SWITCH TO BREATH HOLD</span>
              <span className="mega-btn-sub">
                {config.autoSwitchToHold
                  ? `Tap early, or auto-holds after breath ${config.breathsPerRound}`
                  : breathCount >= config.breathsPerRound
                  ? `${breathCount} breaths done — tap when ready to hold`
                  : `Manual mode — tap whenever you are ready to hold`}
              </span>
            </div>
          </button>
        )}

        {phase === 'retention' && (
          <button
            type="button"
            className="mega-btn mega-emerald"
            onClick={enterRecovery}
          >
            <ArrowUpCircle size={30} />
            <div className="mega-btn-text">
              <span className="mega-btn-title">DEEP BREATH HOLD</span>
              <span className="mega-btn-sub">
                Tap when ready · Inhale fully &amp; hold {config.recoverySeconds}s
              </span>
            </div>
          </button>
        )}

        {phase === 'recovery' && (
          <button
            type="button"
            className={`mega-btn mega-violet ${
              recoveryFinished ? 'mega-pulse' : ''
            }`}
            onClick={finishRound}
          >
            <CheckCircle2 size={30} />
            <div className="mega-btn-text">
              <span className="mega-btn-title">
                {recoveryFinished ? 'RELEASE · END ROUND' : 'END ROUND'}
              </span>
              <span className="mega-btn-sub">
                {recoveryFinished
                  ? `${config.recoverySeconds}s complete — tap to log round`
                  : 'Tap anytime to exhale & finish round'}
              </span>
            </div>
          </button>
        )}

        {phase === 'between_rounds' && (
          <div className="dual-stack">
            <button
              type="button"
              className="mega-btn mega-cyan"
              onClick={startNextRound}
            >
              <Play size={30} fill="currentColor" />
              <div className="mega-btn-text">
                <span className="mega-btn-title">
                  START ROUND {completedRounds.length + 1}
                </span>
                <span className="mega-btn-sub">
                  {config.breathsPerRound} breaths · {paceSpec.label} pace
                </span>
              </div>
            </button>
            <button
              type="button"
              className="secondary-wide-btn"
              onClick={finishAndSaveSession}
            >
              <CheckCircle2 size={20} />
              <span>
                Finish &amp; Save ({completedRounds.length}{' '}
                {completedRounds.length === 1 ? 'round' : 'rounds'})
              </span>
            </button>
          </div>
        )}
      </section>

      {/* Center Stage */}
      <main className="session-stage">
        {paused && (
          <div className="paused-banner">PAUSED — Tap play above to resume</div>
        )}

        {/* PHASE 1: POWER BREATHING */}
        {phase === 'breathing' && (
          <div className="phase-stage">
            <div className="phase-pill phase-pill-cyan">
              <Wind size={15} />
              <span>PHASE 1 · POWER BREATHS</span>
            </div>

            <div className="breath-orb-container">
              <div
                className={`breath-orb-halo ${breathStep} ${
                  paused ? 'paused' : ''
                }`}
                style={{
                  transitionDuration: `${
                    breathStep === 'inhale'
                      ? paceSpec.inhaleMs
                      : paceSpec.exhaleMs
                  }ms`,
                }}
              />
              <div
                className={`breath-orb ${breathStep} ${paused ? 'paused' : ''}`}
                style={{
                  transitionDuration: `${
                    breathStep === 'inhale'
                      ? paceSpec.inhaleMs
                      : paceSpec.exhaleMs
                  }ms`,
                }}
              >
                <div className="breath-count-big">{breathCount}</div>
                <div className="breath-count-target">
                  {config.autoSwitchToHold
                    ? `of ${config.breathsPerRound} · auto-hold`
                    : breathCount >= config.breathsPerRound
                    ? `goal ${config.breathsPerRound} reached`
                    : `goal ${config.breathsPerRound} · manual`}
                </div>
                <div className="breath-cue-word">
                  {breathStep === 'inhale' ? 'BREATHE IN' : 'LET GO'}
                </div>
              </div>
            </div>

            <p className="phase-guidance">
              {breathCount >= config.breathsPerRound
                ? config.autoSwitchToHold
                  ? 'Final breath — auto-switching to Breath Hold on exhale'
                  : 'Goal reached — keep breathing or tap Breath Hold when ready'
                : breathStep === 'inhale'
                ? 'Deep wave: belly → chest → head'
                : 'Unforced, relaxed release (don’t push)'}
            </p>
          </div>
        )}

        {/* PHASE 2: BREATH HOLD (RETENTION ON EMPTY LUNGS) */}
        {phase === 'retention' && (
          <div className="phase-stage">
            <div className="phase-pill phase-pill-amber">
              <Timer size={15} />
              <span>PHASE 2 · BREATH HOLD</span>
            </div>

            <div className="hold-ring hold-ring-amber">
              <div className="hold-time-big">
                {formatDurationMs(retentionMs)}
              </div>
              <div className="hold-sub-label">EMPTY LUNGS HOLD</div>
            </div>

            <p className="phase-guidance">
              Relax every muscle. Hold comfortably until you feel the natural
              urge to breathe.
            </p>
            {config.milestoneSeconds > 0 && (
              <div className="milestone-hint">
                Soft chime every {config.milestoneSeconds}s
              </div>
            )}
          </div>
        )}

        {/* PHASE 3: DEEP BREATH HOLD (15s RECOVERY INHALE) */}
        {phase === 'recovery' && (
          <div className="phase-stage">
            <div className="phase-pill phase-pill-emerald">
              <ArrowUpCircle size={15} />
              <span>PHASE 3 · DEEP BREATH HOLD</span>
            </div>

            <div className="locked-retention-chip">
              Breath hold logged: <strong>{formatDurationMs(retentionMs)}</strong>
            </div>

            <div className="recovery-ring-wrap">
              <svg className="recovery-svg" viewBox="0 0 220 220">
                <circle
                  className="recovery-track"
                  cx="110"
                  cy="110"
                  r="96"
                />
                <circle
                  className="recovery-progress"
                  cx="110"
                  cy="110"
                  r="96"
                  strokeDasharray={2 * Math.PI * 96}
                  strokeDashoffset={2 * Math.PI * 96 * (1 - recoveryProgress)}
                />
              </svg>
              <div className="recovery-ring-inner">
                <div className="recovery-count-big">
                  {recoveryFinished ? '0' : recoveryRemainingSec}
                </div>
                <div className="recovery-sub-label">
                  {recoveryFinished ? 'LET IT GO' : 'SECONDS LEFT'}
                </div>
              </div>
            </div>

            <p className="phase-guidance">
              {recoveryFinished
                ? 'Release the breath smoothly and tap End Round above.'
                : 'Full deep breath in — hold gently on full lungs.'}
            </p>
          </div>
        )}

        {/* BETWEEN ROUNDS SCREEN */}
        {phase === 'between_rounds' && latestRound && (
          <div className="phase-stage between-stage">
            <div className="phase-pill phase-pill-violet">
              <CheckCircle2 size={15} />
              <span>ROUND {latestRound.roundNumber} COMPLETE</span>
            </div>

            <div className="between-result-card">
              <div className="between-label">BREATH HOLD TIME</div>
              <div className="between-time-big">
                {formatDurationMs(latestRound.retentionMs)}
              </div>
              {prevRound && (
                <div
                  className={`between-delta ${
                    latestRound.retentionMs >= prevRound.retentionMs
                      ? 'positive'
                      : 'neutral'
                  }`}
                >
                  {formatDeltaSeconds(
                    latestRound.retentionMs,
                    prevRound.retentionMs
                  )}
                </div>
              )}
            </div>

            <div className="completed-pills">
              {completedRounds.map((r) => (
                <div key={r.roundNumber} className="completed-pill">
                  <span className="completed-pill-r">R{r.roundNumber}</span>
                  <span className="completed-pill-t">
                    {formatDurationMs(r.retentionMs)}
                  </span>
                </div>
              ))}
            </div>

            <p className="phase-guidance">
              Take a relaxed breath, then start another round or finish whenever
              it feels like enough.
            </p>
          </div>
        )}
      </main>
    </div>
  );
};
