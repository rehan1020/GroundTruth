import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Loader2, Brain } from 'lucide-react';

export function Dashboard() {
    const [stats, setStats] = useState<any>(null);
    const [analyzingZone, setAnalyzingZone] = useState<string | null>(null);
    const [zoneInsights, setZoneInsights] = useState<Record<string, any>>({});

    useEffect(() => {
        const fetchStats = () => api.getStats().then(setStats);
        fetchStats();
        const interval = setInterval(fetchStats, 5000);
        return () => clearInterval(interval);
    }, []);

    const analyzeZone = async (signalId: string) => {
        setAnalyzingZone(signalId);
        try {
            const data = await api.getZoneRisk(signalId);
            setZoneInsights(prev => ({ ...prev, [signalId]: data }));
        } catch (e) {
            console.error(e);
        } finally {
            setAnalyzingZone(null);
        }
    };

    if (!stats) return <div className="p-4 text-center text-slate-500">Loading dashboard...</div>;

    const chartData = Object.entries(stats.byCategory).map(([name, count]) => ({ name, count }));

    return (
        <div className="max-w-5xl mx-auto p-4 sm:p-6 min-h-full space-y-6">
            <div>
                <h2 className="text-xl font-light tracking-widest uppercase text-white mb-2">System Dashboard</h2>
                <p className="text-xs tracking-widest uppercase text-slate-500">Aggregate civic reporting statistics.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#151518] rounded-xl border border-slate-800 p-6 flex flex-col justify-between">
                    <h3 className="text-[10px] uppercase tracking-widest text-slate-500">Total Issues</h3>
                    <p className="text-4xl font-light text-white mt-4">{stats.total}</p>
                </div>
                <div className="bg-[#151518] rounded-xl border border-slate-800 p-6 flex flex-col justify-between">
                    <h3 className="text-[10px] uppercase tracking-widest text-slate-500">Resolved</h3>
                    <p className="text-4xl font-light text-emerald-400 mt-4">{stats.resolved}</p>
                </div>
                <div className="bg-[#151518] rounded-xl border border-slate-800 p-6 flex flex-col justify-between">
                    <h3 className="text-[10px] uppercase tracking-widest text-slate-500">Resolution Rate</h3>
                    <div className="text-4xl font-light text-white mt-4">{(stats.resolutionRate * 100).toFixed(1)}<span className="text-lg text-indigo-400">%</span></div>
                    <div className="h-1 w-full bg-slate-800 rounded-full mt-4 overflow-hidden">
                        <div className="h-full bg-indigo-500 transition-all duration-1000" style={{width: `${Math.max(stats.resolutionRate * 100, 2)}%`}}></div>
                    </div>
                </div>
            </div>

            <div className="bg-[#0F0F12] p-6 rounded-xl border border-slate-800 shadow-inner relative overflow-hidden">
                <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(#1F2937 1px, transparent 1px)', backgroundSize: '24px 24px'}}></div>
                <h3 className="text-[10px] uppercase tracking-[0.2em] font-bold text-indigo-400 mb-6 relative z-10">Issues by Category</h3>
                <div className="h-64 w-full relative z-10" style={{ minWidth: 0, minHeight: 0 }}>
                    <ResponsiveContainer width="100%" height={256} minWidth={1} minHeight={1}>
                        <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1F2937" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} stroke="#6B7280" tick={{fontSize: 10, fill: '#6B7280', textTransform: 'uppercase'}} />
                            <YAxis axisLine={false} tickLine={false} stroke="#6B7280" tick={{fontSize: 10, fill: '#6B7280'}} />
                            <Tooltip cursor={{ fill: '#1A1A1F' }} contentStyle={{ borderRadius: '8px', border: '1px solid #1F2937', backgroundColor: '#0A0A0B', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.3)', color: '#fff' }} itemStyle={{color: '#818cf8'}} />
                            <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {stats.zoneRiskSignals && stats.zoneRiskSignals.length > 0 && (
                <div className="bg-[#0F0F12] p-6 rounded-xl border border-slate-800 shadow-inner">
                    <h3 className="text-[10px] uppercase tracking-[0.2em] font-bold text-rose-500 mb-6">Recurrence Hotspots (Tier 1 AI)</h3>
                    <div className="space-y-4">
                        {stats.zoneRiskSignals.map((signal: any) => (
                            <div key={signal.id} className="p-4 bg-[#111114] border-l-2 border-rose-500 rounded-r-lg flex flex-col gap-3">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <div className="text-xs uppercase tracking-widest font-bold text-white mb-1"><span className="text-rose-500">{signal.category}</span> Spike Detected</div>
                                        <div className="text-[10px] text-slate-500">{signal.reportCount} reports in last {signal.windowDays} days</div>
                                    </div>
                                    <button 
                                        onClick={() => analyzeZone(signal.id)}
                                        disabled={analyzingZone === signal.id}
                                        className="text-[10px] uppercase tracking-widest font-bold bg-[#1A1A1F] text-indigo-400 border border-slate-700 px-3 py-1.5 rounded hover:bg-[#25252b] transition-colors disabled:opacity-50 flex items-center"
                                    >
                                        {analyzingZone === signal.id ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Brain className="w-3 h-3 mr-1" />}
                                        Deep Analysis
                                    </button>
                                </div>
                                
                                {zoneInsights[signal.id] && (
                                    <div className="mt-2 text-sm bg-[#0A0A0B] p-4 rounded border border-slate-800 relative">
                                        <div className="absolute -top-2 left-3 bg-[#0A0A0B] text-indigo-400 text-[9px] font-bold px-1.5 rounded uppercase tracking-widest border border-slate-800">AI Predictive Analysis</div>
                                        <div className="mb-2 text-[10px] uppercase tracking-widest text-slate-500">Risk Level: <span className="text-rose-500 font-bold">{zoneInsights[signal.id].riskLevel}</span></div>
                                        <div className="text-slate-300 italic font-serif text-sm">"{zoneInsights[signal.id].rationale}"</div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
