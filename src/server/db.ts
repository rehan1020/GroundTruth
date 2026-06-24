import { randomUUID } from 'crypto';

export type IssueCategory = 'POTHOLE' | 'LEAK' | 'STREETLIGHT' | 'WASTE' | 'OTHER';
export type IssueStatus = 'REPORTED' | 'VERIFIED' | 'IN_PROGRESS' | 'RESOLVED';

export interface Issue {
  id: string;
  category: IssueCategory;
  severity: number;
  description: string;
  lat: number;
  lng: number;
  mediaUrl: string; // base64 or URL
  status: IssueStatus;
  priorityScore: number;
  clusterId: string | null;
  recurrenceFlag: boolean;
  reporterId: string;
  createdAt: string;
  verifiedScore: number; // dynamically calculated from verifications
  narratorStatus?: string; // from the Narrator
  embedding?: number[];
}

export interface Verification {
  id: string;
  issueId: string;
  reporterId: string;
  vote: boolean;
  weight: number;
  createdAt: string;
}

export interface Reporter {
  id: string;
  name: string;
  trustScore: number;
  accurateReports: number;
  falseReports: number;
}

export interface ZoneRiskSignal {
  id: string;
  geoCellId: string;
  category: IssueCategory;
  reportCount: number;
  windowDays: number;
  recurrenceRate: number;
}

export const db = {
  issues: [] as Issue[],
  verifications: [] as Verification[],
  reporters: [] as Reporter[],
  zoneRiskSignals: [] as ZoneRiskSignal[],
};

// Seed data
export function seedDb() {
  db.reporters = [
    { id: 'reporter_high_trust', name: 'Alice (Trusted)', trustScore: 0.9, accurateReports: 20, falseReports: 1 },
    { id: 'reporter_med_trust', name: 'Bob (Average)', trustScore: 0.5, accurateReports: 3, falseReports: 1 },
    { id: 'reporter_low_trust', name: 'Charlie (Spammer)', trustScore: 0.1, accurateReports: 1, falseReports: 10 },
    { id: 'reporter_anon', name: 'Anonymous', trustScore: 0.4, accurateReports: 0, falseReports: 0 },
  ];

  db.issues = [
    {
      id: 'issue_1',
      category: 'POTHOLE',
      severity: 4,
      description: 'Deep pothole on main street, very dangerous.',
      lat: 28.6139,
      lng: 77.2090,
      mediaUrl: '',
      status: 'VERIFIED',
      priorityScore: 3.5,
      clusterId: 'cluster_1',
      recurrenceFlag: true,
      reporterId: 'reporter_high_trust',
      createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
      verifiedScore: 0.9,
    },
    {
      id: 'issue_2',
      category: 'STREETLIGHT',
      severity: 2,
      description: 'Streetlight flickering at night.',
      lat: 28.6149,
      lng: 77.2100,
      mediaUrl: '',
      status: 'REPORTED',
      priorityScore: 1.0,
      clusterId: null,
      recurrenceFlag: false,
      reporterId: 'reporter_med_trust',
      createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      verifiedScore: 0,
    },
    {
      id: 'issue_3',
      category: 'LEAK',
      severity: 5,
      description: 'Major water pipe burst flooding the street.',
      lat: 28.6129,
      lng: 77.2080,
      mediaUrl: '',
      status: 'IN_PROGRESS',
      priorityScore: 4.8,
      clusterId: null,
      recurrenceFlag: false,
      reporterId: 'reporter_high_trust',
      createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
      verifiedScore: 1.4,
    },
    {
      id: 'issue_4',
      category: 'WASTE',
      severity: 3,
      description: 'Trash cans overflowing in the park.',
      lat: 28.6159,
      lng: 77.2110,
      mediaUrl: '',
      status: 'REPORTED',
      priorityScore: 1.5,
      clusterId: null,
      recurrenceFlag: true,
      reporterId: 'reporter_low_trust',
      createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
      verifiedScore: 0.1,
    },
    // Seed issue 5 (same zone as issue 1 for testing hotspot)
    {
       id: 'issue_5',
       category: 'POTHOLE',
       severity: 3,
       description: 'Small pothole forming near the old one.',
       lat: 28.6138,
       lng: 77.2091,
       mediaUrl: '',
       status: 'REPORTED',
       priorityScore: 1.5,
       clusterId: 'cluster_1',
       recurrenceFlag: false,
       reporterId: 'reporter_med_trust',
       createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
       verifiedScore: 0,
    },
    {
        id: 'issue_6',
        category: 'POTHOLE',
        severity: 4,
        description: 'Another bad crater in the road.',
        lat: 28.6137,
        lng: 77.2089,
        mediaUrl: '',
        status: 'VERIFIED',
        priorityScore: 2.0,
        clusterId: null,
        recurrenceFlag: false,
        reporterId: 'reporter_med_trust',
        createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
        verifiedScore: 0.5,
    },
    {
        id: 'issue_7',
        category: 'OTHER',
        severity: 2,
        description: 'Graffiti on the community center wall.',
        lat: 28.6171,
        lng: 77.2130,
        mediaUrl: '',
        status: 'RESOLVED',
        priorityScore: 0,
        clusterId: null,
        recurrenceFlag: false,
        reporterId: 'reporter_high_trust',
        createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
        verifiedScore: 0.9,
    },
    {
        id: 'issue_8',
        category: 'LEAK',
        severity: 3,
        description: 'Fire hydrant dripping water constantly.',
        lat: 28.6161,
        lng: 77.2120,
        mediaUrl: '',
        status: 'REPORTED',
        priorityScore: 1.5,
        clusterId: null,
        recurrenceFlag: false,
        reporterId: 'reporter_anon',
        createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
        verifiedScore: 0,
    }
  ];
}
