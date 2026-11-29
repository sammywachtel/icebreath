import { DEFAULT_CONFIG, SessionConfig, SessionRecord } from '../types';

const CONFIG_KEY = 'icebreath_config_v1';
const HISTORY_KEY = 'icebreath_history_v1';
const SAFETY_ACK_KEY = 'icebreath_safety_ack_v1';
const SAFETY_ACK_TTL_MS = 45 * 24 * 60 * 60 * 1000; // 45 days (> 1 month)

export function loadConfig(): SessionConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<SessionConfig>;
    const merged: SessionConfig = {
      ...DEFAULT_CONFIG,
      ...parsed,
    };
    const validPace =
      merged.pace === 'slow' ||
      merged.pace === 'medium' ||
      merged.pace === 'fast'
        ? merged.pace
        : DEFAULT_CONFIG.pace;
    const validMilestone: 0 | 30 | 60 =
      merged.milestoneSeconds === 0 ||
      merged.milestoneSeconds === 30 ||
      merged.milestoneSeconds === 60
        ? merged.milestoneSeconds
        : DEFAULT_CONFIG.milestoneSeconds;

    return {
      breathsPerRound: Math.min(
        60,
        Math.max(10, Number(merged.breathsPerRound) || DEFAULT_CONFIG.breathsPerRound)
      ),
      pace: validPace,
      recoverySeconds: Math.min(
        30,
        Math.max(10, Number(merged.recoverySeconds) || DEFAULT_CONFIG.recoverySeconds)
      ),
      autoSwitchToHold: Boolean(merged.autoSwitchToHold),
      autoEndRecovery: Boolean(merged.autoEndRecovery),
      soundEnabled: Boolean(merged.soundEnabled),
      voiceEnabled: Boolean(merged.voiceEnabled),
      milestoneSeconds: validMilestone,
      keepAwake: Boolean(merged.keepAwake),
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveConfig(config: SessionConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadHistory(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as SessionRecord[];
  } catch {
    return [];
  }
}

export function saveHistory(sessions: SessionRecord[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSafetyAck(): boolean {
  try {
    const raw = localStorage.getItem(SAFETY_ACK_KEY);
    if (!raw) return false;
    if (raw === '1') {
      saveSafetyAck();
      return true;
    }
    const ackedAt = Number(raw);
    if (!Number.isFinite(ackedAt)) return false;
    return Date.now() - ackedAt < SAFETY_ACK_TTL_MS;
  } catch {
    return false;
  }
}

export function saveSafetyAck(): void {
  try {
    localStorage.setItem(SAFETY_ACK_KEY, String(Date.now()));
  } catch {
    // Ignore
  }
}

export function computeStreak(sessions: SessionRecord[]): number {
  if (sessions.length === 0) return 0;

  const dayKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;

  const uniqueDays = new Set(sessions.map((s) => dayKey(new Date(s.completedAt))));
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  if (!uniqueDays.has(dayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!uniqueDays.has(dayKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (uniqueDays.has(dayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
