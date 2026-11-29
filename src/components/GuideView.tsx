import React from 'react';
import {
  ShieldAlert,
  Wind,
  Timer,
  ArrowUpCircle,
  CheckCircle2,
  Smartphone,
} from 'lucide-react';

export const GuideView: React.FC = () => {
  return (
    <div className="guide-view">
      <header className="app-header">
        <div>
          <h1 className="app-title">Method &amp; Guide</h1>
          <p className="app-subtitle">Wim Hof breathing timing &amp; phone install</p>
        </div>
      </header>

      {/* Mandatory Safety Card */}
      <section className="card safety-card">
        <div className="guide-card-head">
          <ShieldAlert size={20} className="safety-icon" />
          <h2>Safety Guidelines</h2>
        </div>
        <ul className="guide-list">
          <li>
            <strong>Always sit or lie down</strong> in a safe, comfortable place
            (bed, yoga mat, or couch).
          </li>
          <li>
            <strong>Never practice</strong> while standing, driving, swimming,
            in a bath/shower, or anywhere fainting could cause injury.
          </li>
          <li>
            Tingling in hands/face and mild lightheadedness are common; never
            force a breath hold past comfort. Stop immediately if you feel pain
            or distress.
          </li>
          <li>Best practiced on an empty stomach (e.g., after waking up).</li>
        </ul>
      </section>

      {/* 4-Color Protocol Breakdown */}
      <section className="card">
        <div className="section-label">
          <span>The 4-Step Color Flow</span>
        </div>

        <div className="phase-guide-list">
          <div className="phase-guide-item border-cyan">
            <div className="phase-guide-icon bg-cyan">
              <Wind size={18} />
            </div>
            <div>
              <h3>1. Power Breaths (Blue · 30–40 breaths)</h3>
              <p>
                Inhale deeply in a smooth wave (belly → chest → head), then let
                the air drop out passively without forcing it. Keep a steady
                rhythm (~2–3s per breath) with no pause between inhale and
                exhale.
              </p>
            </div>
          </div>

          <div className="phase-guide-item border-amber">
            <div className="phase-guide-icon bg-amber">
              <Timer size={18} />
            </div>
            <div>
              <h3>2. Breath Hold (Amber · Empty Lungs)</h3>
              <p>
                On the last breath, exhale naturally (~80–90% empty — don’t
                squeeze out the last drop) and hold relaxed until you feel the
                natural urge to breathe. Beginners average 30–60s; retention
                typically lengthens each round.
              </p>
            </div>
          </div>

          <div className="phase-guide-item border-emerald">
            <div className="phase-guide-icon bg-emerald">
              <ArrowUpCircle size={18} />
            </div>
            <div>
              <h3>3. Deep Breath Hold (Green · 15 seconds)</h3>
              <p>
                Tap the giant green button when you feel the urge to breathe.
                Take one full, deep recovery inhale to maximum capacity and hold
                gently for 15 seconds.
              </p>
            </div>
          </div>

          <div className="phase-guide-item border-violet">
            <div className="phase-guide-icon bg-violet">
              <CheckCircle2 size={18} />
            </div>
            <div>
              <h3>4. End Round &amp; Repeat (Purple → Blue)</h3>
              <p>
                Let the breath go completely and tap End Round. Start Round 2
                when ready — repeat for 3–4 rounds, then rest quietly for a
                minute afterward.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Install on Phone Instructions */}
      <section className="card">
        <div className="guide-card-head">
          <Smartphone size={20} className="accent-cyan" />
          <h2>Add to Your Phone Home Screen</h2>
        </div>
        <div className="install-steps">
          <div>
            <strong>iPhone (Safari):</strong>
            <ol>
              <li>Open this app URL in Safari.</li>
              <li>
                Tap the <strong>Share</strong> button (square with arrow up).
              </li>
              <li>
                Tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.
              </li>
            </ol>
          </div>
          <div>
            <strong>Android (Chrome):</strong>
            <ol>
              <li>Open this app URL in Chrome.</li>
              <li>
                Tap the <strong>⋮ Menu</strong> in the top right.
              </li>
              <li>
                Tap <strong>Install app</strong> or{' '}
                <strong>Add to Home screen</strong>.
              </li>
            </ol>
          </div>
        </div>
      </section>
    </div>
  );
};
