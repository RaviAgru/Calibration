import { Component, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, BehaviorSubject, of, combineLatest, map } from 'rxjs';
import {
  CalibrationParameterColumn,
  Employee,
  DistributionData,
  RatingChange,
  Comment,
  AuditEntry,
} from '../../calibration.models';

@Component({
  selector: 'app-lobby-landing-page',
  templateUrl: './lobby-landing-page.component.html',
  styleUrls: ['./lobby-landing-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LobbyLandingPageComponent {
  cycleId = '';
  lobbyId = '';

  // TODO_DATA: replace with CalibrationService.getLobby(cycleId, lobbyId)
  lobbyName = 'Engineering — IC Levels';
  parentProcessName = 'ML Test';
  moderator = { name: 'Sarah Chen', imageUrl: 'https://i.pravatar.cc/40?img=20' };
  sessionDate = '12-Feb-2025, 2:00 PM IST';

  readonly columns$: Observable<CalibrationParameterColumn[]> = of([
    { id: 'performance', label: 'Is Employee good at performance', ratingScale: [1, 2, 3, 4, 5] },
    { id: 'potential',   label: 'Is Employee good at potential',   ratingScale: [1, 2, 3, 4, 5] },
    { id: 'overall',     label: 'Employee rating',                 ratingScale: [1, 2, 3, 4, 5] },
  ]);

  private readonly employeesSubject = new BehaviorSubject<Employee[]>([
    { id: 'DBHQ-707', name: "Declan O'Connell", imageUrl: 'https://i.pravatar.cc/64?img=12', ratings: { performance: 4, potential: 4, overall: 4 }, commentCount: 3 },
    { id: 'DBHQ-708', name: 'Aisha Patel',      imageUrl: 'https://i.pravatar.cc/64?img=47', ratings: { performance: 5, potential: 4, overall: 5 }, commentCount: 0 },
    { id: 'DBHQ-709', name: 'Marcus Chen',      imageUrl: 'https://i.pravatar.cc/64?img=15', ratings: { performance: 3, potential: 3, overall: 3 }, commentCount: 1 },
    { id: 'DBHQ-710', name: 'Priya Sharma',     imageUrl: 'https://i.pravatar.cc/64?img=49', ratings: { performance: 5, potential: 5, overall: 5 }, commentCount: 0 },
  ]);
  readonly employees$ = this.employeesSubject.asObservable();

  postCalibration = true;
  activeSubFilter: 'all' | 'pending' | 'pubEvaluator' | 'pubEmployee' = 'all';

  readonly distribution$: Observable<DistributionData> = combineLatest([
    this.employees$, of(this.postCalibration),
  ]).pipe(map(([emps]) => this.computeDistribution(emps.map(e => e.ratings['overall']))));

  // Panels
  commentPanelOpen = false;
  auditPanelOpen = false;
  activeEmployee: Employee | null = null;
  comments: Comment[] = [];
  auditEntries: AuditEntry[] = [];

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly cd: ChangeDetectorRef,
  ) {
    this.cycleId = this.route.snapshot.paramMap.get('cycleId') ?? '';
    this.lobbyId = this.route.snapshot.paramMap.get('lobbyId') ?? '';
  }

  setSubFilter(f: typeof this.activeSubFilter): void { this.activeSubFilter = f; }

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
    this.comments = []; // TODO_DATA
    this.commentPanelOpen = true;
    this.auditPanelOpen = false;
    this.cd.markForCheck();
  }

  openAudit(employeeId: string): void {
    this.activeEmployee = this.employeesSubject.value.find(e => e.id === employeeId) ?? null;
    this.auditEntries = []; // TODO_DATA
    this.auditPanelOpen = true;
    this.commentPanelOpen = false;
    this.cd.markForCheck();
  }

  closePanels(): void {
    this.commentPanelOpen = false;
    this.auditPanelOpen = false;
  }

  togglePostCalibration(value: boolean): void {
    this.postCalibration = value;
    this.employeesSubject.next(this.employeesSubject.value);
  }

  backToProcess(): void {
    this.router.navigate(['/calibration', this.cycleId]);
  }

  private computeDistribution(ratings: number[]): DistributionData {
    if (!ratings.length) {
      return { ideal: [], current: [], xAxisLabels: [1,2,3,4,5], stats: { averageRating: 0, standardDeviation: 0, normalization: 0 } };
    }
    const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;
    const sd = Math.sqrt(ratings.reduce((a, b) => a + Math.pow(b - avg, 2), 0) / ratings.length);
    const ideal: { x: number; y: number }[] = [];
    const current: { x: number; y: number }[] = [];
    for (let i = 0; i <= 80; i++) {
      const x = 1 + 4 * (i / 80);
      ideal.push({ x, y: this.gaussian(x, 3, 0.9) });
      current.push({ x, y: this.gaussian(x, avg, Math.max(sd, 0.5)) });
    }
    return {
      ideal, current, xAxisLabels: [1,2,3,4,5],
      stats: {
        averageRating: +avg.toFixed(2),
        standardDeviation: +sd.toFixed(2),
        normalization: Math.max(0, Math.min(100, 100 - Math.abs(avg - 3) * 20)),
        deviationVsTarget: Math.abs(avg - 3) * 15,
      },
    };
  }
  private gaussian(x: number, mean: number, sd: number): number {
    return Math.exp(-Math.pow(x - mean, 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
  }
}
