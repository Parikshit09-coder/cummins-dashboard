'use client';

import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';

// ─── Types ────────────────────────────────────────────────
type MetricPoint = { t: string; v: number };
type WorkflowStep = { label: string; status: 'done' | 'active' | 'pending'; time: string; detail: string };
type PodDay   = { date: string; health: number };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Issue = Record<string, any> & {
  metrics?:   { cpu: MetricPoint[]; memory: MetricPoint[] };
  workflow?:  WorkflowStep[];
  podHealth?: PodDay[];
};

// ─── Seeded pseudo-random (avoids hydration mismatch) ─────
function seededRand(seed: number) {
  let s = seed | 0;
  return () => {
    s = Math.imul(1664525, s) + 1013904223 | 0;
    return (s >>> 0) / 0xffffffff;
  };
}

// ─── Generate 48-point metric time series (4 hours) ───────
function buildMetrics(
  seed: number,
  baseCpu: number,
  baseMem: number,
  spikeCpu?: number,
  spikeMem?: number,
): { cpu: MetricPoint[]; memory: MetricPoint[] } {
  const rand = seededRand(seed);
  const COUNT = 48;
  const cpu: MetricPoint[] = [];
  const memory: MetricPoint[] = [];
  const spikeAt = Math.floor(COUNT * 0.65);

  for (let i = 0; i < COUNT; i++) {
    const minutes = (COUNT - i) * 5;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    const label = `${String(h).padStart(2,'0')}h${String(m).padStart(2,'0')}`;
    const inSpike = i >= spikeAt - 2 && i <= spikeAt + 2;

    const cpuV  = inSpike && spikeCpu  ? spikeCpu  - Math.abs(i - spikeAt) * 6 : baseCpu  + rand() * 14 - 7 + Math.sin(i * 0.4) * 7;
    const memV  = inSpike && spikeMem  ? spikeMem  - Math.abs(i - spikeAt) * 5 : baseMem  + rand() * 10 - 5 + Math.sin(i * 0.35 + 1) * 6;
    cpu.push({ t: label, v: Math.max(0, Math.min(100, cpuV)) });
    memory.push({ t: label, v: Math.max(0, Math.min(100, memV)) });
  }
  return { cpu, memory };
}

// ─── Generate 35-day pod health (7 rows × 5 weeks) ────────
function buildPodHealth(seed: number, baseHealth: number, spikeDay = 29): PodDay[] {
  const rand = seededRand(seed + 7777);
  return Array.from({ length: 35 }, (_, i) => {
    const isSpike = Math.abs(i - spikeDay) <= 1;
    const health  = isSpike
      ? Math.max(5, baseHealth - 55 + rand() * 15)
      : Math.min(100, baseHealth + rand() * 20 - 10);
    const d = new Date(2024, 10, 1 + i); // Nov 2024 reference
    return { date: `${d.getMonth()+1}/${d.getDate()}`, health: Math.max(0, Math.min(100, health)) };
  });
}

