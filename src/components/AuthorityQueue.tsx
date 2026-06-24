import { useState, useEffect } from 'react';
import { api } from '../lib/api';
import { Issue } from '../types';
import { AlertCircle, CheckCircle, Clock } from 'lucide-react';

export function AuthorityQueue() {
    const [issues, setIssues] = useState<Issue[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 5000);
        return () => clearInterval(interval);
    }, []);

    const loadData = async () => {
        const data = await api.getIssues();
        // PriorityRanker: sorted by priorityScore descending
        setIssues(data.sort((a,b) => b.priorityScore - a.priorityScore));
        setLoading(false);
    };

    const handleStatusChange = async (id: string, status: string) => {
        await api.updateStatus(id, status);
        loadData();
    };

    if (loading) return <div className="p-4 text-center text-slate-500">Loading queue...</div>;

    return (
        <div className="max-w-4xl mx-auto p-4 sm:p-6 min-h-full">
            <div className="flex justify-between items-end mb-6">
                <div>
                    <h2 className="text-xl font-light tracking-widest uppercase text-white mb-2">Authority Queue</h2>
                    <p className="text-xs tracking-widest uppercase text-slate-500">Autonomously prioritized by AI and community trust.</p>
                </div>
            </div>

            <div className="space-y-4">
                {issues.map(issue => (
                    <div key={issue.id} className="bg-[#111114] p-5 rounded-lg border border-slate-800 hover:border-indigo-500/50 transition-colors flex flex-col md:flex-row gap-4">
                        <div className="flex-1">
                            <div className="flex items-center gap-2 mb-3">
                                <span className={`px-2 py-0.5 text-[10px] uppercase tracking-widest font-bold rounded border ${
                                    issue.severity === 5 ? 'bg-rose-500/10 text-rose-500 border-rose-500/30' :
                                    issue.severity === 4 ? 'bg-amber-500/10 text-amber-500 border-amber-500/30' :
                                    'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                                }`}>
                                    Sev {issue.severity}/5
                                </span>
                                <span className="bg-[#1A1A1F] border border-slate-700 text-slate-300 px-2 py-0.5 text-[10px] uppercase tracking-widest font-bold rounded">
                                    {issue.category}
                                </span>
                                {issue.recurrenceFlag && (
                                    <span className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-2 py-0.5 text-[10px] uppercase tracking-widest font-bold rounded flex items-center">
                                        <AlertCircle className="w-3 h-3 mr-1" /> Hotspot
                                    </span>
                                )}
                            </div>
                            
                            <p className="text-white text-sm font-medium mb-1 truncate">{issue.description}</p>
                            
                            <div className="text-[10px] uppercase tracking-widest text-slate-500 flex items-center gap-4 mt-3">
                                <div><strong className="text-slate-400">Priority:</strong> {issue.priorityScore.toFixed(2)}</div>
                                <div><strong className="text-slate-400">Trust Index:</strong> {issue.verifiedScore.toFixed(2)}</div>
                                <div><strong className="text-slate-400">Date:</strong> {new Date(issue.createdAt).toLocaleDateString()}</div>
                            </div>

                            {issue.narratorStatus && (
                                <div className="mt-4 p-3 bg-indigo-950/20 text-indigo-300 rounded border border-indigo-500/20 relative">
                                    <span className="absolute -top-2 left-2 bg-indigo-950 text-indigo-400 text-[9px] uppercase tracking-widest font-bold px-1.5 border border-indigo-500/30 rounded">AI NARRATOR</span>
                                    <span className="italic text-xs font-serif leading-relaxed">"{issue.narratorStatus}"</span>
                                </div>
                            )}
                        </div>
                        
                        <div className="md:w-48 shrink-0 border-t md:border-t-0 md:border-l border-slate-800 pt-4 md:pt-0 md:pl-4 flex flex-col justify-center">
                            <label className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-2">Set Status</label>
                            <select 
                                value={issue.status}
                                onChange={(e) => handleStatusChange(issue.id, e.target.value)}
                                className="block w-full text-xs font-bold uppercase tracking-widest bg-[#1A1A1F] border border-slate-700 text-slate-300 rounded px-3 py-2 focus:ring-1 focus:ring-indigo-500/50 focus:border-indigo-500/50"
                            >
                                <option value="REPORTED">Reported</option>
                                <option value="VERIFIED">Verified</option>
                                <option value="IN_PROGRESS">In Progress</option>
                                <option value="RESOLVED">Resolved</option>
                            </select>
                            
                            {issue.status === 'RESOLVED' && <div className="mt-3 text-[10px] uppercase tracking-widest text-emerald-500 font-bold flex items-center"><CheckCircle className="w-3 h-3 mr-1"/> Closed</div>}
                        </div>
                    </div>
                ))}
                
                {issues.length === 0 && <div className="text-center py-10 text-slate-500 text-xs tracking-widest uppercase">No active issues in queue.</div>}
            </div>
        </div>
    );
}
