'use client';

import React from 'react';

export default function TelemetryPage() {
  return (
    <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-6 w-full max-w-full">
      {/* Hero Metrics Display */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-surface-container-low p-5 rounded-lg border-0">
          <div className="flex justify-between items-start mb-2">
            <span className="text-on-surface-variant font-label text-[10px] uppercase tracking-widest font-semibold">Total Throughput</span>
            <span className="text-secondary text-[10px] font-bold">+12.4%</span>
          </div>
          <div className="text-3xl font-headline font-extrabold text-white">4.2 <span className="text-lg font-medium text-outline">GB/s</span></div>
          <div className="mt-4 h-1.5 w-full bg-surface-container rounded-full overflow-hidden">
            <div className="h-full bg-secondary w-3/4"></div>
          </div>
        </div>

        <div className="bg-surface-container-low p-5 rounded-lg border-0">
          <div className="flex justify-between items-start mb-2">
            <span className="text-on-surface-variant font-label text-[10px] uppercase tracking-widest font-semibold">Mean Latency</span>
            <span className="text-error text-[10px] font-bold">+5ms</span>
          </div>
          <div className="text-3xl font-headline font-extrabold text-white">24 <span className="text-lg font-medium text-outline">ms</span></div>
          <div className="mt-4 h-1.5 w-full bg-surface-container rounded-full overflow-hidden">
            <div className="h-full bg-error w-1/4"></div>
          </div>
        </div>

        <div className="bg-surface-container-low p-5 rounded-lg border-0">
          <div className="flex justify-between items-start mb-2">
            <span className="text-on-surface-variant font-label text-[10px] uppercase tracking-widest font-semibold">Error Rate</span>
            <span className="text-secondary text-[10px] font-bold">-0.02%</span>
          </div>
          <div className="text-3xl font-headline font-extrabold text-white">0.08 <span className="text-lg font-medium text-outline">%</span></div>
          <div className="mt-4 h-1.5 w-full bg-surface-container rounded-full overflow-hidden">
            <div className="h-full bg-primary w-[5%]"></div>
          </div>
        </div>

        <div className="bg-surface-container-low p-5 rounded-lg border-0">
          <div className="flex justify-between items-start mb-2">
            <span className="text-on-surface-variant font-label text-[10px] uppercase tracking-widest font-semibold">Active Threads</span>
            <span className="text-primary text-[10px] font-bold">Stable</span>
          </div>
          <div className="text-3xl font-headline font-extrabold text-white">1,204</div>
          <div className="mt-4 h-1.5 w-full bg-surface-container rounded-full overflow-hidden">
            <div className="h-full bg-primary-container w-2/3"></div>
          </div>
        </div>
      </div>

      {/* Main Visualization Area */}
      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        
        {/* Charting and Topology Container */}
        <div className="flex-1 flex flex-col gap-6 min-w-0">
          
          {/* Time Series Throughput Chart */}
          <div className="bg-surface-container-low p-6 rounded-lg flex flex-col relative overflow-hidden min-h-[300px]">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-white font-headline text-sm font-bold">Cluster Throughput & Saturation</h3>
                <p className="text-on-surface-variant text-[10px]">Real-time stream (10s intervals)</p>
              </div>
              <div className="flex gap-3">
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-primary"></div><span className="text-[10px] text-outline">Cluster-A</span></div>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-tertiary"></div><span className="text-[10px] text-outline">Cluster-B</span></div>
              </div>
            </div>

            <div className="flex-1 w-full relative">
              <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1000 300">
                <defs>
                  <linearGradient id="chartGrad" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#95aaff" stopOpacity="0.3"></stop>
                    <stop offset="100%" stopColor="#95aaff" stopOpacity="0"></stop>
                  </linearGradient>
                </defs>
                <path d="M0,250 Q100,200 200,230 T400,150 T600,180 T800,100 T1000,120 L1000,300 L0,300 Z" fill="url(#chartGrad)"></path>
                <path d="M0,250 Q100,200 200,230 T400,150 T600,180 T800,100 T1000,120" fill="none" stroke="#95aaff" strokeWidth="2"></path>
                <path d="M0,280 Q150,260 300,270 T550,220 T800,240 T1000,200" fill="none" stroke="#ff7354" strokeDasharray="4" strokeWidth="2"></path>
                <line stroke="#464750" strokeOpacity="0.2" x1="0" x2="1000" y1="0" y2="0"></line>
                <line stroke="#464750" strokeOpacity="0.2" x1="0" x2="1000" y1="100" y2="100"></line>
                <line stroke="#464750" strokeOpacity="0.2" x1="0" x2="1000" y1="200" y2="200"></line>
              </svg>
              <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                <span className="text-[9px] text-outline opacity-50">100 GB</span>
                <span className="text-[9px] text-outline opacity-50">75 GB</span>
                <span className="text-[9px] text-outline opacity-50">50 GB</span>
                <span className="text-[9px] text-outline opacity-50">25 GB</span>
                <span className="text-[9px] text-outline opacity-50">0 GB</span>
              </div>
            </div>
            
            <div className="flex justify-between mt-4">
              <span className="text-[9px] text-outline">14:00</span>
              <span className="text-[9px] text-outline">14:15</span>
              <span className="text-[9px] text-outline">14:30</span>
              <span className="text-[9px] text-outline">14:45</span>
              <span className="text-[9px] text-outline">15:00</span>
            </div>
          </div>

          {/* Node Vitality Matrix */}
          <div className="bg-surface-container-low p-6 rounded-lg flex flex-col min-h-0">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-white font-headline text-sm font-bold">Node Vitality Matrix</h3>
                <p className="text-on-surface-variant text-[10px]">Real-time distributed mesh health</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-on-surface-variant uppercase font-bold tracking-widest">Region:</span>
                <select className="bg-surface-container-lowest border-0 rounded text-[10px] py-1 pl-2 pr-8 text-on-surface focus:ring-1 focus:ring-primary/40 outline-none">
                  <option>US-EAST-1</option>
                  <option>EU-WEST-2</option>
                </select>
              </div>
            </div>
            
            <div className="flex-1 overflow-hidden relative">
              <div className="node-grid">
                {Array.from({ length: 300 }).map((_, i) => {
                  const colors = ['bg-secondary', 'bg-secondary', 'bg-secondary', 'bg-secondary-container', 'bg-secondary-dim', 'bg-tertiary-dim', 'bg-secondary', 'bg-secondary', 'bg-outline-variant'];
                  const randomColor = colors[Math.floor(Math.random() * colors.length)];
                  const glow = (randomColor === 'bg-tertiary-dim') ? 'shadow-[0_0_6px_rgba(255,115,84,0.3)]' : '';
                  return <div key={i} className={`w-3 h-3 rounded-sm ${randomColor} ${glow}`}></div>;
                })}
              </div>
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-surface-container-low via-transparent to-transparent"></div>
            </div>
            
            <div className="mt-6 flex gap-4 text-[9px] uppercase tracking-tighter text-outline-variant font-bold border-t border-outline-variant/10 pt-4">
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-secondary"></div> <span>Healthy (98.2%)</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-secondary-container"></div> <span>Degraded (1.1%)</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-tertiary"></div> <span>Critical (0.4%)</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-outline-variant"></div> <span>Offline (0.3%)</span></div>
            </div>
          </div>
        </div>

        {/* Metric Selector Sidebar */}
        <aside className="w-full lg:w-72 flex flex-col gap-6 shrink-0">
          <div className="bg-surface-container-low p-6 rounded-lg flex flex-col h-full border-0">
            <h3 className="text-white font-headline text-sm font-bold mb-6">Metrics Inspector</h3>
            <div className="space-y-6 flex-1 overflow-y-auto pr-2 custom-scrollbar">
              
              <div>
                <h4 className="text-[10px] text-outline font-bold uppercase tracking-widest mb-4">Core Telemetry</h4>
                <div className="space-y-2">
                  <label className="flex items-center justify-between p-2 rounded hover:bg-surface-container-high transition-colors cursor-pointer border border-transparent hover:border-outline-variant/10">
                    <div className="flex items-center gap-3">
                      <input defaultChecked type="checkbox" className="rounded-sm bg-surface-container-lowest border-outline-variant text-primary focus:ring-0 w-3 h-3" />
                      <span className="text-xs text-on-surface">CPU Load</span>
                    </div>
                    <span className="text-[10px] text-secondary font-mono">42%</span>
                  </label>
                  <label className="flex items-center justify-between p-2 rounded hover:bg-surface-container-high transition-colors cursor-pointer border border-transparent hover:border-outline-variant/10">
                    <div className="flex items-center gap-3">
                      <input defaultChecked type="checkbox" className="rounded-sm bg-surface-container-lowest border-outline-variant text-primary focus:ring-0 w-3 h-3" />
                      <span className="text-xs text-on-surface">Memory Util</span>
                    </div>
                    <span className="text-[10px] text-secondary font-mono">68%</span>
                  </label>
                  <label className="flex items-center justify-between p-2 rounded hover:bg-surface-container-high transition-colors cursor-pointer border border-transparent hover:border-outline-variant/10">
                    <div className="flex items-center gap-3">
                      <input type="checkbox" className="rounded-sm bg-surface-container-lowest border-outline-variant text-primary focus:ring-0 w-3 h-3" />
                      <span className="text-xs text-on-surface">Disk I/O</span>
                    </div>
                    <span className="text-[10px] text-outline font-mono">12%</span>
                  </label>
                </div>
              </div>
              
              <div>
                <h4 className="text-[10px] text-outline font-bold uppercase tracking-widest mb-4">Network Protocols</h4>
                <div className="space-y-2">
                  <label className="flex items-center justify-between p-2 rounded hover:bg-surface-container-high transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <input defaultChecked type="checkbox" className="rounded-sm bg-surface-container-lowest border-outline-variant text-primary focus:ring-0 w-3 h-3" />
                      <span className="text-xs text-on-surface">gRPC Stream</span>
                    </div>
                    <span className="material-symbols-outlined text-xs text-outline" data-icon="settings">settings</span>
                  </label>
                  <label className="flex items-center justify-between p-2 rounded hover:bg-surface-container-high transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <input type="checkbox" className="rounded-sm bg-surface-container-lowest border-outline-variant text-primary focus:ring-0 w-3 h-3" />
                      <span className="text-xs text-on-surface">HTTP/2 Pool</span>
                    </div>
                    <span className="material-symbols-outlined text-xs text-outline" data-icon="settings">settings</span>
                  </label>
                </div>
              </div>
              
              <div className="pt-6 border-t border-outline-variant/10">
                <h4 className="text-[10px] text-outline font-bold uppercase tracking-widest mb-4">Live Anomalies</h4>
                <div className="bg-surface-container-lowest rounded-lg p-3 space-y-3">
                  <div className="flex gap-3">
                    <div className="mt-1 w-2 h-2 rounded-full bg-tertiary animate-pulse"></div>
                    <div>
                      <div className="text-[10px] font-bold text-on-surface">Packet Drop Spike</div>
                      <div className="text-[9px] text-outline">Node: Edge-NYC-04</div>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="mt-1 w-2 h-2 rounded-full bg-error"></div>
                    <div>
                      <div className="text-[10px] font-bold text-on-surface">DNS Latency Outlier</div>
                      <div className="text-[9px] text-outline">Cluster: Global-Auth</div>
                    </div>
                  </div>
                </div>
              </div>
              
            </div>
            
            <button className="w-full mt-6 flex items-center justify-center gap-2 py-3 rounded-lg bg-surface-container-highest border border-outline-variant/20 hover:bg-surface-bright transition-all text-[10px] font-bold uppercase tracking-widest text-primary">
              <span className="material-symbols-outlined text-sm" data-icon="filter_list">filter_list</span>
              Advanced Filter
            </button>
          </div>
        </aside>
      </div>

      {/* Footer Summary Strip */}
      <div className="bg-surface-container-low h-10 px-6 rounded-lg flex items-center justify-between text-[10px] text-outline border-0 shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-secondary"></span>
            <span className="font-bold">System Status: Nominal</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-xs" data-icon="update">update</span>
            <span>Last sync: 2s ago</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-xs" data-icon="lan">lan</span>
            <span>Active Nodes: 1,482</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <span className="material-symbols-outlined text-xs" data-icon="storage">storage</span>
            <span>DB Cluster: Master-01</span>
          </div>
          <div className="bg-surface-container-highest px-2 py-1 rounded text-[9px] font-mono border border-outline-variant/10">
            LATENCY_P99: 42ms
          </div>
        </div>
      </div>
    </div>
  );
}