// ─── Workflow steps per anomaly type ──────────────────────
function buildWorkflow(issue: Issue, seed: number): WorkflowStep[] {
  const rand = seededRand(seed + 999);
  const base = (60 + Math.floor(rand() * 30));

  const fmt = (offsetSec: number) => {
    const m = Math.floor(offsetSec / 60);
    const s = offsetSec % 60;
    return m > 0 ? `+${m}m ${s}s` : `+${s}s`;
  };

  const type = String(issue.anomalyType || issue.type || '').toLowerCase();

  const maps: Record<string, WorkflowStep[]> = {
    'oom killer': [
      { label: 'Memory Threshold Alert',   status: 'done',    time: fmt(0),         detail: 'Heap crossed 85% limit on node us-east-1a. Watchdog triggered.' },
      { label: 'OOM Kill Signal Captured', status: 'done',    time: fmt(base * 0.2 | 0), detail: 'Container exited with status 137 (OOMKilled).' },
      { label: 'Node Drain Initiated',     status: 'done',    time: fmt(base * 0.5 | 0), detail: 'Cordoning node. Rescheduling 6 pods to healthy nodes.' },
      { label: 'Pod Restart & Re-limit',   status: 'active',  time: fmt(base),      detail: 'Pod restarted. Memory limit raised to 4Gi. Stabilizing…' },
      { label: 'Health Probe Verification',status: 'pending', time: '—',            detail: 'Awaiting 3 consecutive successful readiness probes.' },
    ],
    'latency': [
      { label: 'SLO Breach Detected',      status: 'done',    time: fmt(0),         detail: 'P99 latency hit 820ms, breaching 500ms SLO on /v1/checkout.' },
      { label: 'Traffic Analysis',         status: 'done',    time: fmt(base * 0.3 | 0), detail: '3× regional traffic spike detected from US-East.' },
      { label: 'Circuit Breaker Opened',   status: 'done',    time: fmt(base * 0.6 | 0), detail: 'Istio circuit breaker shedding 40% of inbound traffic.' },
      { label: 'HPA Scale-Out',            status: 'active',  time: fmt(base),      detail: 'Scaling payment-svc 3 → 7 replicas. Pods initializing…' },
      { label: 'Latency Normalization',    status: 'pending', time: '—',            detail: 'Monitoring P99 until it drops below 200ms for 5 minutes.' },
    ],
    'sql injection': [
      { label: 'WAF Rule Triggered',       status: 'done',    time: fmt(0),         detail: 'WAF flagged 420 malformed SQL queries from IP 10.0.4.x.' },
      { label: 'Connection Blocked',       status: 'done',    time: fmt(base * 0.1 | 0), detail: 'L4 firewall rule applied. Offending IPs dropped.' },
      { label: 'Log Forensic Extraction',  status: 'done',    time: fmt(base * 0.4 | 0), detail: 'Audit log pulled. 12 queries reached the DB layer.' },
      { label: 'DB Integrity Scan',        status: 'active',  time: fmt(base),      detail: 'Row-level consistency scan running on 3 affected tables.' },
      { label: 'Incident Report',          status: 'pending', time: '—',            detail: 'Final forensics report pending scan completion.' },
    ],
    'scale down': [
      { label: 'HPA Downscale Triggered',  status: 'done',    time: fmt(0),         detail: 'CPU below 15% threshold for 10 min. HPA scaling in.' },
      { label: 'Node Cordon',              status: 'done',    time: fmt(base * 0.2 | 0), detail: 'Cordoning 2 nodes before graceful drain.' },
      { label: 'Pod Migration',            status: 'done',    time: fmt(base * 0.5 | 0), detail: 'All 8 workloads rescheduled successfully.' },
      { label: 'Node Termination',         status: 'active',  time: fmt(base),      detail: 'Waiting for 30s graceful period before VM termination.' },
      { label: 'Cost Savings Logged',      status: 'pending', time: '—',            detail: 'Will record ~$14.20/hr savings to FinOps dashboard.' },
    ],
    'cache miss': [
      { label: 'Cache Miss Spike',         status: 'done',    time: fmt(0),         detail: 'Cache miss rate jumped to 94% on cdn-edge-01.' },
      { label: 'Cache Invalidation',       status: 'done',    time: fmt(base * 0.2 | 0), detail: 'Stale keys flushed from Redis cluster.' },
      { label: 'CDN Config Refresh',       status: 'done',    time: fmt(base * 0.5 | 0), detail: 'Edge config reloaded across 12 PoP locations.' },
      { label: 'Cache Rebuild',            status: 'done',    time: fmt(base),      detail: 'Warm-up script completed. Hit rate recovered to 91%.' },
      { label: 'Closed',                   status: 'done',    time: fmt(base * 1.3 | 0), detail: 'Incident marked resolved. No further action needed.' },
    ],
  };

  for (const key of Object.keys(maps)) {
    if (type.includes(key)) return maps[key];
  }

  return [
    { label: 'Anomaly Detected',    status: 'done',    time: fmt(0),    detail: `${issue.anomalyType || 'Anomaly'} event flagged by monitoring.` },
    { label: 'Alert Dispatched',    status: 'done',    time: fmt(30),   detail: 'PagerDuty alert sent to on-call SRE.' },
    { label: 'Investigation',       status: 'active',  time: fmt(base), detail: 'SRE team actively investigating root cause.' },
    { label: 'Remediation',         status: 'pending', time: '—',       detail: 'Pending investigation outcome.' },
    { label: 'Resolution + RCA',    status: 'pending', time: '—',       detail: 'RCA document to be filed after resolution.' },
  ];
}

// ─── Enrich issues with synthetic k8s data ────────────────
const METRIC_PROFILES: Record<string, [number, number, number?, number?]> = {
  'oom killer':    [55, 88, 62, 97],
  'latency':       [72, 60, 91, 68],
  'sql injection': [45, 52, 52, 60],
  'scale down':    [12, 30],
  'cache miss':    [40, 58, 48, 65],
};

function enrichIssue(issue: Issue, idx: number): Issue {
  if (issue.metrics && issue.workflow && issue.podHealth) return issue;
  const seed = idx * 31 + String(issue._id || idx).charCodeAt(0) * 7;
  const type = String(issue.anomalyType || issue.type || '').toLowerCase();
  let profile: [number, number, number?, number?] = [35 + idx * 8, 45 + idx * 6];
  for (const [key, p] of Object.entries(METRIC_PROFILES)) {
    if (type.includes(key)) { profile = p; break; }
  }
  return {
    ...issue,
    metrics:   buildMetrics(seed, profile[0], profile[1], profile[2], profile[3]),
    podHealth: buildPodHealth(seed, 85 - idx * 5, 28 + idx),
    workflow:  buildWorkflow(issue, seed),
  };
}

// ─── Status config ────────────────────────────────────────
const STATUS_CFG: Record<string, { dot: string; badge: string }> = {
  'Critical':        { dot: 'bg-error animate-pulse',  badge: 'bg-error/10 text-error border-error/20' },
  'Action Required': { dot: 'bg-error',                badge: 'bg-error/10 text-error border-error/20' },
  'Degraded':        { dot: 'bg-tertiary',             badge: 'bg-tertiary/10 text-tertiary border-tertiary/20' },
  'Monitoring':      { dot: 'bg-secondary',            badge: 'bg-secondary/10 text-secondary border-secondary/20' },
  'Resolved':        { dot: 'bg-outline',              badge: 'bg-outline/10 text-outline border-outline/20' },
};
function getStatus(i: Issue) { return i.status || i.severity || i.state || 'Open'; }
function getCfg(s: string) { return STATUS_CFG[s] || { dot: 'bg-primary', badge: 'bg-primary/10 text-primary border-primary/20' }; }

