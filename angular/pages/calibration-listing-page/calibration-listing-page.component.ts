import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { CalibrationProcess } from '../../calibration.models';

@Component({
  selector: 'app-calibration-listing-page',
  templateUrl: './calibration-listing-page.component.html',
  styleUrls: ['./calibration-listing-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalibrationListingPageComponent {
  // TODO_DATA: replace with CalibrationService.listProcesses()
  readonly processes$: Observable<CalibrationProcess[]> = of([
    { id: 'p1', name: 'BS Talent Review Calibration', createdOn: '2025-02-10', status: 'Creating...', statusVariant: 'neutral', addedLabel: 'Added', added: 0, total: 100, lobbies: 0, deviation: null, anomalies: null },
    { id: 'p2', name: 'BS Talent Review Calibration', createdOn: '2025-02-10', status: 'Creating...', statusVariant: 'neutral', addedLabel: 'Added', added: 50, total: 100, lobbies: 3, deviation: null, anomalies: null },
    { id: 'p3', name: 'BS Talent Review Calibration', createdOn: '2025-02-10', status: 'In Progress', statusVariant: 'warning', addedLabel: 'Calibrated', added: 0, total: 100, lobbies: 5, deviation: 15, anomalies: 25 },
    { id: 'p4', name: 'BS Talent Review Calibration', createdOn: '2025-02-10', status: 'In Progress', statusVariant: 'warning', addedLabel: 'Calibrated', added: 0, total: 100, lobbies: 5, deviation: 49, anomalies: 25 },
    { id: 'p5', name: 'BS Talent Review Calibration', createdOn: '2025-02-10', status: 'In Progress', statusVariant: 'warning', addedLabel: 'Calibrated', added: 50, total: 100, lobbies: 5, lobbiesCalibrated: 2, deviation: 49, anomalies: 25 },
    { id: 'p6', name: 'BS Talent Review Calibration', createdOn: '2025-02-10', status: 'Completed', statusVariant: 'success', addedLabel: 'Calibrated', added: 100, total: 100, lobbies: 5, deviation: 15, anomalies: 25 },
    { id: 'p7', name: 'BS Talent Review Calibration', createdOn: '2025-02-10', status: 'Paused', statusVariant: 'error', addedLabel: 'Calibrated', added: 50, total: 100, lobbies: 5, deviation: null, anomalies: null },
  ]);

  searchTerm = '';

  constructor(private readonly router: Router) {}

  trackById = (_: number, p: CalibrationProcess) => p.id;

  openProcess(p: CalibrationProcess): void {
    this.router.navigate(['/calibration', p.id]);
  }

  createNew(): void {
    // TODO: open setup wizard or route to /calibration/new
    this.router.navigate(['/calibration', 'new']);
  }

  /** 🚩 SDS Gap #2 — sparkline path generator (no SDS sparkline component). */
  buildSparkline(deviation: number): { ideal: string; actual: string } {
    const w = 46, h = 24;
    const idealPts: [number, number][] = [];
    const actualPts: [number, number][] = [];
    for (let i = 0; i <= 20; i++) {
      const x = i / 20;
      const cx = x * w;
      const yIdeal = h - Math.exp(-Math.pow((x - 0.5) * 4, 2)) * (h - 4) - 2;
      const skew = (deviation / 100) * 0.15;
      const yAct = h - Math.exp(-Math.pow((x - 0.5 + skew) * 4, 2)) * (h - 4) * (1 - deviation / 200) - 2;
      idealPts.push([cx, yIdeal]);
      actualPts.push([cx, yAct]);
    }
    const path = (pts: [number, number][]) =>
      pts.map((p, i) => (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    return { ideal: path(idealPts), actual: path(actualPts) };
  }

  deviationVariant(d: number | null): 'success' | 'warning' | 'error' | '' {
    if (d === null) return '';
    if (d <= 10) return 'success';
    if (d <= 30) return 'warning';
    return 'error';
  }
}
