import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { Lobby } from '../../calibration.models';

@Component({
  selector: 'app-lobby-card',
  templateUrl: './lobby-card.component.html',
  styleUrls: ['./lobby-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LobbyCardComponent {
  @Input() lobby!: Lobby;

  @Output() cardClick = new EventEmitter<void>();

  /** 🚩 SDS Gap #2 — sparkline (no SDS sparkline component). */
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
