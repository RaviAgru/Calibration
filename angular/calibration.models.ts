export type ProcessStatusVariant = 'neutral' | 'warning' | 'success' | 'error';

export interface CalibrationProcess {
  id: string;
  name: string;
  createdOn: string;            // ISO date
  status: string;
  statusVariant: ProcessStatusVariant;
  addedLabel: 'Added' | 'Calibrated';
  added: number;
  total: number;
  lobbies: number;
  lobbiesCalibrated?: number;
  deviation: number | null;     // percent; null = not started
  anomalies: number | null;
}

export interface CalibrationParameterColumn {
  id: string;
  label: string;
  ratingScale: number[];        // e.g. [1,2,3,4,5]
}

export interface Employee {
  id: string;
  name: string;
  imageUrl: string | null;
  jobTitle?: string;
  jobCode?: string;
  ratings: Record<string, number>;  // keyed by CalibrationParameterColumn.id
  commentCount: number;
}

export interface DistributionStats {
  averageRating: number;
  standardDeviation: number;
  normalization: number;        // 0–100
  deviationVsTarget?: number;   // 0–100
}

export interface DistributionPoint { x: number; y: number; }
export interface DistributionData {
  ideal: DistributionPoint[];
  current: DistributionPoint[];
  xAxisLabels: number[];
  stats: DistributionStats;
}

export interface Lobby {
  id: string;
  name: string;
  createdOn: string;
  status: string;
  statusVariant: ProcessStatusVariant;
  added: number;
  total: number;
  lobbiesCalibrated?: number;
  moderator: { name: string; imageUrl: string | null };
  deviation: number | null;
  anomalies: number | null;
}

export interface Attachment {
  id?: string;
  name: string;
  ext: string;
  url?: string;
  sizeKb?: number;
}

export interface Comment {
  id: string;
  author: string;
  authorImageUrl: string | null;
  time: string;
  edited?: boolean;
  badge?: 'confidential' | 'pinned';
  text: string;
  attachments: Attachment[];
  replies?: Comment[];
}

export type AuditAction =
  | 'rating-changed'
  | 'comment-added'
  | 'rating-submitted'
  | 'employee-added'
  | 'cycle-published';

export interface AuditEntry {
  id: string;
  action: AuditAction;
  actionLabel: string;
  details: string;              // HTML-safe formatted detail
  reason?: string;              // taxonomy chip
  actor: string;
  time: string;
}

export interface RatingChange {
  employeeId: string;
  parameterId: string;
  newValue: number;
}

export interface RowAction {
  employeeId: string;
  kind: 'open-comments' | 'open-audit' | 'more';
}
