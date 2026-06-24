import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { db, seedDb, Issue, Verification } from './src/server/db';
import { classifyIssue, generateNarratorStatus, getPredictiveRiskTier2, generateEmbedding } from './src/server/ai';
import { deduplicateIssue, updateTrustAndPriority, computeZoneRisks } from './src/server/logic';
import { randomUUID } from 'crypto';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Initialize DB and compute initial heuristics
seedDb();
computeZoneRisks();
db.issues.forEach(i => updateTrustAndPriority(i.id));

// ================= API ROUTES =================

app.get('/api/config', (req, res) => {
    res.json({ mapsApiKey: process.env.MAPS_API_KEY || '' });
});

// Get all issues
app.get('/api/issues', (req, res) => {
    res.json(db.issues);
});

// Get specific issue logic
app.get('/api/issues/:id', (req, res) => {
    const issue = db.issues.find(i => i.id === req.params.id);
    if (!issue) return res.status(404).json({ error: 'Not found' });
    
    const verifications = db.verifications.filter(v => v.issueId === issue.id);
    res.json({ issue, verifications });
});

app.get('/api/stats', (req, res) => {
    const total = db.issues.length;
    const resolved = db.issues.filter(i => i.status === 'RESOLVED').length;
    const byCategory = db.issues.reduce((acc, i) => {
        acc[i.category] = (acc[i.category] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    res.json({
        total,
        resolved,
        resolutionRate: total === 0 ? 0 : resolved / total,
        byCategory,
        zoneRiskSignals: db.zoneRiskSignals
    });
});

app.get('/api/zone-risk/:id', async (req, res) => {
    const signal = db.zoneRiskSignals.find(s => s.id === req.params.id);
    if (!signal) return res.status(404).json({ error: 'Not found' });
    
    // Tier 2 predictive logic (AI generation for rationale)
    const riskData = await getPredictiveRiskTier2(signal.reportCount, signal.category, signal.windowDays);
    res.json({ signal, ...riskData });
});

// Submit a new issue
app.post('/api/issues', async (req, res) => {
    try {
        const { description, lat, lng, mediaUrl, reporterId } = req.body;
        
        // 1. Classify with Gemini Vision
        const classification = await classifyIssue(mediaUrl, description);
        
        // Compute embedding once for the new issue
        const embedding = await generateEmbedding(description || '');
        
        const newIssue: Partial<Issue> = {
            category: classification.category as any,
            severity: classification.severity,
            description,
            lat,
            lng,
            mediaUrl,
            status: 'REPORTED',
            reporterId: reporterId || 'reporter_anon',
            createdAt: new Date().toISOString(),
            embedding
        };

        // 2. Deduplicate
        const matchId = await deduplicateIssue(newIssue);
        
        if (matchId) {
            const parent = db.issues.find(i => i.id === matchId);
            if (parent && !parent.clusterId) {
                parent.clusterId = `cluster_${matchId}`;
            }

            // Merge into existing issue as verification
            const verify: Verification = {
                id: randomUUID(),
                issueId: matchId,
                reporterId: reporterId || 'reporter_anon',
                vote: true,
                weight: db.reporters.find(r => r.id === (reporterId || 'reporter_anon'))?.trustScore || 0.4,
                createdAt: new Date().toISOString()
            };
            db.verifications.push(verify);
            updateTrustAndPriority(matchId);
            
            // Store the child report too so UI can show the cluster
            const childIssue: Issue = {
                ...(newIssue as Issue),
                id: randomUUID(),
                priorityScore: 0,
                clusterId: parent ? parent.clusterId : null,
                recurrenceFlag: false,
                verifiedScore: 0
            };
            db.issues.push(childIssue);

            res.json({ merged: true, clusterId: parent?.clusterId });
            return;
        }

        // Create new issue
        const issueId = randomUUID();
        const activeIssue: Issue = {
            ...(newIssue as Issue),
            id: issueId,
            priorityScore: 0,
            clusterId: null,
            recurrenceFlag: false,
            verifiedScore: 0
        };

        db.issues.push(activeIssue);
        updateTrustAndPriority(issueId);
        computeZoneRisks(); // Trigger zone tracking
        
        res.json({ merged: false, issue: activeIssue });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Server error parsing issue' });
    }
});

// Add verification
app.post('/api/issues/:id/verify', (req, res) => {
    const { vote, reporterId } = req.body;
    const issueId = req.params.id;
    
    const reporter = db.reporters.find(r => r.id === reporterId) || db.reporters.find(r => r.id === 'reporter_anon')!;
    
    const verify: Verification = {
        id: randomUUID(),
        issueId,
        reporterId: reporter.id,
        vote,
        weight: reporter.trustScore,
        createdAt: new Date().toISOString()
    };
    
    db.verifications.push(verify);
    updateTrustAndPriority(issueId);
    
    res.json({ success: true, verifiedScore: db.issues.find(i => i.id === issueId)?.verifiedScore });
});

// Update status
app.patch('/api/issues/:id/status', async (req, res) => {
    const { status } = req.body;
    const issueId = req.params.id;
    
    const issue = db.issues.find(i => i.id === issueId);
    if (!issue) return res.status(404).json({ error: 'Not found' });
    
    const oldStatus = issue.status;
    issue.status = status;
    
    // Narrator polish (AI generated status update)
    if (oldStatus !== status) {
        issue.narratorStatus = await generateNarratorStatus(issue.category, oldStatus, status);
        
        // Update trust score logic if resolved
        if (status === 'RESOLVED') {
            const verifications = db.verifications.filter(v => v.issueId === issueId);
            const verifiedPos = verifications.filter(v => v.vote).reduce((a,b)=>a+b.weight, 0);
            const verifiedNeg = verifications.filter(v => !v.vote).reduce((a,b)=>a+b.weight, 0);
            
            // Ties (including 0 confirm / 0 dispute) default to confirmed — accepted heuristic limitation for MVP scope.
            const isActuallyConfirmed = verifiedPos >= verifiedNeg;
            
            for (const v of verifications) {
                const rep = db.reporters.find(r => r.id === v.reporterId);
                if (rep) {
                    if (v.vote === isActuallyConfirmed) {
                        rep.trustScore = Math.min(1.0, rep.trustScore + 0.05);
                        rep.accurateReports++;
                    } else {
                        rep.trustScore = Math.max(0.0, rep.trustScore - 0.1);
                        rep.falseReports++;
                    }
                }
            }
        }
    }
    
    res.json({ success: true, narratorStatus: issue.narratorStatus });
});


// Vite middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.post('/api/log-error', express.json(), (req, res) => {
    fs.appendFileSync('client-error.log', JSON.stringify(req.body) + '\n');
    res.json({ ok: true });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
