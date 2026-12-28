import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import {
  CalibrationParameterColumn,
  Employee,
  RatingChange,
} from '../../calibration.models';

@Component({
  selector: 'app-calibration-table',
  templateUrl: './calibration-table.component.html',
  styleUrls: ['./calibration-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalibrationTableComponent {
  @Input() employees: Employee[] = [];
  @Input() columns: CalibrationParameterColumn[] = [];
  @Input() totalRecords = 0;
  @Input() pageSize = 10;
  @Input() currentPage = 1;
  @Input() totalPages = 4;

  @Output() ratingChange   = new EventEmitter<RatingChange>();
  @Output() commentsClick  = new EventEmitter<string>();
  @Output() auditClick     = new EventEmitter<string>();
  @Output() pageChange     = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  trackById = (_: number, e: Employee) => e.id;
  trackColById = (_: number, c: CalibrationParameterColumn) => c.id;

  onRatingChange(employeeId: string, parameterId: string, value: string): void {
    this.ratingChange.emit({ employeeId, parameterId, newValue: Number(value) });
  }

  onPageSizeChange(value: string): void {
    this.pageSizeChange.emit(Number(value));
  }
}
