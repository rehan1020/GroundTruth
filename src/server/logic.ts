import { db, Issue, Reporter, Verification } from './db';
import { findSimilarIssueWithEmbeddings } from './ai';

function getDistanceInMeters(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI/180; // φ, λ in radians
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; 
}

// HEURISTIC, not ML-trained
export async function deduplicateIssue(newIssue: Partial<Issue>): Promise<string | null> {
    // Step A: cheap filter - geo-radius query (100m), same category, status != RESOLVED
    const candidates = db.issues.filter(i => 
        i.category === newIssue.category &&
        i.status !== 'RESOLVED' &&
        getDistanceInMeters(i.lat, i.lng, newIssue.lat!, newIssue.lng!) <= 100
    );

    if (candidates.length === 0) return null;

    // Step B: Gemini embeddings on description text using pre-computed embeddings
    const descriptions = candidates.map(c => ({ id: c.id, embedding: c.embedding }));
    const bestMatchId = await findSimilarIssueWithEmbeddings(newIssue.embedding || [], descriptions);
    
    return bestMatchId;
}

// HEURISTIC
export function updateTrustAndPriority(issueId: string) {
    const issue = db.issues.find(i => i.id === issueId);
    if (!issue) return;

    const verifications = db.verifications.filter(v => v.issueId === issueId);
    
    let verifiedScore = 0;
    for (const v of verifications) {
        verifiedScore += v.vote ? v.weight : -v.weight;
    }
    
    issue.verifiedScore = verifiedScore;

    // Normalize verified score between -1 and 1 roughly, or we just cap it
    // 0 = 0.5 multiplier, 1.0 = 1.0 multiplier, -1.0 = 0 multiplier
    let normalizedVerifiedScore = Math.max(-1, Math.min(1, verifiedScore));

    // PriorityRanker formula
    // priorityScore = severity * (0.5 + 0.5 * normalizedVerifiedScore) * (recurrenceFlag ? 1.3 : 1.0)
    
    issue.priorityScore = issue.severity * (0.5 + 0.5 * normalizedVerifiedScore) * (issue.recurrenceFlag ? 1.3 : 1.0);
}

// HEURISTIC
export function computeZoneRisks() {
    // Tier 1 logic: count issues same category within geo-cell in last 60 days
    const windowDays = 60;
    const now = Date.now();
    
    const issuesInWindow = db.issues.filter(i => {
        const diff = now - new Date(i.createdAt).getTime();
        return diff <= windowDays * 86400000;
    });

    const grid = new Map<string, Issue[]>();
    for (const i of issuesInWindow) {
        // Simple ~500m grid by rounding lat/long
        // 1 degree lat ~ 111km. 0.005 degree ~ 555m
        const cellLat = Math.round(i.lat / 0.005) * 0.005;
        const cellLng = Math.round(i.lng / 0.005) * 0.005;
        const cellId = `${cellLat.toFixed(3)}_${cellLng.toFixed(3)}_${i.category}`;

        if (!grid.has(cellId)) grid.set(cellId, []);
        grid.get(cellId)!.push(i);
    }

    db.zoneRiskSignals = [];

    for (const [cellId, issues] of grid.entries()) {
        if (issues.length >= 3) {
            // Flag as recurrent
            issues.forEach(i => i.recurrenceFlag = true);
            db.zoneRiskSignals.push({
                id: `risk_${cellId}`,
                geoCellId: cellId,
                category: issues[0].category,
                reportCount: issues.length,
                windowDays: windowDays,
                recurrenceRate: issues.length / windowDays
            });
        }
    }

    // Recompute priorities for affected issues
    for (const i of db.issues) {
        if (i.recurrenceFlag) {
            updateTrustAndPriority(i.id);
        }
    }
}
