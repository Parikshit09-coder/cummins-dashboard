'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Incidents', href: '/', icon: 'crisis_alert' },
    { name: 'Automations', href: '/automation', icon: 'smart_toy' },
  ];

  return (
    <aside className="flex flex-col h-screen py-6 bg-[#11131b] w-56 border-r border-outline-variant/10 shrink-0">
      {/* Brand */}
      <div className="px-5 mb-8">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary-dim flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-sm">precision_manufacturing</span>
          </div>
          <div>
            <div className="font-headline text-xs font-bold uppercase tracking-widest text-on-surface">Cummins</div>
            <div className="text-[10px] text-on-surface-variant font-mono">AIOps Center</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 space-y-0.5">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-body text-xs font-semibold uppercase tracking-widest transition-all duration-150 ${
                isActive
                  ? 'text-white bg-primary-dim/20 border-r-2 border-primary'
                  : 'text-slate-500 hover:text-slate-200 hover:bg-surface-container-high'
              }`}
            >
              <span className={`material-symbols-outlined text-lg ${isActive ? 'text-primary' : ''}`}>{item.icon}</span>
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 pt-4 border-t border-outline-variant/10 space-y-0.5">
        <Link href="#" className="flex items-center gap-3 px-3 py-2 text-slate-500 hover:text-slate-200 font-body text-xs font-semibold uppercase tracking-widest rounded-lg hover:bg-surface-container-high transition-all">
          <span className="material-symbols-outlined text-base">help</span>
          Support
        </Link>
      </div>
    </aside>
  );
}
