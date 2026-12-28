import { Component, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, BehaviorSubject, of, combineLatest, map } from 'rxjs';
import {
  CalibrationParameterColumn,
  Employee,
  Lobby,
  DistributionData,
  RatingChange,
  Comment,
  AuditEntry,
} from '../../calibration.models';

type Tab = 'employees' | 'lobbies';
type SubFilter = 'all' | 'pending' | 'pubEvaluator' | 'pubEmployee';

@Component({
  selector: 'app-calibration-landing-page',
  templateUrl: './calibration-landing-page.component.html',
  styleUrls: ['./calibration-landing-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalibrationLandingPageComponent {
  cycleId = '';

  activeTab: Tab = 'employees';
  activeSubFilter: SubFilter = 'all';
  postCalibration = true;

  // TODO_DATA: replace with CalibrationService calls
  readonly columns$: Observable<CalibrationParameterColumn[]> = of([
    { id: 'performance', label: 'Is Employee good at performance', ratingScale: [1, 2, 3, 4, 5] },
    { id: 'potential',   label: 'Is Employee good at potential',   ratingScale: [1, 2, 3, 4, 5] },
    { id: 'overall',     label: 'Employee rating',                 ratingScale: [1, 2, 3, 4, 5] },
  ]);

  private readonly employeesSubject = new BehaviorSubject<Employee[]>([
    { id: 'DBHQ-707', name: "Declan O'Connell", imageUrl: 'https://i.pravatar.cc/64?img=12', ratings: { performance: 4, potential: 4, overall: 4 }, commentCount: 3 },
    { id: 'DBHQ-708', name: 'Aisha Patel',      imageUrl: 'https://i.pravatar.cc/64?img=47', ratings: { performance: 5, potential: 4, overall: 5 }, commentCount: 0 },
    { id: 'DBHQ-709', name: 'Marcus Chen',      imageUrl: 'https://i.pravatar.cc/64?img=15', ratings: { performance: 3, potential: 3, overall: 3 }, commentCount: 1 },
    { id: 'DBHQ-710', name: 'Priya Sharma',     imageUrl: 'https://i.pravatar.cc/64?img=49', ratings: { performance: 4, potential: 5, overall: 4 }, commentCount: 0 },
    { id: 'DBHQ-711', name: 'James Walker',     imageUrl: 'https://i.pravatar.cc/64?img=18', ratings: { performance: 2, potential: 3, overall: 2 }, commentCount: 2 },
  ]);
  readonly employees$ = this.employeesSubject.asObservable();

  readonly distribution$: Observable<DistributionData> = combineLatest([
    this.employees$,
    of(this.postCalibration),
  ]).pipe(
    map(([emps]) => this.computeDistribution(emps.map(e => e.ratings['overall'])))
  );

  readonly lobbies$: Observable<Lobby[]> = of([
    { id: 'l1', name: 'Engineering — IC Levels', createdOn: '2025-02-10', status: 'In Progress', statusVariant: 'warning', added: 50, total: 100, lobbiesCalibrated: 2, moderator: { name: 'Sarah Chen',  imageUrl: 'https://i.pravatar.cc/40?img=20' }, deviation: 15, anomalies: 12 },
    { id: 'l2', name: 'Engineering — Managers',  createdOn: '2025-02-10', status: 'In Progress', statusVariant: 'warning', added: 30, total: 80,  moderator: { name: 'David Kim',   imageUrl: 'https://i.pravatar.cc/40?img=21' }, deviation: 49, anomalies: 25 },
    { id: 'l3', name: 'Sales — APAC Region',     createdOn: '2025-02-10', status: 'Completed',   statusVariant: 'success', added: 60, total: 60,  moderator: { name: 'Priya Sharma',imageUrl: 'https://i.pravatar.cc/40?img=22' }, deviation: 8,  anomalies: 5  },
    { id: 'l4', name: 'Product — All Bands',     createdOn: '2025-02-10', status: 'In Progress', statusVariant: 'warning', added: 20, total: 90,  moderator: { name: 'Marcus Walker',imageUrl: 'https://i.pravatar.cc/40?img=23' }, deviation: 2,  anomalies: 8  },
    { id: 'l5', name: 'Customer Success',        createdOn: '2025-02-10', status: 'Creating...', statusVariant: 'neutral', added: 0,  total: 50,  moderator: { name: 'Aisha Patel', imageUrl: 'https://i.pravatar.cc/40?img=24' }, deviation: null, anomalies: null },
  ]);

  // Panels
  commentPanelOpen = false;
  auditPanelOpen = false;
  activeEmployee: Employee | null = null;
  // TODO_DATA: replace with CalibrationService.getComments / .getAuditLog
  comments: Comment[] = [];
  auditEntries: AuditEntry[] = [];

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly cd: ChangeDetectorRef,
  ) {
    this.cycleId = this.route.snapshot.paramMap.get('cycleId') ?? '';
  }

  setTab(tab: Tab): void { this.activeTab = tab; }
  setSubFilter(f: SubFilter): void { this.activeSubFilter = f; }

  onRatingChange(change: RatingChange): void {
    const emps = this.employeesSubject.value.map(e =>
      e.id === change.employeeId
        ? { ...e, ratings: { ...e.ratings, [change.parameterId]: change.newValue } }
        : e
    );
    this.employeesSubject.next(emps);
  }

  openComments(employeeId: string): void {
    this.activeEmployee = this.employeesSubject.value.find(e => e.id === employeeId) ?? null;
    // TODO_DATA: this.commentService.list(cycleId, employeeId).subscribe(...)
    this.comments = this.mockComments(employeeId);
    this.commentPanelOpen = true;
    this.auditPanelOpen = false;
    this.cd.markForCheck();
  }

  openAudit(employeeId: string): void {
    this.activeEmployee = this.employeesSubject.value.find(e => e.id === employeeId) ?? null;
    this.auditEntries = this.mockAudit(employeeId);
    this.auditPanelOpen = true;
    this.commentPanelOpen = false;
    this.cd.markForCheck();
  }

  closePanels(): void {
    this.commentPanelOpen = false;
    this.auditPanelOpen = false;
  }

  openLobby(lobby: Lobby): void {
    this.router.navigate(['/calibration', this.cycleId, 'lobby', lobby.id]);
  }

  togglePostCalibration(value: boolean): void {
    this.postCalibration = value;
    // re-emit to recompute distribution if needed
    this.employeesSubject.next(this.employeesSubject.value);
  }

  trackEmployeeById = (_: number, e: Employee) => e.id;
  trackLobbyById    = (_: number, l: Lobby)   => l.id;

  // — Stats —
  private computeDistribution(ratings: number[]): DistributionData {
    if (!ratings.length) {
      return { ideal: [], current: [], xAxisLabels: [1,2,3,4,5], stats: { averageRating: 0, standardDeviation: 0, normalization: 0 } };
    }
    const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;
    const sd = Math.sqrt(ratings.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / ratings.length);
    const ideal: { x: number; y: number }[] = [];
    const current: { x: number; y: number }[] = [];
    for (let i = 0; i <= 80; i++) {
      const x = 1 + (5 - 1) * (i / 80);
      ideal.push({ x, y: this.gaussian(x, 3, 0.9) });
      current.push({ x, y: this.gaussian(x, avg, Math.max(sd, 0.5)) });
    }
    return {
      ideal, current, xAxisLabels: [1,2,3,4,5],
      stats: {
        averageRating: +avg.toFixed(2),
        standardDeviation: +sd.toFixed(2),
        normalization: Math.max(0, Math.min(100, 100 - Math.abs(avg - 3) * 20)),
      },
    };
  }
  private gaussian(x: number, mean: number, sd: number): number {
    return Math.exp(-Math.pow(x - mean, 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
  }

  // — Mock data (replace with services) —
  private mockComments(empId: string): Comment[] {
    if (empId !== 'DBHQ-707') return [];
    return [
      { id: 'c1', author: 'Sarah Chen',  authorImageUrl: 'https://i.pravatar.cc/40?img=44', time: '2 days ago', badge: 'confidential',
        text: 'Strong delivery on Q3 OKRs. Consider whether the 4 fairly reflects scope expansion mid-cycle.',
        attachments: [{ name: 'Q3_OKR_Review', ext: '.pdf' }], replies: [] },
      { id: 'c2', author: 'David Kim',   authorImageUrl: 'https://i.pravatar.cc/40?img=18', time: '1 day ago',
        text: 'Reviewed peer feedback — all positive signals on collaboration. Holding at 4.',
        attachments: [{ name: 'Peer_Feedback_Summary', ext: '.pdf' }],
        replies: [{
          id: 'r1', author: 'Sarah Chen', authorImageUrl: 'https://i.pravatar.cc/40?img=44', time: '20 hrs ago',
          text: 'Thanks @DavidKim — the peer signal alignment is convincing. Logging this in audit.',
          attachments: []
        }] },
      { id: 'c3', author: 'You',         authorImageUrl: 'https://i.pravatar.cc/40?img=12', time: '3 hrs ago', edited: true,
        text: 'Department avg is 3.8 — this rating sits above cohort. Documented for calibration meeting. @SarahChen please confirm the rationale taxonomy.',
        attachments: [{ name: 'Cohort_Distribution', ext: '.pdf' }], replies: [] },
    ];
  }
  private mockAudit(_empId: string): AuditEntry[] {
    return [
      { id: 'a1', action: 'rating-changed', actionLabel: 'Rating changed',
        details: 'Overall Rating <span class="rating-old">3</span> → <span class="rating-new">4</span>',
        reason: 'Evidence not initially available', actor: 'Sarah Chen (HRBP)', time: '2 hours ago' },
      { id: 'a2', action: 'comment-added', actionLabel: 'Comment added',
        details: 'Department avg is 3.8 — this rating sits above cohort.',
        actor: 'You', time: '3 hours ago' },
      { id: 'a3', action: 'rating-submitted', actionLabel: 'Rating submitted (pre-work)',
        details: 'Performance <span class="rating-new">4</span> · Potential <span class="rating-new">4</span>',
        actor: 'David Kim (Manager)', time: '1 day ago' },
      { id: 'a4', action: 'employee-added', actionLabel: 'Employee added to calibration',
        details: 'Lobby: Engineering — IC Levels',
        actor: 'System', time: '3 days ago' },
    ];
  }
}