// ─── Live Streaming SVG Area Chart ───────────────────────
function LiveAreaChart({ data, color, gradId, label }: { data: MetricPoint[]; color: string; gradId: string; label: string }) {
  const W = 1000, H = 180;
  const toX = (i: number) => (i / Math.max(data.length - 1, 1)) * W;
  const toY = (v: number) => H - (v / 100) * H;
  const pts  = data.map((d, i) => `${toX(i).toFixed(1)},${toY(d.v).toFixed(1)}`).join(' ');
  const area = `0,${H} ${pts} ${W},${H}`;
  const cur  = data[data.length - 1]?.v ?? 0;
  const peak = Math.max(...data.map(d => d.v));
  const tickEvery = Math.floor(data.length / 6) || 1;
  const ticks = data.filter((_, i) => i % tickEvery === 0).slice(0, 7);

  const isWarning = cur > 75;
  const isCritical = cur > 90;
  const dotColor = isCritical ? '#ff6e84' : isWarning ? '#ff937b' : color;

  return (
    <div className="flex flex-col gap-1">
      {/* Header */}
      <div className="flex justify-between items-baseline">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">{label}</span>
          <span className="flex h-1.5 w-1.5 rounded-full bg-secondary animate-pulse" />
          <span className="text-[9px] text-secondary font-mono uppercase">Live</span>
        </div>
        <div className="flex items-baseline gap-3">
          <span className="text-[10px] text-on-surface-variant">
            Peak <span className="font-mono font-bold" style={{ color }}>{peak.toFixed(0)}%</span>
          </span>
          <span className="font-headline font-black text-lg" style={{ color: dotColor }}>
            {cur.toFixed(0)}<span className="text-xs font-normal text-on-surface-variant ml-0.5">%</span>
          </span>
        </div>
      </div>

      {/* Chart */}
      <div className="relative h-24 w-full">
        {[75, 50, 25].map(v => (
          <div key={v} className="absolute w-full flex items-center" style={{ top: `${100 - v}%` }}>
            <span className="text-[8px] font-mono text-on-surface-variant/30 w-5 text-right pr-1">{v}</span>
            <div className={`flex-1 border-t ${v === 75 ? 'border-dashed border-error/20' : 'border-outline-variant/10'}`} />
          </div>
        ))}
        <svg className="absolute inset-0 w-full h-full pl-5 box-border" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
          <defs>
            <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%"   stopColor={dotColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={dotColor} stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points={area} fill={`url(#${gradId})`} />
          <polyline points={pts} fill="none" stroke={dotColor} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={toX(data.length - 1)} cy={toY(cur)} r="5" fill={dotColor} />
          {/* Warning threshold line at 75% */}
          <line x1="0" x2={W} y1={toY(75)} y2={toY(75)} stroke="#ff937b" strokeWidth="1" strokeDasharray="4 4" strokeOpacity="0.3" />
        </svg>
      </div>

      {/* X-axis ticks */}
      <div className="flex justify-between pl-5 text-[8px] font-mono text-on-surface-variant/40">
        {ticks.map((d, i) => <span key={i}>{d.t}</span>)}
      </div>

      {/* Threshold indicator */}
      {isWarning && (
        <div className={`text-[9px] font-bold px-2 py-0.5 rounded inline-flex items-center gap-1 w-fit ${isCritical ? 'text-error bg-error/10' : 'text-tertiary bg-tertiary/10'}`}>
          <span className="material-symbols-outlined text-[10px]">warning</span>
          {isCritical ? 'CRITICAL: Above 90%' : 'WARNING: Above 75%'}
        </div>
      )}
    </div>
  );
}

// ─── Pod Health Heatmap ───────────────────────────────────
const DOW = ['M','T','W','T','F','S','S'];
const WEEKS = 5;

function healthFill(h: number): string {
  if (h >= 90) return '#69f6b8';
  if (h >= 70) return '#58e7ab';
  if (h >= 50) return '#ff937b';
  if (h >= 30) return '#ff7354';
  return '#ff6e84';
}

