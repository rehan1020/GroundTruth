export type IssueCategory = 'POTHOLE' | 'LEAK' | 'STREETLIGHT' | 'WASTE' | 'OTHER';
export type IssueStatus = 'REPORTED' | 'VERIFIED' | 'IN_PROGRESS' | 'RESOLVED';

export interface Issue {
  id: string;
  category: IssueCategory;
  severity: number;
  description: string;
  lat: number;
  lng: number;
  mediaUrl: string;
  status: IssueStatus;
  priorityScore: number;
  clusterId: string | null;
  recurrenceFlag: boolean;
  reporterId: string;
  createdAt: string;
  verifiedScore: number;
  narratorStatus?: string;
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

export interface ZoneRiskSignal {
  id: string;
  geoCellId: string;
  category: IssueCategory;
  reportCount: number;
  windowDays: number;
  recurrenceRate: number;
}
