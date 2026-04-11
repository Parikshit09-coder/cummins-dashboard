'use client';

import React, { useState, useEffect } from 'react';

const LOG_ENTRIES = [
  { time: '2023-11-24 14:22:11.004', level: 'ERROR', service: 'auth-api', message: 'Connection refused to redis-cluster:6379 after 3 retries.', tag: 'timeout=5000ms' },
  { time: '2023-11-24 14:22:10.982', level: 'WARN', service: 'gateway', message: 'High latency detected on /v1/auth/token. p99: 420ms.' },
  { time: '2023-11-24 14:22:10.411', level: 'ERROR', service: 'ingest', message: 'Uncaught Exception in worker-04. System halted.', stacktrace: `{\n  "stacktrace": "Error: Access Denied\\n    at Security.check (auth.js:42:11)\\n    at Request.handle (api.js:12:3)",\n  "context": {\n    "requestId": "req-99x-ff2",\n    "user_id": "u-4912"\n  }\n}` },
  { time: '2023-11-24 14:22:09.112', level: 'WARN', service: 'billing', message: 'Credit card validation failed for customer C-902. Status: declined.' },
  { time: '2023-11-24 14:22:08.551', level: 'ERROR', service: 'ingest', message: 'Kafka partition lag critical: >1,000,000 messages.' },
  { time: '2023-11-24 14:22:06.200', level: 'INFO', service: 'api', message: 'User u-4490 authenticated successfully via OAuth2.' },
  { time: '2023-11-24 14:22:04.887', level: 'INFO', service: 'api', message: 'Deployment prod-v2.4.1 rolled out to 80% of nodes.' },
  { time: '2023-11-24 14:22:03.001', level: 'WARN', service: 'auth-api', message: 'Rate limit threshold reached for IP 10.0.42.11. Throttling applied.' },
];

const LEVEL_STYLES: Record<string, string> = {
  ERROR: 'text-error border-error',
  WARN: 'text-tertiary border-tertiary',
  INFO: 'text-primary border-primary',
  DEBUG: 'text-on-surface-variant border-outline-variant',
};