function PodHealthMatrix({ issues }: { issues: Issue[] }) {
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);

  return (
    <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/10">
      <div className="flex justify-between items-start mb-5">
        <div>
          <h3 className="font-headline text-sm font-bold text-on-surface">Pod Health Matrix</h3>
          <p className="text-[10px] text-on-surface-variant mt-0.5">35-day view — one column group per service</p>
        </div>
        <div className="flex items-center gap-1.5 text-[9px] text-on-surface-variant">
          <span>Unhealthy</span>
          {[8, 30, 55, 75, 92].map(v => (
            <div key={v} className="w-3 h-3 rounded-sm" style={{ backgroundColor: healthFill(v) }} />
          ))}
          <span>Healthy</span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="flex gap-3 min-w-max">
          {/* Day-of-week column */}
          <div className="flex flex-col gap-0.5 pt-8 shrink-0">
            {DOW.map((d, i) => (
              <div key={i} className="text-[9px] font-mono text-on-surface-variant h-3.5 flex items-center pr-1">{d}</div>
            ))}
          </div>

          {/* One group of columns per pod */}
          {issues.map((issue, idx) => {
            const label = (issue.targetRepo || issue.service || `pod-${idx+1}`).slice(0, 14);
            const days  = issue.podHealth ?? [];
            return (
              <div key={idx} className="flex flex-col gap-0.5">
                {/* Label */}
                <div className="text-[9px] font-mono text-on-surface-variant text-center mb-1 leading-none" style={{ maxWidth: WEEKS * 16 + 'px' }}>
                  {label}
                </div>
                {/* 7 rows × WEEKS cols */}
                {DOW.map((_, dayIdx) => (
                  <div key={dayIdx} className="flex gap-0.5">
                    {Array.from({ length: WEEKS }, (__, wk) => {
                      const pos   = wk * 7 + dayIdx;
                      const entry = days[pos];
                      if (!entry) return <div key={wk} className="w-3.5 h-3.5 rounded-sm bg-surface-container-highest/20" />;
                      return (
                        <div
                          key={wk}
                          className="w-3.5 h-3.5 rounded-sm hover:scale-125 transition-transform cursor-default"
                          style={{ backgroundColor: healthFill(entry.health) }}
                          onMouseEnter={e => {
                            const r = (e.target as HTMLElement).getBoundingClientRect();
                            setTip({ text: `${label} · ${entry.date} · ${entry.health.toFixed(0)}% healthy`, x: r.left + 8, y: r.top - 26 });
                          }}
                          onMouseLeave={() => setTip(null)}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {tip && (
        <div
          className="fixed z-50 px-2 py-1 bg-surface-container-highest border border-outline-variant/20 rounded text-[10px] text-on-surface font-mono pointer-events-none whitespace-nowrap"
          style={{ left: tip.x, top: tip.y }}
        >
          {tip.text}
        </div>
      )}
    </div>
  );
}

// ─── Workflow Timeline ────────────────────────────────────
function WorkflowTimeline({ steps }: { steps: WorkflowStep[] }) {
  return (
    <section>
      <h3 className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant mb-4">Workflow Timeline</h3>
      <div className="relative">
        <div className="absolute left-[15px] top-3 bottom-3 w-px bg-outline-variant/20" />
        <div className="space-y-0">
          {steps.map((step, i) => (
            <div key={i} className="relative flex gap-4 pb-5">
              {/* Circle */}
              <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 shrink-0 ${
                step.status === 'active'  ? 'bg-primary/10 border-primary shadow-[0_0_10px_rgba(149,170,255,0.4)]' :
                step.status === 'done'   ? 'bg-secondary-container border-secondary' :
                                           'bg-surface-container-high border-outline-variant'
              }`}>
                <span className={`material-symbols-outlined text-sm ${
                  step.status === 'active'  ? 'text-primary animate-pulse' :
                  step.status === 'done'   ? 'text-secondary' : 'text-outline'
                }`}>
                  {step.status === 'done' ? 'check_circle' : step.status === 'active' ? 'settings' : 'radio_button_unchecked'}
                </span>
              </div>

              {/* Content */}
              <div className="flex-1 pt-1 min-w-0">
                <div className="flex justify-between items-center gap-2 mb-0.5">
                  <span className={`text-xs font-semibold ${
                    step.status === 'active' ? 'text-primary' :
                    step.status === 'pending' ? 'text-outline' : 'text-on-surface'
                  }`}>{step.label}</span>
                  <span className={`text-[10px] font-mono shrink-0 ${
                    step.status === 'active' ? 'text-primary' : 'text-outline-variant'
                  }`}>{step.time}</span>
                </div>
                {step.status === 'active' && (
                  <div className="h-1 bg-surface-container-high rounded-full overflow-hidden mb-1.5">
                    <div className="h-full bg-primary w-[65%] rounded-full" />
                  </div>
                )}
                <p className={`text-[11px] leading-relaxed ${
                  step.status === 'pending' ? 'text-outline italic' : 'text-on-surface-variant'
                }`}>{step.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── AI RCA Tab ───────────────────────────────────────────
function AIInsightTab({ issue }: { issue: Issue }) {
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [displayedText, setDisplayedText] = useState('');
  const [fullRca, setFullRca] = useState('');
  const [model, setModel] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const generate = useCallback(async () => {
    setState('loading');
    setDisplayedText('');
    setFullRca('');
    try {
      const res = await fetch('/api/generate-rca', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anomalyType: issue.anomalyType || issue.type || 'Unknown',
          service: issue.targetRepo || issue.service || 'unknown-svc',
          incidentId: issue.id || issue._id,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error('Failed');
      setFullRca(json.rca);
      setModel(json.model);
      setState('done');
    } catch {
      setState('error');
    }
  }, [issue]);

  // Typewriter effect
  useEffect(() => {
    if (state !== 'done' || !fullRca) return;
    let i = 0;
    const tick = () => {
      i += 4; // chars per frame
      setDisplayedText(fullRca.slice(0, i));
      if (i < fullRca.length) {
        timerRef.current = setTimeout(tick, 8);
      }
    };
    timerRef.current = setTimeout(tick, 8);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [state, fullRca]);

  // Auto-trigger on mount
  useEffect(() => { generate(); }, [generate]);

  if (state === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <div className="relative">
          <div className="w-12 h-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          <span className="absolute inset-0 flex items-center justify-center material-symbols-outlined text-primary text-sm">
            psychology
          </span>
        </div>
        <div className="text-center">
          <p className="text-xs font-semibold text-on-surface">Analyzing incident telemetry…</p>
          <p className="text-[10px] text-on-surface-variant mt-1">AI is correlating logs, metrics and historical patterns</p>
        </div>
        <div className="flex gap-1">
          {[0,1,2].map(i => (
            <span key={i} className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i*150}ms` }} />
          ))}
        </div>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <span className="material-symbols-outlined text-error text-3xl">error</span>
        <p className="text-xs text-on-surface-variant">RCA generation failed.</p>
        <button onClick={generate} className="text-xs font-bold text-primary hover:underline">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header badge */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/20 rounded-lg">
          <span className="material-symbols-outlined text-primary text-sm">psychology</span>
          <span className="text-[10px] font-bold text-primary uppercase tracking-wider">AI Root Cause Analysis</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-mono text-on-surface-variant">{model}</span>
          <button onClick={generate} className="w-6 h-6 rounded flex items-center justify-center hover:bg-surface-container-high transition-colors" title="Regenerate">
            <span className="material-symbols-outlined text-[14px] text-on-surface-variant">refresh</span>
          </button>
        </div>
      </div>

      {/* RCA Body - markdown-like rendering */}
      <div className="bg-surface-container rounded-xl border border-outline-variant/10 p-4 text-[11px] leading-relaxed text-on-surface-variant overflow-y-auto max-h-[60vh] custom-scrollbar">
        {displayedText.split('\n').map((line, i) => {
          if (line.startsWith('## ')) return <h2 key={i} className="text-sm font-bold text-on-surface mt-3 mb-2 first:mt-0">{line.slice(3)}</h2>;
          if (line.startsWith('**') && line.endsWith('**')) return <p key={i} className="font-bold text-on-surface mt-2">{line.slice(2, -2)}</p>;
          if (line.startsWith('- ✅')) return <div key={i} className="flex gap-2 my-0.5"><span className="text-secondary shrink-0">✅</span><span>{line.slice(4)}</span></div>;
          if (line.startsWith('- 🔁')) return <div key={i} className="flex gap-2 my-0.5"><span className="text-tertiary shrink-0">🔁</span><span>{line.slice(4)}</span></div>;
          if (line.startsWith('- ')) return <div key={i} className="flex gap-2 my-0.5"><span className="text-on-surface-variant/50 shrink-0">•</span><span>{line.slice(2)}</span></div>;
          if (line.startsWith('**AI Confidence Score')) {
            const score = line.match(/(\d+%)/)?.[1] || '';
            const pct = parseInt(score);
            const barColor = pct >= 90 ? 'bg-secondary' : pct >= 70 ? 'bg-primary' : 'bg-tertiary';
            return (
              <div key={i} className="mt-4 p-3 bg-surface-container-high rounded-lg border border-outline-variant/10">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-[10px] font-bold text-on-surface uppercase tracking-widest">AI Confidence</span>
                  <span className="text-sm font-black font-headline text-on-surface">{score}</span>
                </div>
                <div className="h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                  <div className={`h-full ${barColor} rounded-full transition-all`} style={{ width: score }} />
                </div>
                <p className="text-[10px] text-on-surface-variant mt-1.5">{line.split('—')[1]?.trim()}</p>
              </div>
            );
          }
          if (line === '') return <div key={i} className="h-2" />;
          return <p key={i}>{line}</p>;
        })}
        {/* Blinking cursor while typing */}
        {displayedText.length < fullRca.length && (
          <span className="inline-block w-0.5 h-3 bg-primary animate-pulse ml-0.5 align-text-bottom" />
        )}
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────
const DEMO_ISSUES: Issue[] = [
  { _id:'1', id:'#INC-8921', targetRepo:'core-api-v2',       anomalyType:'OOM Killer',    status:'Critical',        description:'Sudden spike in heap memory usage on node us-east-1a leading to OOM kill.',         reportedBy:'auto-monitor', createdAt:'2024-11-24 08:42' },
  { _id:'2', id:'#INC-8922', targetRepo:'auth-gateway',      anomalyType:'Scale Down',    status:'Monitoring',      description:'Automated downscaling of idle auth worker nodes triggered by low traffic.',          reportedBy:'scheduler',    createdAt:'2024-11-24 08:35' },
  { _id:'3', id:'#INC-8923', targetRepo:'payment-svc',       anomalyType:'Latency',       status:'Degraded',        description:'Slow response times on POST /v1/checkout. P99 latency exceeded 800ms.',              reportedBy:'synthetics',   createdAt:'2024-11-24 07:58' },
  { _id:'4', id:'#INC-8924', targetRepo:'db-cluster-master', anomalyType:'SQL Injection',  status:'Action Required', description:'High volume of anomalous SQL patterns detected on postgres-main. Possible attack.',  reportedBy:'waf-scanner',  createdAt:'2024-11-24 07:20' },
  { _id:'5', id:'#INC-8920', targetRepo:'cdn-edge-01',       anomalyType:'Cache Miss',    status:'Resolved',        description:'Cache miss rate spiked to 94%. CDN config refreshed and validated successfully.',    reportedBy:'auto-monitor', createdAt:'2024-11-23 22:10' },
];

const ALL_TABS = ['All', 'Critical', 'Action Required', 'Degraded', 'Monitoring', 'Resolved'] as const;
const FIELD_SKIP = new Set(['_id','__v','metrics','workflow','podHealth']);

// ─── Live streaming hook (From MongoDB) ────────────────────
function useLiveMetrics(base: { cpu: MetricPoint[]; memory: MetricPoint[] } | undefined) {
  const [metrics, setMetrics] = useState(base);

  useEffect(() => {
    // If base hasn't been set, initialize it gracefully 
    if (!metrics && base) setMetrics(base);

    const pullMetrics = async () => {
      try {
        const res = await fetch('/api/metrics');
        const json = await res.json();
        if (json.success && json.data && json.data.length > 0) {
          // Map DB logs to our generic chart structure
          const cpuPoints: MetricPoint[] = [];
          const memPoints: MetricPoint[] = [];
          
          json.data.forEach((log: any) => {
            // Attempt to derive time
            const d = log.timestamp ? new Date(log.timestamp) : new Date(log.time || log.createdAt || new Date());
            const label = `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`;
            
            // Normalize CPU
            const cpuV = typeof log.cpu === 'number' ? log.cpu : parseFloat(log.cpu) || 0;
            // Normalize RAM/Memory
            const memV = typeof log.ram === 'number' ? log.ram : typeof log.memory === 'number' ? log.memory : parseFloat(log.ram || log.memory) || 0;
            
            cpuPoints.push({ t: label, v: Math.max(0, Math.min(100, cpuV)) });
            memPoints.push({ t: label, v: Math.max(0, Math.min(100, memV)) });
          });

          // Ensure we have exactly 48 points on screen if possible, padded if necessary
          setMetrics(prev => {
             // If DB didn't return enough data to fill the screen, pad with our old existing generated base data to keep the chart full looking
             const oldCpu = prev ? prev.cpu : [];
             const oldMem = prev ? prev.memory : [];
             const finalCpu = [...oldCpu, ...cpuPoints].slice(-48);
             const finalMem = [...oldMem, ...memPoints].slice(-48);
             return { cpu: finalCpu, memory: finalMem };
          });
        } else {
             // Fallback simulated jitter if DB is empty or schema mismatched
             setMetrics(prev => {
                if (!prev) return undefined;
                const lastCpu = prev.cpu[prev.cpu.length - 1]?.v ?? 50;
                const lastMem = prev.memory[prev.memory.length - 1]?.v ?? 50;
                const now = new Date();
                const label = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
                const newCpu = Math.max(0, Math.min(100, lastCpu + (Math.random() * 10 - 5)));
                const newMem = Math.max(0, Math.min(100, lastMem + (Math.random() * 8 - 4)));
                return {
                  cpu: [...prev.cpu.slice(1), { t: label, v: newCpu }],
                  memory: [...prev.memory.slice(1), { t: label, v: newMem }],
                };
             });
        }
      } catch (err) {
        // Fallback to jitter if API entirely fails
        setMetrics(prev => {
          if (!prev) return undefined;
          const lastCpu = prev.cpu[prev.cpu.length - 1]?.v ?? 50;
          const lastMem = prev.memory[prev.memory.length - 1]?.v ?? 50;
          const now = new Date();
          const label = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
          const newCpu = Math.max(0, Math.min(100, lastCpu + (Math.random() * 10 - 5)));
          const newMem = Math.max(0, Math.min(100, lastMem + (Math.random() * 8 - 4)));
          return {
            cpu: [...prev.cpu.slice(1), { t: label, v: newCpu }],
            memory: [...prev.memory.slice(1), { t: label, v: newMem }],
          };
       });
      }
    };
    
    pullMetrics(); // Perform immediate initial fetch
    const interval = setInterval(pullMetrics, 5000); // Check DB every 5 seconds

    return () => clearInterval(interval);
  }, [base]);

  return metrics;
}

export default function DashboardClient({ initialIssues }: { initialIssues: Issue[] }) {
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [activeTab,     setActiveTab]     = useState<string>('All');
  const [search,        setSearch]        = useState('');
  const [detailTab,     setDetailTab]     = useState<'workflow' | 'metrics' | 'ai' | 'fields'>('workflow');
  const [liveIssues,    setLiveIssues]    = useState<Issue[]>([]);
  const [dbStatus,      setDbStatus]      = useState<'checking' | 'live' | 'demo' | 'error'>('checking');
  const [lastRefresh,   setLastRefresh]   = useState<string>('');

  // Enrich with synthetic k8s data
  const allIssues = useMemo(() => {
    const src = liveIssues.length ? liveIssues : (initialIssues?.length ? initialIssues : DEMO_ISSUES);
    return src.map(enrichIssue);
  }, [liveIssues, initialIssues]);

  // Live metrics for the dashboard-level aggregate charts
  const repIssue = useMemo(() => allIssues.find(i => getStatus(i) !== 'Resolved') || allIssues[0], [allIssues]);
  const liveMetrics = useLiveMetrics(repIssue?.metrics);

  // Poll MongoDB via API route every 15s
  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch('/api/issues');
        const json = await res.json();
        if (json.success && json.data?.length) {
          setLiveIssues(json.data);
          setDbStatus('live');
        } else {
          setDbStatus(initialIssues?.length ? 'live' : 'demo');
        }
        setLastRefresh(new Date().toLocaleTimeString());
      } catch {
        setDbStatus(initialIssues?.length ? 'live' : 'error');
      }
    };
    poll();
    const id = setInterval(poll, 15000);
    return () => clearInterval(id);
  }, [initialIssues]);

  // Summary counts & MTTR
  const counts = useMemo(() => {
    let totalMs = 0;
    let resolvedCnt = 0;

    allIssues.forEach(i => {
      if (getStatus(i) === 'Resolved') {
        const resolvedAt = new Date(i.resolved_at || i.updated_at || Date.now()).getTime();
        const createdAt = new Date(i.created_at || i.createdAt || Date.now()).getTime();
        const ms = resolvedAt - createdAt;
        if (ms > 0) {
          totalMs += ms;
          resolvedCnt++;
        }
      }
    });

    const avgMs = resolvedCnt > 0 ? totalMs / Math.max(1, resolvedCnt) : 0;
    const mttrMin = Math.floor(avgMs / 60000);
    const mttrSec = Math.floor((avgMs % 60000) / 1000);
    const mttrDisp = avgMs > 0 ? `${mttrMin}m ${mttrSec}s` : '—';

    return {
      total:    allIssues.length,
      open:     allIssues.filter(i => getStatus(i) !== 'Resolved').length,
      critical: allIssues.filter(i => ['Critical','Action Required'].includes(getStatus(i))).length,
      resolved: allIssues.filter(i => getStatus(i) === 'Resolved').length,
      mttr:     mttrDisp,
    };
  }, [allIssues]);

  // Filtered rows
  const filtered = useMemo(() => allIssues.filter(issue => {
    const st = getStatus(issue);
    if (activeTab !== 'All' && st !== activeTab) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        String(issue.id || issue._id || '').toLowerCase().includes(q) ||
        String(issue.targetRepo || issue.service || '').toLowerCase().includes(q) ||
        String(issue.anomalyType || issue.type || '').toLowerCase().includes(q) ||
        String(issue.description || '').toLowerCase().includes(q) ||
        st.toLowerCase().includes(q)
      );
    }
    return true;
  }), [allIssues, activeTab, search]);

  const incId = (i: Issue) => i.id || '#' + String(i._id).slice(-6).toUpperCase();

  return (
    <>
      <div className="p-6 space-y-5">

        {/* ── DB Status Banner ─────────────────────────── */}
        <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-[10px] font-mono ${
          dbStatus === 'live'     ? 'bg-secondary/5 border-secondary/20 text-secondary' :
          dbStatus === 'demo'     ? 'bg-primary/5 border-primary/20 text-primary' :
          dbStatus === 'error'    ? 'bg-error/5 border-error/20 text-error' :
                                    'bg-surface-container-high border-outline-variant/10 text-on-surface-variant'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
            dbStatus === 'live' ? 'bg-secondary animate-pulse' :
            dbStatus === 'demo' ? 'bg-primary' :
            dbStatus === 'error' ? 'bg-error' : 'bg-outline-variant animate-pulse'
          }`} />
          {dbStatus === 'live'     && `● MongoDB · cummins.issues · ${allIssues.length} records · refreshed ${lastRefresh}`}
          {dbStatus === 'demo'     && '● Demo mode — MongoDB returned no records; using sample data'}
          {dbStatus === 'error'    && '● MongoDB unreachable — showing demo data'}
          {dbStatus === 'checking' && '● Connecting to MongoDB cummins cluster…'}
        </div>

        {/* ── Summary cards ──────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label:'Total Issues', value:counts.total,    color:'text-on-surface', icon:'list_alt',              bg:'bg-surface-container-high' },
            { label:'Open',         value:counts.open,     color:'text-primary',    icon:'radio_button_checked',  bg:'bg-primary/5' },
            { label:'Critical',     value:counts.critical, color:'text-error',      icon:'crisis_alert',          bg:'bg-error/5' },
            { label:'Resolved',     value:counts.resolved, color:'text-secondary',  icon:'check_circle',          bg:'bg-secondary/5' },
            { label:'Avg MTTR',     value:counts.mttr,     color:'text-secondary',  icon:'timer',                 bg:'bg-surface-container-lowest border border-outline-variant/20' },
          ].map(s => (
            <div key={s.label} className={`${s.bg} rounded-xl p-4 border border-outline-variant/10 flex items-center gap-4`}>
              <span className={`material-symbols-outlined text-2xl ${s.color}`}>{s.icon}</span>
              <div>
                <div className={`text-xl font-headline font-black ${s.color}`}>{s.value}</div>
                <div className="text-[10px] text-on-surface-variant font-bold uppercase tracking-widest">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Live CPU + Memory Charts ──────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {liveMetrics && (
            <>
              <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/10">
                <LiveAreaChart data={liveMetrics.cpu}    color="#95aaff" gradId="grad-cpu" label="Cluster CPU Usage (Live)" />
              </div>
              <div className="bg-surface-container-low rounded-xl p-5 border border-outline-variant/10">
                <LiveAreaChart data={liveMetrics.memory} color="#ff7354" gradId="grad-mem" label="Cluster Memory Usage (Live)" />
              </div>
            </>
          )}
        </div>

        {/* ── Pod Health Heatmap ───────────────────── */}
        <PodHealthMatrix issues={allIssues} />

        {/* ── Search + Filter tabs ─────────────────── */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <div className="relative w-full sm:w-72">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-sm">search</span>
            <input
              type="text"
              placeholder="Search by ID, repo, type…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-surface-container pl-9 pr-4 py-2 text-xs text-on-surface rounded-lg border border-outline-variant/20 focus:ring-1 focus:ring-primary/40 outline-none placeholder:text-on-surface-variant"
            />
          </div>
          <div className="flex items-center gap-1 bg-surface-container-high p-1 rounded-lg flex-wrap">
            {ALL_TABS.map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all ${
                  activeTab === tab ? 'bg-primary text-on-primary-fixed shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab}
                {tab !== 'All' && (
                  <span className="ml-1 opacity-60">
                    {allIssues.filter(i => getStatus(i) === tab).length}
                  </span>
                )}
              </button>
            ))}
          </div>
          <span className="ml-auto text-[11px] text-on-surface-variant shrink-0">{filtered.length} issue{filtered.length !== 1 ? 's' : ''}</span>
        </div>

        {/* ── Incident Table ───────────────────────── */}
        <div className="bg-surface-container-low rounded-xl border border-outline-variant/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant bg-surface-container-high/40 border-b border-outline-variant/10">
                  <th className="px-5 py-3">ID</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Anomaly Type</th>
                  <th className="px-5 py-3">Target / Repo</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Reported At</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/5">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-2 text-on-surface-variant">
                        <span className="material-symbols-outlined text-4xl opacity-30">search_off</span>
                        <p className="text-sm">No issues match your filter</p>
                      </div>
                    </td>
                  </tr>
                ) : filtered.map((issue, idx) => {
                  const st  = getStatus(issue);
                  const cfg = getCfg(st);
                  return (
                    <tr
                      key={idx}
                      className="hover:bg-surface-container-high/30 transition-colors group cursor-pointer"
                      onClick={() => { setSelectedIssue(issue); setDetailTab('workflow'); }}
                    >
                      <td className="px-5 py-3.5 font-mono text-xs text-primary font-medium whitespace-nowrap">{incId(issue)}</td>
                      <td className="px-5 py-3.5">
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wide ${cfg.badge}`}>
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
                          {st}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="px-2 py-0.5 rounded bg-surface-container-highest text-on-surface-variant text-[10px] font-semibold">
                          {issue.anomalyType || issue.type || '—'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-on-surface">{issue.targetRepo || issue.service || '—'}</td>
                      <td className="px-5 py-3.5 text-xs text-on-surface-variant max-w-sm">
                        <p className="truncate">{issue.description || '—'}</p>
                      </td>
                      <td className="px-5 py-3.5 text-[11px] text-on-surface-variant font-mono whitespace-nowrap">
                        {issue.createdAt || issue.timestamp || '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <button className="opacity-0 group-hover:opacity-100 transition-opacity text-primary text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                          Details <span className="material-symbols-outlined text-[12px]">arrow_forward</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-outline-variant/10 text-[10px] text-on-surface-variant font-mono flex items-center gap-3">
            <span>{filtered.length} of {allIssues.length} issues</span>
            {dbStatus === 'live' && <span className="text-secondary">● Live · refreshes every 15s</span>}
          </div>
        </div>
      </div>

      {/* ── Slide-over ─────────────────────────────── */}
      {selectedIssue && (
        <>
          <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-40" onClick={() => setSelectedIssue(null)} />
          <div className="fixed right-0 top-0 h-screen w-full max-w-[520px] bg-surface-container-low z-50 flex flex-col shadow-2xl shadow-black border-l border-outline-variant/10">

            {/* Header */}
            <div className="p-5 border-b border-outline-variant/10 flex justify-between items-start gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="font-headline text-xl font-black text-on-surface">{incId(selectedIssue)}</span>
                  {(() => {
                    const st  = getStatus(selectedIssue);
                    const cfg = getCfg(st);
                    return (
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wide ${cfg.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                        {st}
                      </span>
                    );
                  })()}
                </div>
                <p className="text-xs text-on-surface-variant">
                  {selectedIssue.anomalyType || '—'} &bull; {selectedIssue.targetRepo || selectedIssue.service || '—'}
                </p>
              </div>
              <button className="p-1.5 hover:bg-surface-container-high rounded-lg transition-colors shrink-0" onClick={() => setSelectedIssue(null)}>
                <span className="material-symbols-outlined text-on-surface-variant text-lg">close</span>
              </button>
            </div>

            {/* Sub-tabs */}
            <div className="flex border-b border-outline-variant/10 bg-surface-container/30 shrink-0">
              {([
                ['workflow', 'Timeline'],
                ['metrics',  'CPU / Memory'],
                ['ai',       'AI Insights'],
                ['fields',   'All Fields'],
              ] as const).map(([key, lbl]) => (
                <button
                  key={key}
                  onClick={() => setDetailTab(key)}
                  className={`flex-1 py-2.5 text-[10px] font-bold uppercase tracking-widest transition-colors border-b-2 ${
                    detailTab === key
                      ? 'text-primary border-primary'
                      : 'text-on-surface-variant border-transparent hover:text-on-surface'
                  }`}
                >
                  {key === 'ai' && <span className="material-symbols-outlined text-[11px] mr-0.5 align-text-top">psychology</span>}
                  {lbl}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-5 space-y-5">

              {/* ── Workflow tab ── */}
              {detailTab === 'workflow' && (
                <>
                  {selectedIssue.description && (
                    <div className="bg-surface-container p-3 rounded-lg border border-outline-variant/10 text-xs text-on-surface leading-relaxed">
                      {selectedIssue.description}
                    </div>
                  )}
                  <WorkflowTimeline steps={selectedIssue.workflow ?? []} />
                </>
              )}

              {/* ── Metrics tab (live for selected issue) ── */}
              {detailTab === 'metrics' && selectedIssue.metrics && (
                <IssueMetricsTab issue={selectedIssue} />
              )}

              {/* ── AI Insights tab ── */}
              {detailTab === 'ai' && (
                <AIInsightTab key={String(selectedIssue._id || selectedIssue.id)} issue={selectedIssue} />
              )}

              {/* ── All fields tab ── */}
              {detailTab === 'fields' && (
                <div className="rounded-lg border border-outline-variant/10 overflow-hidden divide-y divide-outline-variant/5">
                  {Object.entries(selectedIssue)
                    .filter(([k]) => !FIELD_SKIP.has(k))
                    .map(([k, v]) => (
                      <div key={k} className="flex items-start gap-4 px-4 py-3 hover:bg-surface-container-high/20 transition-colors">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant w-28 shrink-0 pt-0.5">
                          {k.replace(/([A-Z])/g,' $1').replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase()).trim()}
                        </span>
                        <span className="text-xs text-on-surface font-mono break-all">
                          {typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—')}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-outline-variant/10 bg-surface-container/60 text-[10px] text-on-surface-variant font-mono flex items-center gap-2">
              <span className="material-symbols-outlined text-xs text-secondary">fiber_manual_record</span>
              MongoDB · cummins.issues · {String(selectedIssue._id || selectedIssue.id)}
            </div>
          </div>
        </>
      )}
    </>
  );
}

// ─── Per-issue live metrics (for slide-over) ──────────────
function IssueMetricsTab({ issue }: { issue: Issue }) {
  const liveMetrics = useLiveMetrics(issue.metrics);
  if (!liveMetrics) return null;
  return (
    <div className="space-y-6">
      <div className="bg-surface-container p-4 rounded-xl border border-outline-variant/10">
        <LiveAreaChart data={liveMetrics.cpu}    color="#95aaff" gradId="slide-cpu" label={`CPU — ${issue.targetRepo || 'pod'}`} />
      </div>
      <div className="bg-surface-container p-4 rounded-xl border border-outline-variant/10">
        <LiveAreaChart data={liveMetrics.memory} color="#ff7354" gradId="slide-mem" label={`Memory — ${issue.targetRepo || 'pod'}`} />
      </div>
    </div>
  );
}
