import { NavLink } from 'react-router-dom';
import { BookOpen, Sliders, Headphones } from 'lucide-react';

const LINKS = [
  { to: '/reference', label: 'Frequency Reference', icon: BookOpen },
  { to: '/sandbox', label: 'EQ Sandbox', icon: Sliders },
  { to: '/trainer', label: 'Ear Trainer', icon: Headphones },
];

export default function Nav() {
  return (
    <header className="border-b border-[#2a2f42] bg-[#0f1219]/90 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-14">
        <NavLink to="/" className="flex items-center gap-2 group">
          <div className="w-7 h-7 rounded-md bg-[#00d4ff]/10 border border-[#00d4ff]/30 flex items-center justify-center">
            <span className="text-[#00d4ff] text-xs font-bold">EQ</span>
          </div>
          <span className="text-sm font-semibold text-white hidden sm:block">
            FreqLearn
          </span>
        </NavLink>

        <nav className="flex items-center gap-1">
          {LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-all duration-150 ${
                  isActive
                    ? 'bg-[#00d4ff]/10 text-[#00d4ff] border border-[#00d4ff]/20'
                    : 'text-[#7a8499] hover:text-white hover:bg-[#1a1e2a]'
                }`
              }
            >
              <Icon size={14} />
              <span className="hidden md:block">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
