import React, { useMemo, useState } from 'react';
import {
  Flame,
  Trophy,
  Clock,
  Calendar,
  Trash2,
  Download,
  TrendingUp,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { PACE_CONFIG, RoundRecord, SessionRecord } from '../types';
import {
  formatDurationMs,
  formatDurationShort,
  formatSessionDate,
} from '../utils/format';

interface HistoryViewProps {
  sessions: SessionRecord[];
  streak: number;
  onDeleteSession: (id: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  sessions,
  streak,
  onDeleteSession,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [selectedChartIdx, setSelectedChartIdx] = useState<number | null>(null);
  const [expandedSessionIds, setExpandedSessionIds] = useState<
    Record<string, boolean>
  >({});

  const toggleExpanded = (id: string) => {
    setExpandedSessionIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const formatBreathingStage = (
    round: RoundRecord,
    session: SessionRecord
  ): string => {
    if (typeof round.breathingMs === 'number') {
      return formatDurationMs(round.breathingMs);
    }
    const paceSpec = PACE_CONFIG[session.pace] ?? PACE_CONFIG.medium;
    const estMs = round.breathsCompleted * paceSpec.totalMs;
    return `~${formatDurationMs(estMs)}`;
  };

  const stats = useMemo(() => {
    if (sessions.length === 0) {
      return { bestMs: 0, avgMs: 0, totalRounds: 0 };
    }
    const bestMs = Math.max(...sessions.map((s) => s.bestRetentionMs));
    const allRoundMs = sessions.flatMap((s) =>
      s.rounds.map((r) => r.retentionMs)
    );
    const avgMs =
      allRoundMs.length > 0
        ? Math.round(allRoundMs.reduce((a, b) => a + b, 0) / allRoundMs.length)
        : 0;
    return { bestMs, avgMs, totalRounds: allRoundMs.length };
  }, [sessions]);

  // Last 12 sessions oldest -> newest for chart
  const chartData = useMemo(() => {
    return [...sessions].slice(0, 12).reverse();
  }, [sessions]);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(sessions, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `icebreath-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Chart geometry
  const W = 320;
  const H = 156;
  const padL = 38;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const maxChartMs = Math.max(
    60000,
    ...chartData.map((d) => d.bestRetentionMs)
  );
  // Round ceiling to nearest 30s for clean grid lines
  const yMaxMs = Math.ceil(maxChartMs / 30000) * 30000;

  const getX = (i: number) => {
    if (chartData.length <= 1) return padL + innerW / 2;
    return padL + (i / (chartData.length - 1)) * innerW;
  };
  const getY = (ms: number) => {
    return padT + innerH - (ms / yMaxMs) * innerH;
  };

  const bestPoints = chartData
    .map((d, i) => `${getX(i).toFixed(1)},${getY(d.bestRetentionMs).toFixed(1)}`)
    .join(' ');
  const avgPoints = chartData
    .map((d, i) => `${getX(i).toFixed(1)},${getY(d.avgRetentionMs).toFixed(1)}`)
    .join(' ');

  const bestAreaPath =
    chartData.length > 1
      ? `M ${getX(0).toFixed(1)},${(padT + innerH).toFixed(1)} ` +
        chartData
          .map(
            (d, i) =>
              `L ${getX(i).toFixed(1)},${getY(d.bestRetentionMs).toFixed(1)}`
          )
          .join(' ') +
        ` L ${getX(chartData.length - 1).toFixed(1)},${(padT + innerH).toFixed(
          1
        )} Z`
      : '';

  const activePoint =
    selectedChartIdx !== null && chartData[selectedChartIdx]
      ? chartData[selectedChartIdx]
      : null;

  return (
    <div className="history-view">
      <header className="app-header">
        <div>
          <h1 className="app-title">Progress</h1>
          <p className="app-subtitle">Retention times &amp; session history</p>
        </div>
        {sessions.length > 0 && (
          <button
            type="button"
            className="export-btn"
            onClick={handleExport}
            title="Export history JSON"
          >
            <Download size={16} />
            <span>Export</span>
          </button>
        )}
      </header>

      {/* Top 4 Stat Cards */}
      <div className="summary-stats-grid">
        <div className="stat-box">
          <span className="stat-label">
            <Flame size={13} /> Streak
          </span>
          <span className="stat-val accent-amber">
            {streak} {streak === 1 ? 'day' : 'days'}
          </span>
        </div>
        <div className="stat-box">
          <span className="stat-label">
            <Trophy size={13} /> Personal Best
          </span>
          <span className="stat-val accent-emerald">
            {stats.bestMs > 0 ? formatDurationMs(stats.bestMs) : '—'}
          </span>
        </div>
        <div className="stat-box">
          <span className="stat-label">
            <Clock size={13} /> Avg Hold
          </span>
          <span className="stat-val accent-cyan">
            {stats.avgMs > 0 ? formatDurationMs(stats.avgMs) : '—'}
          </span>
        </div>
        <div className="stat-box">
          <span className="stat-label">
            <Calendar size={13} /> Sessions
          </span>
          <span className="stat-val">{sessions.length}</span>
        </div>
      </div>

      {/* Retention Progress Chart */}
      <section className="card">
        <div className="chart-header">
          <div className="section-label">
            <TrendingUp size={15} />
            <span>Retention Trend</span>
          </div>
          <div className="chart-legend">
            <span className="chart-key">
              <i className="key-dot amber" /> Best
            </span>
            <span className="chart-key">
              <i className="key-dot cyan" /> Avg
            </span>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="empty-chart">
            Complete your first session to see your retention curve grow over
            time.
          </div>
        ) : (
          <>
            <svg
              className="retention-chart"
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label="Retention duration chart"
            >
              <defs>
                <linearGradient id="bestGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              {[0, 0.5, 1].map((ratio) => {
                const valMs = Math.round(yMaxMs * ratio);
                const y = getY(valMs);
                return (
                  <g key={ratio}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={W - padR}
                      y2={y}
                      stroke="rgba(148,163,184,0.16)"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padL - 6}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="#94A3B8"
                    >
                      {formatDurationMs(valMs)}
                    </text>
                  </g>
                );
              })}

              {bestAreaPath && (
                <path d={bestAreaPath} fill="url(#bestGrad)" />
              )}

              {chartData.length > 1 && (
                <>
                  <polyline
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={avgPoints}
                  />
                  <polyline
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={bestPoints}
                  />
                </>
              )}

              {chartData.map((d, i) => {
                const cx = getX(i);
                const cyBest = getY(d.bestRetentionMs);
                const cyAvg = getY(d.avgRetentionMs);
                const isSelected = selectedChartIdx === i;
                return (
                  <g
                    key={d.id}
                    className="chart-point-group"
                    onClick={() =>
                      setSelectedChartIdx(isSelected ? null : i)
                    }
                  >
                    <circle cx={cx} cy={cyAvg} r={isSelected ? 4.5 : 3} fill="#38BDF8" />
                    <circle
                      cx={cx}
                      cy={cyBest}
                      r={isSelected ? 5.5 : 4}
                      fill="#F59E0B"
                      stroke="#070B14"
                      strokeWidth="1.5"
                    />
                    <text
                      x={cx}
                      y={H - 6}
                      textAnchor="middle"
                      fontSize="9"
                      fill="#64748B"
                    >
                      {new Date(d.completedAt).toLocaleDateString([], {
                        month: 'numeric',
                        day: 'numeric',
                      })}
                    </text>
                  </g>
                );
              })}
            </svg>
            {activePoint && (
              <div className="chart-tooltip">
                <span>{formatSessionDate(activePoint.completedAt)}</span>
                <span>
                  Best <strong>{formatDurationMs(activePoint.bestRetentionMs)}</strong>{' '}
                  · Avg <strong>{formatDurationMs(activePoint.avgRetentionMs)}</strong>
                </span>
              </div>
            )}
          </>
        )}
      </section>

      {/* Session List */}
      <section className="history-list-section">
        <div className="section-label">
          <span>Recent Sessions</span>
        </div>

        {sessions.length === 0 ? (
          <div className="card empty-history">
            No sessions logged yet. Head to the <strong>Breathe</strong> tab and
            tap <strong>Start Breathing</strong> to record your first session.
          </div>
        ) : (
          <div className="session-list">
            {sessions.map((s) => {
              const maxR = Math.max(1, ...s.rounds.map((r) => r.retentionMs));
              return (
                <article key={s.id} className="card history-card">
                  <div className="history-card-top">
                    <div>
                      <div className="history-date">
                        {formatSessionDate(s.completedAt)}
                      </div>
                      <div className="history-meta">
                        {s.rounds.length}{' '}
                        {s.rounds.length === 1 ? 'round' : 'rounds'} ·{' '}
                        {s.targetBreaths} breaths · {s.pace} pace
                      </div>
                    </div>
                    <div className="history-card-right">
                      <div className="history-best-pill">
                        Best {formatDurationMs(s.bestRetentionMs)}
                      </div>
                      {confirmDeleteId === s.id ? (
                        <div className="inline-del-confirm">
                          <button
                            type="button"
                            className="del-confirm-yes"
                            onClick={() => {
                              onDeleteSession(s.id);
                              setConfirmDeleteId(null);
                            }}
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            className="del-confirm-no"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="del-icon-btn"
                          aria-label="Delete session"
                          onClick={() => setConfirmDeleteId(s.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div
                    className="history-rounds-grid history-rounds-clickable"
                    onClick={() => toggleExpanded(s.id)}
                  >
                    {s.rounds.map((r) => {
                      const pct = Math.max(
                        18,
                        Math.round((r.retentionMs / maxR) * 100)
                      );
                      return (
                        <div key={r.roundNumber} className="mini-round">
                          <div className="mini-round-head">
                            <span>R{r.roundNumber}</span>
                            <strong>{formatDurationMs(r.retentionMs)}</strong>
                          </div>
                          <div className="mini-round-bar">
                            <div
                              className="mini-round-fill"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    className="stage-details-toggle"
                    onClick={() => toggleExpanded(s.id)}
                    aria-expanded={Boolean(expandedSessionIds[s.id])}
                  >
                    <span>
                      {expandedSessionIds[s.id]
                        ? 'Hide stage timings'
                        : 'All 3 stage timings'}
                    </span>
                    {expandedSessionIds[s.id] ? (
                      <ChevronUp size={15} />
                    ) : (
                      <ChevronDown size={15} />
                    )}
                  </button>

                  {expandedSessionIds[s.id] && (
                    <div className="stage-breakdown">
                      <div className="stage-table-head">
                        <span>Rnd</span>
                        <span className="stage-col-head">
                          <i className="key-dot cyan" /> Breathe
                        </span>
                        <span className="stage-col-head">
                          <i className="key-dot amber" /> Breath Hold
                        </span>
                        <span className="stage-col-head">
                          <i className="key-dot emerald" /> Deep Hold
                        </span>
                      </div>
                      {s.rounds.map((r) => (
                        <div key={r.roundNumber} className="stage-table-row">
                          <span className="stage-rnd">R{r.roundNumber}</span>
                          <span className="stage-val">
                            {formatBreathingStage(r, s)}
                            <small className="stage-sub-count">
                              {r.breathsCompleted}×
                            </small>
                          </span>
                          <span className="stage-val stage-val-main">
                            {formatDurationMs(r.retentionMs)}
                          </span>
                          <span className="stage-val">
                            {formatDurationMs(r.recoveryMs)}
                          </span>
                        </div>
                      ))}
                      {s.totalDurationMs > 0 && (
                        <div className="stage-breakdown-foot">
                          <span>Avg hold {formatDurationMs(s.avgRetentionMs)}</span>
                          <span>
                            Total session {formatDurationShort(s.totalDurationMs)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {s.note && <div className="history-note">“{s.note}”</div>}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
