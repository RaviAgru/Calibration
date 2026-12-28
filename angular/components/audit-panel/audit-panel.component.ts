import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { Employee, AuditEntry } from '../../calibration.models';

@Component({
  selector: 'app-audit-panel',
  templateUrl: './audit-panel.component.html',
  styleUrls: ['./audit-panel.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuditPanelComponent {
  @Input() employee!: Employee;
  @Input() entries: AuditEntry[] = [];

  @Output() close = new EventEmitter<void>();

  trackById = (_: number, e: AuditEntry) => e.id;
}
