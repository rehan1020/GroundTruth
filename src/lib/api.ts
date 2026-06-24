import { Issue, Verification, ZoneRiskSignal } from '../types';

const handleRes = async (res: Response) => {
    if (!res.ok) {
        throw new Error(`API error ${res.status}`);
    }
    const text = await res.text();
    try {
        return JSON.parse(text);
    } catch (e) {
        console.error("Failed to parse JSON response:", text);
        throw e;
    }
};

export const api = {
    getConfig: async (): Promise<{mapsApiKey: string}> => {
        const res = await fetch('/api/config', { cache: 'no-store' });
        return handleRes(res);
    },
    getIssues: async (): Promise<Issue[]> => {
        const res = await fetch('/api/issues', { cache: 'no-store' });
        return handleRes(res);
    },
    getIssueDetails: async (id: string): Promise<{issue: Issue, verifications: Verification[]}> => {
        const res = await fetch(`/api/issues/${id}`, { cache: 'no-store' });
        return handleRes(res);
    },
    getStats: async (): Promise<{total: number, resolved: number, resolutionRate: number, byCategory: Record<string, number>, zoneRiskSignals: ZoneRiskSignal[]}> => {
        const res = await fetch('/api/stats', { cache: 'no-store' });
        return handleRes(res);
    },
    getZoneRisk: async (id: string) => {
        const res = await fetch(`/api/zone-risk/${id}`, { cache: 'no-store' });
        return handleRes(res);
    },
    submitReport: async (data: { description?: string, lat: number, lng: number, mediaUrl: string }): Promise<{merged: boolean, issue?: Issue, clusterId?: string}> => {
        const res = await fetch('/api/issues', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return handleRes(res);
    },
    verifyIssue: async (id: string, vote: boolean): Promise<{success: boolean, verifiedScore: number}> => {
        const res = await fetch(`/api/issues/${id}/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ vote, reporterId: 'reporter_anon' })
        });
        return handleRes(res);
    },
    updateStatus: async (id: string, status: string): Promise<{success: boolean, narratorStatus?: string}> => {
        const res = await fetch(`/api/issues/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        return handleRes(res);
    }
}
