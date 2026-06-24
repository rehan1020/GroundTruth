import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { MapView } from './components/MapView';
import { AuthorityQueue } from './components/AuthorityQueue';
import { Dashboard } from './components/Dashboard';
import { ReportForm } from './components/ReportForm';
import { Map as MapIcon, List, LayoutDashboard, PlusCircle } from 'lucide-react';

function NavItem({ to, icon: Icon, label }: { to: string, icon: any, label: string }) {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link to={to} className={`flex flex-col items-center p-2 transition-colors ${isActive ? 'text-indigo-400' : 'text-slate-500 hover:text-white'}`}>
      <Icon className="w-6 h-6 mb-1" />
      <span className="text-[10px] uppercase tracking-widest font-bold">{label}</span>
    </Link>
  );
}

export default function App() {
  return (
    <div className="flex flex-col h-screen bg-[#0A0A0B] text-[#D1D5DB] font-sans selection:bg-indigo-500/30">
      <header className="h-16 border-b border-[#1F2937] flex items-center justify-between px-4 bg-[#0A0A0B] z-10 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(79,70,229,0.4)]">CH</div>
          <h1 className="text-xl font-light tracking-widest uppercase text-white">Community <span className="font-semibold text-indigo-400 italic">Hero</span></h1>
        </div>
        <div className="hidden md:flex items-center gap-6 text-xs tracking-widest uppercase">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-slate-400">Agent Pipeline Active</span>
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-auto relative">
        <Routes>
          <Route path="/" element={<MapView />} />
          <Route path="/queue" element={<AuthorityQueue />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/report" element={<ReportForm />} />
        </Routes>
      </main>

      <nav className="bg-[#0F0F12] border-t border-[#1F2937] flex justify-around items-center shrink-0 safe-bottom">
        <NavItem to="/" icon={MapIcon} label="Map" />
        <NavItem to="/report" icon={PlusCircle} label="Report" />
        <NavItem to="/queue" icon={List} label="Queue" />
        <NavItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" />
      </nav>
    </div>
  );
}
