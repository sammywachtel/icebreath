export type PaceKey = 'slow' | 'medium' | 'fast';

export interface PaceSpec {
  label: string;
  inhaleMs: number;
  exhaleMs: number;
  totalMs: number;
  description: string;
}

export const PACE_CONFIG: Record<PaceKey, PaceSpec> = {
  slow: {
    label: 'Slow',
    inhaleMs: 1850,
    exhaleMs: 1350,
    totalMs: 3200,
    description: '3.2s / breath',
  },
  medium: {
    label: 'Medium',
    inhaleMs: 1400,
    exhaleMs: 1000,
    totalMs: 2400,
    description: '2.4s / breath',
  },
  fast: {
    label: 'Fast',
    inhaleMs: 1050,
    exhaleMs: 750,
    totalMs: 1800,
    description: '1.8s / breath',
  },
};

export interface SessionConfig {
  breathsPerRound: number;
  pace: PaceKey;
  recoverySeconds: number;
  autoSwitchToHold: boolean;
  autoEndRecovery: boolean;
  soundEnabled: boolean;
  voiceEnabled: boolean;
  milestoneSeconds: 0 | 30 | 60;
  keepAwake: boolean;
}

export const DEFAULT_CONFIG: SessionConfig = {
  breathsPerRound: 30,
  pace: 'medium',
  recoverySeconds: 15,
  autoSwitchToHold: false,
  autoEndRecovery: false,
  soundEnabled: true,
  voiceEnabled: false,
  milestoneSeconds: 30,
  keepAwake: true,
};

export interface RoundRecord {
  roundNumber: number;
  breathsCompleted: number;
  breathingMs?: number;
  retentionMs: number;
  recoveryMs: number;
}

export interface SessionRecord {
  id: string;
  startedAt: string;
  completedAt: string;
  pace: PaceKey;
  targetBreaths: number;
  rounds: RoundRecord[];
  bestRetentionMs: number;
  avgRetentionMs: number;
  totalDurationMs: number;
  note?: string;
}

export type SessionPhase =
  | 'setup'
  | 'breathing'
  | 'retention'
  | 'recovery'
  | 'between_rounds'
  | 'summary';

export type BreathStep = 'inhale' | 'exhale';

export type AppTab = 'breathe' | 'history' | 'guide';
