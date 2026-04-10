'use client';

import React, { useState } from 'react';

const RESOURCES = [
  { name: 'prod-cluster-alpha-01', type: 'Kubernetes Cluster', region: 'us-east-1 | AWS EKS', status: 'Healthy', metric: { label: 'CPU', value: 42 }, uptime: '248d 14h 22m', icon: 'hub', color: 'primary' },
  { name: 'postgres-main-db-replica', type: 'Database (PostgreSQL)', region: 'eu-west-1 | RDS', status: 'Degraded', metric: { label: 'Memory', value: 98 }, uptime: '12d 06h 11m', icon: 'database', color: 'error' },
  { name: 'worker-node-04-vlt', type: 'Computing Node', region: 'internal | Bare Metal', status: 'Healthy', metric: { label: 'CPU', value: 14 }, uptime: '452d 01h 55m', icon: 'dns', color: 'primary' },
  { name: 'backup-volume-09', type: 'Block Storage', region: 'us-east-1 | EBS', status: 'Detached', metric: { label: 'Disk', value: 0 }, uptime: 'N/A', icon: 'storage', color: 'tertiary' },
  { name: 'edge-cdn-gateway-7', type: 'CDN Gateway', region: 'global | CloudFront', status: 'Healthy', metric: { label: 'Req/s', value: 67 }, uptime: '120d 08h 01m', icon: 'cloud', color: 'secondary' },
];

const STATUS_STYLES: Record<string, string> = {
  Healthy: 'bg-secondary/10 text-secondary border-secondary/20',
  Degraded: 'bg-error/10 text-error border-error/20',
  Detached: 'bg-outline-variant/10 text-on-surface-variant border-outline-variant/20',
};

const METRIC_BAR_COLOR: Record<string, string> = {
  primary: 'bg-primary',
  error: 'bg-error',
  tertiary: 'bg-tertiary',
  secondary: 'bg-secondary',
};

