'use client';

export default function TopNavBar() {
  return (
    <header className="flex justify-between items-center w-full px-6 py-3 bg-[#11131b] border-b border-outline-variant/10 shrink-0 z-20">
      {/* Left: App title */}
      <div className="flex items-center gap-3">
        <h1 className="text-sm font-black tracking-tight text-white uppercase font-headline">
          AIOps // Command Center
        </h1>
        <span className="text-outline-variant/40 text-xs">—</span>
        <span className="text-[11px] text-on-surface-variant font-mono">Incident Tracker</span>
      </div>

      {/* Right: Notification + user */}
      <div className="flex items-center gap-2">
        <button className="p-2 text-on-surface-variant hover:text-white hover:bg-surface-container-high rounded-lg transition-all">
          <span className="material-symbols-outlined text-lg">notifications</span>
        </button>
        <div className="w-8 h-8 rounded-full bg-surface-container-highest flex items-center justify-center">
          <span className="material-symbols-outlined text-on-surface-variant text-lg">account_circle</span>
        </div>
      </div>
    </header>
  );
}
