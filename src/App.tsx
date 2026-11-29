import React, { useMemo, useState } from 'react';
import { Wind, BarChart3, BookOpen } from 'lucide-react';
import {
  AppTab,
  SessionConfig,
  SessionPhase,
  SessionRecord,
} from './types';
import {
  computeStreak,
  loadConfig,
  loadHistory,
  loadSafetyAck,
  saveConfig,
  saveHistory,
  saveSafetyAck,
} from './utils/storage';
import { audioEngine } from './utils/audio';
import { useWakeLock } from './utils/wakeLock';
import { SetupView } from './components/SetupView';
import { ActiveSessionView } from './components/ActiveSessionView';
import { HistoryView } from './components/HistoryView';
import { GuideView } from './components/GuideView';

export const App: React.FC = () => {
  const [tab, setTab] = useState<AppTab>('breathe');
  const [config, setConfig] = useState<SessionConfig>(() => loadConfig());
  const [sessions, setSessions] = useState<SessionRecord[]>(() => loadHistory());
  const [safetyAcked, setSafetyAcked] = useState<boolean>(() => loadSafetyAck());
  const [phase, setPhase] = useState<SessionPhase>('setup');
  const [sessionKey, setSessionKey] = useState(0);

  const isSessionActive = phase !== 'setup';
  const wakeLockEnabled =
    config.keepAwake &&
    (phase === 'breathing' ||
      phase === 'retention' ||
      phase === 'recovery' ||
      phase === 'between_rounds');

  const { locked: wakeLocked } = useWakeLock(wakeLockEnabled);

  const streak = useMemo(() => computeStreak(sessions), [sessions]);
  const previousBestMs = useMemo(() => {
    if (sessions.length === 0) return 0;
    return Math.max(...sessions.map((s) => s.bestRetentionMs));
  }, [sessions]);

  const handleChangeConfig = (next: SessionConfig) => {
    setConfig(next);
    saveConfig(next);
    if (!next.soundEnabled && !next.voiceEnabled) {
      audioEngine.stopAll();
    }
  };

  const handleStartSession = () => {
    saveConfig(config);
    if (config.soundEnabled) {
      audioEngine.unlock();
    }
    setSessionKey((k) => k + 1);
    setPhase('breathing');
    setTab('breathe');
  };

  const handleInSessionToggleSound = () => {
    const anyAudioOn = config.soundEnabled || config.voiceEnabled;
    if (anyAudioOn) {
      audioEngine.stopAll();
      handleChangeConfig({
        ...config,
        soundEnabled: false,
        voiceEnabled: false,
      });
    } else {
      audioEngine.unlock();
      handleChangeConfig({
        ...config,
        soundEnabled: true,
      });
    }
  };

  const handleCompleteSession = (record: SessionRecord) => {
    setSessions((prev) => {
      const next = [record, ...prev];
      saveHistory(next);
      return next;
    });
  };

  const handleUpdateSessionNote = (sessionId: string, note: string) => {
    setSessions((prev) => {
      const next = prev.map((s) =>
        s.id === sessionId ? { ...s, note: note.trim() || undefined } : s
      );
      saveHistory(next);
      return next;
    });
  };

  const handleDeleteSession = (sessionId: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== sessionId);
      saveHistory(next);
      return next;
    });
  };

  const handleAckSafety = () => {
    setSafetyAcked(true);
    saveSafetyAck();
  };

  return (
    <div className="app-shell">
      {isSessionActive ? (
        <ActiveSessionView
          key={sessionKey}
          config={config}
          phase={phase}
          onPhaseChange={(next) => {
            if (next === 'setup') {
              audioEngine.stopAll();
            }
            setPhase(next);
          }}
          onToggleSound={handleInSessionToggleSound}
          onCompleteSession={handleCompleteSession}
          onUpdateSessionNote={handleUpdateSessionNote}
          onViewHistory={() => {
            setPhase('setup');
            setTab('history');
          }}
          wakeLocked={wakeLocked}
          previousBestMs={previousBestMs}
        />
      ) : (
        <>
          <main className="main-scroll">
            {tab === 'breathe' && (
              <SetupView
                config={config}
                onChangeConfig={handleChangeConfig}
                onStartSession={handleStartSession}
                streak={streak}
                safetyAcked={safetyAcked}
                onAckSafety={handleAckSafety}
              />
            )}
            {tab === 'history' && (
              <HistoryView
                sessions={sessions}
                streak={streak}
                onDeleteSession={handleDeleteSession}
              />
            )}
            {tab === 'guide' && <GuideView />}
          </main>

          <nav className="bottom-nav" aria-label="Main navigation">
            <button
              type="button"
              className={`nav-item ${tab === 'breathe' ? 'active' : ''}`}
              onClick={() => setTab('breathe')}
            >
              <Wind size={22} />
              <span>Breathe</span>
            </button>
            <button
              type="button"
              className={`nav-item ${tab === 'history' ? 'active' : ''}`}
              onClick={() => setTab('history')}
            >
              <BarChart3 size={22} />
              <span>Progress</span>
            </button>
            <button
              type="button"
              className={`nav-item ${tab === 'guide' ? 'active' : ''}`}
              onClick={() => setTab('guide')}
            >
              <BookOpen size={22} />
              <span>Guide</span>
            </button>
          </nav>
        </>
      )}
    </div>
  );
};

export default App;