export default function InventoryPage() {
  const [selectedResource, setSelectedResource] = useState(RESOURCES[1]);
  const [search, setSearch] = useState('');

  const filtered = RESOURCES.filter(r =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    r.type.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 flex flex-col gap-6">
      {/* Summary Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Assets', value: '2,482', sub: '+12% from last sync', subColor: 'text-secondary', icon: 'layers', iconColor: 'text-primary' },
          { label: 'Health Score', value: '99.4%', bar: 94, barColor: 'bg-secondary', icon: 'verified_user', iconColor: 'text-secondary' },
          { label: 'Critical Nodes', value: '03', sub: 'Action Required', subColor: 'text-error', icon: 'report_problem', iconColor: 'text-error' },
          { label: 'Pending Updates', value: '18', sub: 'Scheduled for 02:00 UTC', subColor: 'text-on-surface-variant', icon: 'update', iconColor: 'text-tertiary' },
        ].map(card => (
          <div key={card.label} className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/10">
            <div className="flex justify-between items-start mb-4">
              <span className="text-on-surface-variant text-[10px] font-bold uppercase tracking-widest">{card.label}</span>
              <span className={`material-symbols-outlined text-xl ${card.iconColor}`}>{card.icon}</span>
            </div>
            <div className="text-4xl font-extrabold font-headline tracking-tighter text-white">{card.value}</div>
            {card.bar !== undefined ? (
              <div className="w-full bg-surface-container-highest h-1 rounded-full mt-4 overflow-hidden">
                <div className={`${card.barColor} h-full`} style={{ width: `${card.bar}%` }}></div>
              </div>
            ) : (
              <div className={`text-[10px] mt-2 flex items-center gap-1 ${card.subColor}`}>
                <span className="material-symbols-outlined text-xs">{card.label === 'Critical Nodes' ? 'warning' : 'trending_up'}</span>
                {card.sub}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 bg-surface-container-lowest p-1 rounded-lg border border-outline-variant/10">
          {['All Resources', 'Clusters', 'Storage', 'Networking'].map((tab, i) => (
            <button key={tab} className={`px-4 py-1.5 text-xs font-bold transition-colors ${i === 0 ? 'bg-surface-container-high text-white rounded-md shadow-sm' : 'text-on-surface-variant hover:text-white'}`}>
              {tab}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-sm">search</span>
            <input
              className="bg-surface-container-lowest border border-outline-variant/10 text-xs text-white pl-10 pr-4 py-2 rounded-lg w-64 focus:ring-1 focus:ring-primary/40 focus:border-primary/40 transition-all outline-none"
              placeholder="Search resources..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <button className="p-2 border border-outline-variant/10 rounded-lg hover:bg-surface-container-high transition-colors">
            <span className="material-symbols-outlined text-sm text-on-surface-variant">filter_list</span>
          </button>
        </div>
      </div>

      {/* Main Data Grid & Side Panel */}
      <div className="flex gap-6 items-start">
        {/* Resource Grid */}
        <div className="flex-1 bg-surface-container-low rounded-xl border border-outline-variant/10 overflow-hidden min-w-0">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant/10 bg-surface-container-low/50">
                {['Resource Name', 'Type', 'Status', 'Utilization', 'Uptime', ''].map(h => (
                  <th key={h} className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/5">
              {filtered.map((r) => (
                <tr
                  key={r.name}
                  className={`hover:bg-surface-container-high/50 transition-colors cursor-pointer group ${r.status === 'Degraded' ? 'bg-error/5' : ''}`}
                  onClick={() => setSelectedResource(r)}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded bg-${r.color}/10 flex items-center justify-center`}>
                        <span className={`material-symbols-outlined text-${r.color} text-lg`}>{r.icon}</span>
                      </div>
                      <div>
                        <div className={`text-sm font-bold text-white group-hover:text-${r.color} transition-colors`}>{r.name}</div>
                        <div className="text-[10px] text-on-surface-variant">{r.region}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-xs text-on-surface-variant font-medium">{r.type}</td>
                  <td className="px-6 py-4">
                    <div className={`flex items-center gap-2 px-2 py-1 rounded-full w-fit border text-[10px] font-bold uppercase tracking-wider ${STATUS_STYLES[r.status] || ''}`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${r.status === 'Healthy' ? 'bg-secondary animate-pulse' : r.status === 'Degraded' ? 'bg-error' : 'bg-on-surface-variant'}`}></div>
                      {r.status}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="w-32">
                      <div className="flex justify-between text-[10px] mb-1 text-on-surface-variant">
                        <span>{r.metric.label}</span>
                        <span>{r.metric.value}%</span>
                      </div>
                      <div className="w-full bg-surface-container-highest h-1 rounded-full">
                        <div className={`${METRIC_BAR_COLOR[r.color] || 'bg-primary'} h-full rounded-full`} style={{ width: `${r.metric.value}%` }}></div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-xs text-on-surface-variant">{r.uptime}</td>
                  <td className="px-6 py-4 text-right">
                    <span className="material-symbols-outlined text-on-surface-variant hover:text-white transition-colors">more_vert</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-4 bg-surface-container-low/50 flex justify-between items-center border-t border-outline-variant/10">
            <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-widest">Showing 1-{filtered.length} of 2,482 assets</span>
            <div className="flex items-center gap-4">
              <button className="p-1 text-on-surface-variant hover:text-white disabled:opacity-30" disabled>
                <span className="material-symbols-outlined">chevron_left</span>
              </button>
              <div className="flex gap-2">
                {[1, 2, 3].map(p => (
                  <span key={p} className={`px-2 py-0.5 text-[10px] font-bold rounded cursor-pointer ${p === 1 ? 'bg-primary text-on-primary-fixed' : 'text-on-surface-variant hover:bg-surface-container-high'}`}>{p}</span>
                ))}
              </div>
              <button className="p-1 text-on-surface-variant hover:text-white">
                <span className="material-symbols-outlined">chevron_right</span>
              </button>
            </div>
          </div>
        </div>

        {/* Side Panel: Resource Details */}
        {selectedResource && (
          <aside className="w-80 bg-surface-container-low rounded-xl border border-outline-variant/20 sticky top-4 overflow-hidden shrink-0">
            <div className="bg-surface-container-high p-6 border-b border-outline-variant/20">
              <div className="flex justify-between items-start mb-4">
                <div className={`w-12 h-12 rounded-lg bg-${selectedResource.color}/10 flex items-center justify-center`}>
                  <span className={`material-symbols-outlined text-${selectedResource.color} text-2xl`}>{selectedResource.icon}</span>
                </div>
                <button className="p-1 hover:bg-surface-container-highest rounded transition-colors" onClick={() => setSelectedResource(null as any)}>
                  <span className="material-symbols-outlined text-on-surface-variant">close</span>
                </button>
              </div>
              <h3 className="text-lg font-bold font-headline text-white mb-1">{selectedResource.name}</h3>
              <p className="text-xs text-on-surface-variant mb-4">{selectedResource.type} • {selectedResource.region}</p>
              <div className={`flex items-center gap-2 px-3 py-1 rounded-full w-fit border text-[10px] font-bold uppercase tracking-widest ${STATUS_STYLES[selectedResource.status] || ''}`}>
                <span className="material-symbols-outlined text-[10px]">fiber_manual_record</span>
                {selectedResource.status} Health Status
              </div>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant mb-4">Live Performance</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant/5">
                    <div className="text-[10px] text-on-surface-variant mb-1">{selectedResource.metric.label} Usage</div>
                    <div className="text-lg font-extrabold text-white">{selectedResource.metric.value}%</div>
                    <div className="mt-2 h-8 flex items-end gap-0.5">
                      {[20, 40, 35, 90, 100].map((h, i) => (
                        <div key={i} className={`flex-1 h-full ${h > 80 ? (selectedResource.color === 'error' ? 'bg-error' : 'bg-primary') : 'bg-outline-variant/30'}`} style={{ height: `${h}%` }}></div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-surface-container-lowest p-3 rounded-lg border border-outline-variant/5">
                    <div className="text-[10px] text-on-surface-variant mb-1">Uptime</div>
                    <div className="text-sm font-extrabold text-white">{selectedResource.uptime}</div>
                    <div className="mt-3 text-[9px] text-secondary">99.4% Availability</div>
                  </div>
                </div>
              </div>
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-surface-variant mb-4">Specifications</h4>
                <div className="space-y-3">
                  {[['Type', selectedResource.type], ['Region', selectedResource.region], ['Status', selectedResource.status], ['VPC Security', 'sg-0a4b12c8']].map(([k, v]) => (
                    <div key={k} className="flex justify-between items-center text-xs">
                      <span className="text-on-surface-variant">{k}</span>
                      <span className="text-white font-medium">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-outline-variant/10 space-y-3">
                <button className="w-full py-2.5 bg-surface-container-highest hover:bg-surface-bright text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-sm">terminal</span> Open Terminal
                </button>
                <button className="w-full py-2.5 border border-error/40 text-error hover:bg-error/5 text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-sm">restart_alt</span> Reboot Instance
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