export default function LogsPage() {
  const [filter, setFilter] = useState('');
  const [levels, setLevels] = useState({ ERROR: true, WARN: true, INFO: false, DEBUG: false });
  const [logs, setLogs] = useState<any[]>(LOG_ENTRIES);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await fetch('/api/logs');
        const json = await res.json();
        if (json.success && json.data && json.data.length > 0) {
          // Merge incoming logs with the *previously loaded* logs (prev) to accumulate them
          setLogs(prev => {
            const merged = [...json.data, ...prev];
            // Remove exact duplicates by message + time
            const unique = merged.filter((v, i, a) => a.findIndex(t => (t.message === v.message && t.time === v.time)) === i);
            // Limit to 200 items so browser doesn't freeze over time
            return unique.slice(0, 200);
          });
        }
      } catch (err) {
        console.error('Error polling live logs:', err);
      }
    };
    
    fetchLogs();
    const interval = setInterval(fetchLogs, 5000);
    return () => clearInterval(interval);
  }, []);

  const toggleLevel = (level: string) => {
    setLevels(prev => ({ ...prev, [level]: !prev[level as keyof typeof prev] }));
  };

  const filtered = logs.filter(e => {
    if (!levels[e.level as keyof typeof levels]) return false;
    if (filter && !e.message.toLowerCase().includes(filter.toLowerCase()) && !e.service.toLowerCase().includes(filter.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Search & Filters Bar */}
      <div className="bg-surface-container-low px-6 py-4 flex flex-col md:flex-row items-start md:items-center gap-4 border-b border-outline-variant/10">
        <div className="flex-1 relative group w-full">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
            <span className="material-symbols-outlined text-primary text-xl">terminal</span>
          </div>
          <input
            className="w-full bg-surface-container-lowest border-none focus:ring-1 focus:ring-primary/40 rounded-lg pl-12 pr-4 py-3 font-mono text-sm text-on-surface placeholder:text-on-surface-variant outline-none"
            placeholder="Filter logs by service, message… (Regex supported)"
            value={filter}
            onChange={e => setFilter(e.target.value)}
          />
          <div className="absolute inset-y-0 right-4 flex items-center gap-2">
            <span className="text-[10px] font-mono text-on-surface-variant bg-surface-container-high px-2 py-0.5 rounded border border-outline-variant/20 uppercase">Regex</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button className="flex items-center gap-2 bg-surface-container-high px-4 py-3 rounded-lg text-xs font-semibold hover:bg-surface-container-highest transition-all">
            <span className="material-symbols-outlined text-sm">calendar_today</span>
            Last 15m
          </button>
          <button className="flex items-center gap-2 bg-primary/10 border border-primary/20 text-primary px-4 py-2.5 rounded-lg text-xs font-bold hover:bg-primary/20 transition-all">
            <span className="material-symbols-outlined text-sm">live_tv</span>
            Live Tail
          </button>
        </div>
      </div>

      {/* Log Volume Histogram */}
      <div className="px-6 py-4 bg-surface-container-low border-b border-outline-variant/10">
        <div className="flex justify-between items-end mb-2">
          <h3 className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant">Log Volume (Events/s)</h3>
          <div className="flex gap-4">
            {['ERROR', 'WARN', 'INFO'].map(l => (
              <div key={l} className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${l === 'ERROR' ? 'bg-error' : l === 'WARN' ? 'bg-tertiary' : 'bg-primary'}`}></span>
                <span className="text-[10px] text-on-surface-variant uppercase tracking-tighter">{l}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="h-16 flex items-end gap-1 overflow-hidden">
          {Array.from({ length: 24 }).map((_, i) => {
             // Create 24 flowing buckets based on the most recent 200 logs limit
             // Since index 0 is newest, bin 23 is the newest (flowing left to right)
             const binSize = Math.max(1, Math.ceil(logs.length / 24));
             const offset = (23 - i) * binSize;
             const slice = logs.slice(offset, offset + binSize);
             
             const errors = slice.filter(l => l.level === 'ERROR').length;
             const warns = slice.filter(l => l.level === 'WARN').length;
             const count = slice.length;
             
             let bgClass = 'bg-primary/20 hover:bg-primary/40';
             if (errors > 0 || warns > 0) {
                if (errors >= warns) bgClass = 'bg-error/60 hover:bg-error';
                else bgClass = 'bg-tertiary/40 hover:bg-tertiary/60';
             }

             return (
              <div
                key={i}
                className={`flex-1 hover:opacity-80 transition-all rounded-t-sm ${bgClass}`}
                // Height bounded so it always shows a tiny blip even for 0.
                style={{ height: `${count === 0 ? 2 : Math.min(64, Math.max(4, count * 8))}px` }}
              ></div>
             );
          })}
        </div>
      </div>

      {/* Log Stream & Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Internal Sidebar: Facets/Sources */}
        <div className="w-56 bg-surface-container overflow-y-auto border-r border-outline-variant/10 p-4 custom-scrollbar shrink-0">
          <div className="mb-6">
            <h4 className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant mb-3 flex justify-between">
              Log Groups
              <span className="material-symbols-outlined text-xs">expand_more</span>
            </h4>
            <div className="space-y-1">
              {[{ icon: 'cloud', name: 'Production/API', count: '42k' }, { icon: 'storage', name: 'Staging/DB', count: '12k' }, { icon: 'lan', name: 'K8s/Auth-Service', count: '8.4k' }].map(g => (
                <div key={g.name} className="flex items-center justify-between p-2 bg-surface-container-high rounded cursor-pointer group">
                  <span className="text-xs text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-xs text-primary">{g.icon}</span>
                    {g.name}
                  </span>
                  <span className="text-[10px] font-mono text-on-surface-variant group-hover:text-primary transition-colors">{g.count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mb-6">
            <h4 className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant mb-3">Filter by Level</h4>
            <div className="space-y-2">
              {(['ERROR', 'WARN', 'INFO', 'DEBUG'] as const).map(level => (
                <label key={level} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={levels[level as keyof typeof levels]}
                    onChange={() => toggleLevel(level)}
                    className="form-checkbox bg-surface-container-lowest border-outline-variant rounded focus:ring-0 w-3.5 h-3.5"
                  />
                  <span className={`text-xs font-mono ${LEVEL_STYLES[level]?.split(' ')[0] || 'text-on-surface'}`}>{level}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-[10px] font-headline font-bold uppercase tracking-widest text-on-surface-variant mb-3">Attributes</h4>
            <div className="space-y-1">
              {['container_id', 'host.name', 'http.method', 'user_id'].map(a => (
                <div key={a} className="text-[10px] p-2 text-on-surface-variant font-mono hover:text-primary cursor-pointer transition-colors">{a}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Log Stream Area */}
        <div className="flex-1 flex flex-col bg-surface-container-lowest overflow-hidden">
          <div className="flex-1 overflow-y-auto font-mono text-[11px] leading-relaxed p-4 custom-scrollbar">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-on-surface-variant opacity-50">
                <span className="material-symbols-outlined text-4xl mb-2">search_off</span>
                <p>No logs match your filter</p>
              </div>
            ) : (
              filtered.map((entry, i) => {
                const styleClass = LEVEL_STYLES[entry.level] || LEVEL_STYLES.DEBUG;
                const [textClass, borderClass] = styleClass.split(' ');
                return (
                  <div key={i} className={`group flex gap-4 hover:bg-surface-container/50 py-1 px-2 border-l-2 ${borderClass} mb-1 transition-colors`}>
                    <span className="text-on-surface-variant w-40 shrink-0">{entry.time}</span>
                    <span className={`font-bold w-12 shrink-0 ${textClass}`}>{entry.level}</span>
                    <div className="flex-1">
                      <div className="text-on-surface">
                        <span className="text-on-surface-variant">[{entry.service}]</span> {entry.message}
                        {entry.tag && <span className="bg-surface-container-high text-tertiary-dim px-1 rounded mx-1">{entry.tag}</span>}
                      </div>
                      {entry.stacktrace && (
                        <pre className="mt-2 bg-surface-container p-3 rounded-lg text-secondary-dim border border-outline-variant/10 overflow-x-auto text-[10px]">{entry.stacktrace}</pre>
                      )}
                    </div>
                    <span className="text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <span className="material-symbols-outlined text-xs cursor-pointer hover:text-white">content_copy</span>
                    </span>
                  </div>
                );
              })
            )}
            {/* Live tail indicator */}
            <div className="flex items-center gap-3 px-2 py-4 text-on-surface-variant italic">
              <div className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse shadow-[0_0_8px_rgba(149,170,255,0.8)]"></div>
              Tailing live logs...
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
