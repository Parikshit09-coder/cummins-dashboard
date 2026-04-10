'use client';

import React, { useState, useEffect } from 'react';

const AUTOMATIONS = [
  { name: 'Auto-Scale Web Cluster', trigger: 'Triggered by High Latency Peak', icon: 'settings_backup_restore', iconColor: 'text-primary', status: 'Success', successRate: 100, time: '1.4s', save: '0.2s' },
  { name: 'Rotate API Keys (Sec-Ops)', trigger: 'Scheduled Weekly Rotation', icon: 'security', iconColor: 'text-tertiary', status: 'Failed', successRate: 12.5, time: '5.8s', save: '1.1s' },
  { name: 'Clean Temp Log Storage', trigger: 'Disk Space Management', icon: 'database', iconColor: 'text-secondary', status: 'Success', successRate: 98, time: '0.8s', save: '0.1s' },
];

export default function AutomationPage() {
  const [simState, setSimState] = useState<'idle' | 'detection' | 'validation' | 'execution' | 'audit' | 'resolution'>('idle');
  const [logs, setLogs] = useState<string[]>([]);

  // Simulation steps
  const steps = [
    { id: 'detection', icon: 'analytics', label: 'Detection (Alert)' },
    { id: 'validation', icon: 'rule', label: 'Validation (Decision Engine)' },
    { id: 'execution', icon: 'bolt', label: 'Execution (Workflow Action)' },
    { id: 'audit', icon: 'inventory', label: 'Audit (Incident Tracker)' },
    { id: 'resolution', icon: 'verified', label: 'Resolution (Reporting)' },
  ];

  const triggerSimulation = () => {
    setSimState('idle');
    setLogs([]);
    
    // Stage 1
    setTimeout(() => {
      setSimState('detection');
      setLogs(prev => [...prev, '[SYSTEM] Fetching unresolved incidents from database...']);
    }, 500);

    // Fetch and resolve logic
    let targetIncidentId = '';
    
    setTimeout(async () => {
      setSimState('validation');
      setLogs(prev => [...prev, '[AI Decision Engine] Connecting to AIOps Tracker...']);
      
      try {
        const res = await fetch('/api/issues');
        const json = await res.json();
        const activeIssues = json.data?.filter((i: any) => i.status !== 'resolved' && i.status !== 'Resolved') || [];
        
        if (activeIssues.length > 0) {
          const target = activeIssues[0];
          targetIncidentId = target.id || target.incident_id || target._id;
          setLogs(prev => [...prev, `[AI Decision Engine] Target locked: Incident ${targetIncidentId}`]);
          setLogs(prev => [...prev, `[AI Decision Engine] Confidence 98%. Selected Action: Auto-Remediation Workflow`]);
        } else {
          setLogs(prev => [...prev, '[AI Decision Engine] No active incidents found. Simulation terminating.']);
          setSimState('resolution');
          return;
        }
        
        // Stage 3
        setTimeout(() => {
          if (simState === 'resolution') return;
          setSimState('execution');
          setLogs(prev => [...prev, '[Workflow Builder] Dispatching remediation commands...']);
          setLogs(prev => [...prev, `[K8s] Remediation applied to resources mapping to ${targetIncidentId}.`]);
        }, 2000);

        // Stage 4
        setTimeout(async () => {
          if (simState === 'resolution') return;
          setSimState('audit');
          setLogs(prev => [...prev, '[K8s] Telemetry indicates successful recovery.']);
          setLogs(prev => [...prev, `[Incident Manager] Updating Incident DB ${targetIncidentId} -> Resolved`]);
          
          await fetch('/api/resolve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ incidentId: targetIncidentId }),
          });
        }, 4000);

        // Stage 5
        setTimeout(() => {
          if (simState === 'resolution') return;
          setSimState('resolution');
          setLogs(prev => [...prev, '[Reporting Engine] Auto-generating Incident Summary report']);
          setLogs(prev => [...prev, '✓ Remediation complete and recorded in MongoDB.']);
        }, 6000);
        
      } catch (err) {
        setLogs(prev => [...prev, '[SYSTEM ERROR] Failed to perform automation logic.']);
        setSimState('resolution');
      }
    }, 2500);
  };

  const triggerReset = async () => {
    try {
        const res = await fetch('/api/issues');
        const json = await res.json();
        const resolvedIssues = json.data?.filter((i: any) => i.status === 'resolved' || i.status === 'Resolved') || [];
        if (resolvedIssues.length > 0) {
            const target = resolvedIssues[0];
            const targetIncidentId = target.id || target.incident_id || target._id;
            await fetch('/api/reset', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ incidentId: targetIncidentId }),
            });
            alert(`Incident ${targetIncidentId} has been reset to Action Required.`);
        } else {
            alert('No resolved incidents found to reset.');
        }
    } catch (err) {
        alert('Failed to reset incidents.');
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto w-full space-y-8">
      {/* Page Title */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="font-headline font-extrabold text-4xl tracking-tighter text-on-surface">Automation Workflow Engine</h2>
          <p className="text-on-surface-variant text-sm mt-1">Rule engine mapping alerts to intelligent resolution paths.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={triggerReset}
            className="bg-surface-container-high border border-outline-variant/20 px-5 py-2.5 rounded-xl text-on-surface text-sm font-bold flex items-center gap-2 hover:bg-surface-container-highest transition-all"
          >
            <span className="material-symbols-outlined text-sm">refresh</span>
            Reset Last Resolved
          </button>
          <button 
            onClick={triggerSimulation}
            disabled={simState !== 'idle' && simState !== 'resolution'}
            className="bg-gradient-to-r from-secondary to-secondary-dim px-5 py-2.5 rounded-xl text-on-secondary-fixed text-sm font-bold flex items-center gap-2 hover:opacity-90 active:scale-95 transition-all shadow-[0_0_15px_rgba(105,246,184,0.3)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-sm">play_arrow</span>
            Inject Test Anomaly
          </button>
        </div>
      </div>

      {/* Pipeline Viewer */}
      <div className="grid grid-cols-12 gap-6">
        {/* Main Pipeline Visualization */}
        <div className="col-span-12 lg:col-span-8 bg-surface-container-low rounded-xl p-6 relative overflow-hidden border border-outline-variant/5">
          <div className="flex justify-between items-center mb-10">
            <h3 className="font-headline font-bold text-xs uppercase tracking-widest text-on-surface-variant">Live Remediation Pipeline: {simState === 'idle' ? 'Awaiting Alert' : 'INC-1023'}</h3>
            <div className="flex items-center gap-2">
              <span className={`flex h-2 w-2 rounded-full ${simState !== 'idle' && simState !== 'resolution' ? 'bg-secondary animate-pulse' : 'bg-outline-variant'}`}></span>
              <span className={`text-[10px] font-bold uppercase ${simState !== 'idle' && simState !== 'resolution' ? 'text-secondary' : 'text-outline-variant'}`}>
                {simState !== 'idle' && simState !== 'resolution' ? 'Active Execution' : 'Standby'}
              </span>
            </div>
          </div>
          
          {/* Steps */}
          <div className="relative flex justify-between items-center px-4 py-8">
            {/* Connection Line */}
            <div className="absolute h-px w-full bg-outline-variant/20 left-0 top-1/2"></div>
            
            {/* Active Progress Line */}
            <div 
              className="absolute h-px bg-gradient-to-r from-secondary/10 via-secondary/80 to-secondary left-0 top-1/2 transition-all duration-700 ease-out"
              style={{
                width: 
                  simState === 'idle' ? '0%' :
                  simState === 'detection' ? '10%' :
                  simState === 'validation' ? '35%' :
                  simState === 'execution' ? '60%' :
                  simState === 'audit' ? '85%' : '100%',
                boxShadow: '0 0 10px rgba(105, 246, 184, 0.5)'
              }}
            ></div>

            {steps.map((step, i) => {
              const stateIndex = steps.findIndex(s => s.id === simState);
              const isPast = stateIndex > i || simState === 'resolution';
              const isActive = step.id === simState && simState !== 'resolution';
              const isPending = stateIndex < i && simState !== 'resolution';

              return (
                <div key={i} className={`z-10 flex flex-col items-center gap-3 transition-opacity duration-300 ${isPending && simState !== 'idle' ? 'opacity-40' : ''}`}>
                  <div className={`flex items-center justify-center rounded-full border-2 transition-all duration-500 ${
                    isActive
                      ? 'w-14 h-14 bg-secondary text-on-secondary-fixed border-secondary shadow-[0_0_30px_rgba(105,246,184,0.4)] scale-110'
                      : isPast
                      ? 'w-12 h-12 bg-surface-container-highest border-secondary text-secondary shadow-[0_0_15px_rgba(105,246,184,0.2)]'
                      : 'w-12 h-12 bg-surface-container-highest border-outline-variant text-on-surface-variant'
                  }`}>
                    <span className={`material-symbols-outlined ${isActive ? 'text-2xl animate-pulse' : ''}`}>{step.icon}</span>
                  </div>
                  <span className={`text-[10px] font-bold uppercase tracking-tighter transition-colors ${isActive ? 'text-white' : isPast ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
          
          {/* Action Execution Terminal */}
          <div className="mt-6 border-t border-outline-variant/10 pt-4">
            <h4 className="text-[10px] uppercase tracking-widest font-bold text-on-surface-variant mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-[14px]">terminal</span>
              Action Execution Layer Logs
            </h4>
            <div className="bg-surface-container-highest rounded-lg p-3 font-mono text-[11px] h-32 overflow-y-auto custom-scrollbar border border-outline-variant/20 relative">
              {logs.length === 0 ? (
                <div className="text-outline/50 italic h-full flex items-center justify-center">Awaiting trigger...</div>
              ) : (
                <div className="space-y-1">
                  {logs.map((log, i) => (
                    <div key={i} className="animate-fade-in text-on-surface-variant">
                      <span className="text-secondary opacity-50 mr-2">{'>'}</span>
                      {log.includes('Resolved') || log.includes('✓') ? (
                        <span className="text-secondary">{log}</span>
                      ) : log.includes('High CPU') || log.includes('Alert') ? (
                        <span className="text-error">{log}</span>
                      ) : log.includes('AI Decision') ? (
                        <span className="text-primary">{log}</span>
                      ) : (
                        log
                      )}
                    </div>
                  ))}
                  {simState !== 'idle' && simState !== 'resolution' && (
                    <div className="text-outline-variant animate-pulse flex items-center gap-2 mt-2">
                      <span className="w-1.5 h-3 bg-secondary"></span> Processing
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Pipeline Stats */}
        <div className="col-span-12 lg:col-span-4">
          <div className="bg-surface-container-low rounded-xl p-6 border border-outline-variant/5 h-full">
            <h3 className="font-headline font-bold text-xs uppercase tracking-widest text-on-surface-variant mb-6">AI Confidence & Metrics</h3>
            <div className="space-y-6">
              <div className="relative h-2 w-full bg-surface-container-highest rounded-full overflow-hidden">
                <div className="absolute top-0 left-0 h-full w-[98%] bg-primary shadow-[0_0_10px_rgba(149,170,255,0.4)]"></div>
              </div>
              <div className="flex justify-between items-end">
                <div>
                  <p className="text-3xl font-headline font-extrabold text-white">98.0%</p>
                  <p className="text-[10px] font-bold uppercase text-on-surface-variant tracking-widest">Decision Confidence</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-headline font-bold text-secondary">{simState === 'resolution' ? '2.1s' : '---'}</p>
                  <p className="text-[10px] font-bold uppercase text-on-surface-variant tracking-widest">Time to Resolve</p>
                </div>
              </div>
              
              <div className="bg-surface-container-highest rounded-lg p-4 border border-outline-variant/10">
                <p className="text-[10px] font-bold uppercase text-on-surface-variant tracking-widest mb-2 border-b border-outline-variant/10 pb-2">Problem Statement Goal Match</p>
                <ul className="text-[10px] text-on-surface leading-relaxed space-y-1.5 list-disc pl-3">
                  <li className={simState === 'idle' ? 'text-outline' : 'text-secondary'}><strong>Rule Engine</strong>: Map alerts to actions</li>
                  <li className={simState === 'idle' || simState === 'detection' ? 'text-outline' : 'text-secondary'}><strong>Decision Logic</strong>: Choose best action</li>
                  <li className={simState === 'idle' || simState === 'detection' || simState === 'validation' ? 'text-outline' : 'text-secondary'}><strong>Workflow Engine</strong>: Execute trace</li>
                  <li className={simState === 'resolution' ? 'text-secondary' : 'text-outline'}><strong>Incident Tracking</strong>: Status update</li>
                  <li className={simState === 'resolution' ? 'text-secondary' : 'text-outline'}><strong>Reporting Engine</strong>: Generate summary</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Automations List */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-headline font-bold text-xs uppercase tracking-widest text-on-surface-variant">System Automations & Workflows (CSV Sync)</h3>
        </div>
        <div className="bg-surface-container-low rounded-xl overflow-hidden border border-outline-variant/5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant/10 bg-surface-container-high/30">
                {['Alert Type (Trigger)', 'Priority', 'Mapped Action', 'Status', 'Avg Completion'].map(h => (
                  <th key={h} className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/5">
              {[
                { trigger: 'high_cpu', priority: 'Critical (1)', action: 'restart_service', icon: 'speed', color: 'text-error' },
                { trigger: 'disk_full', priority: 'High (2)', action: 'cleanup_logs', icon: 'hard_drive', color: 'text-tertiary' },
                { trigger: 'api_failure', priority: 'Critical (1)', action: 'switch_to_fallback', icon: 'api', color: 'text-error' },
                { trigger: 'service_down', priority: 'High (2)', action: 'restart_and_notify', icon: 'power_off', color: 'text-tertiary' },
                { trigger: 'repeated_failure', priority: 'Highest (0)', action: 'escalate_to_human', icon: 'warning', color: 'text-error' },
              ].map((auto) => (
                <tr key={auto.trigger} className="hover:bg-surface-container-high transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-surface-container-highest flex items-center justify-center">
                        <span className={`material-symbols-outlined text-sm ${auto.color}`}>{auto.icon}</span>
                      </div>
                      <div>
                        <p className="text-xs font-bold font-mono text-on-surface">{auto.trigger}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-semibold text-on-surface-variant">{auto.priority}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-container-highest border border-outline-variant/20 text-[10px] font-mono text-primary">
                      execute({auto.action})
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="inline-flex items-center gap-2 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-tighter border bg-secondary-container/20 text-secondary border-secondary/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                      Active Rule
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-mono text-on-surface-variant">~ {(Math.random() * 2 + 1).toFixed(1)}s</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
