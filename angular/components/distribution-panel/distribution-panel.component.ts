import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { DistributionData, DistributionPoint } from '../../calibration.models';

/**
 * 🚩 SDS Gap #1 — no SDS chart component for continuous distributions.
 * This is the interim implementation using inline SVG with SDS color tokens.
 */
@Component({
  selector: 'app-distribution-panel',
  templateUrl: './distribution-panel.component.html',
  styleUrls: ['./distribution-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DistributionPanelComponent {
  @Input() title = 'Calibration overview';
  @Input() parameter = 'Overall Rating';
  @Input() data!: DistributionData;
  @Input() postCalibration = true;

  // Optional deviation alert (used on lobby-landing)
  @Input() showDeviationAlert = false;
  @Input() deviationAlertTitle = 'Distribution skews above target';
  @Input() deviationAlertMessage = '';

  @Output() postCalibrationChange = new EventEmitter<boolean>();

  readonly viewBoxW = 300;
  readonly viewBoxH = 180;
  readonly pad = 10;
  readonly xMin = 1;
  readonly xMax = 5;

  togglePostCalibration(): void {
    this.postCalibration = !this.postCalibration;
    this.postCalibrationChange.emit(this.postCalibration);
  }

  private get maxY(): number {
    if (!this.data) return 1;
    return Math.max(
      ...this.data.ideal.map(p => p.y),
      ...this.data.current.map(p => p.y),
      0.0001,
    );
  }
  private xs = (x: number): number =>
    this.pad + ((x - this.xMin) / (this.xMax - this.xMin)) * (this.viewBoxW - 2 * this.pad);
  private ys = (y: number): number =>
    this.viewBoxH - this.pad - (y / this.maxY) * (this.viewBoxH - 2 * this.pad);

  pathFor(points: DistributionPoint[]): string {
    return points.map((p, i) => (i === 0 ? 'M' : 'L') + this.xs(p.x).toFixed(1) + ',' + this.ys(p.y).toFixed(1)).join(' ');
  }
  areaFor(points: DistributionPoint[]): string {
    return `${this.pathFor(points)} L${this.xs(this.xMax).toFixed(1)},${(this.viewBoxH - this.pad).toFixed(1)} L${this.xs(this.xMin).toFixed(1)},${(this.viewBoxH - this.pad).toFixed(1)} Z`;
  }
  gridLineX(x: number): number { return this.xs(x); }
}
