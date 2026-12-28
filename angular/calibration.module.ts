import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';

// SDS modules — confirm exact module names with platform team
import { SdsButtonModule } from '@sds/button';
import { SdsBadgeModule } from '@sds/badge';
import { SdsDropdownModule } from '@sds/dropdown';
import { SdsAvatarModule } from '@sds/avatar';
import { SdsToggleModule } from '@sds/toggle';
import { SdsPaginationModule } from '@sds/pagination';
import { SdsPanelRightModule } from '@sds/panel-right';
import { SdsBreadcrumbModule } from '@sds/breadcrumb';
import { SdsSegmentedControlModule } from '@sds/segmented-control';
import { SdsAlertModule } from '@sds/alert';
import { SdsTooltipModule } from '@sds/tooltip';
import { SdsPillModule } from '@sds/pill';

// Pages
import { CalibrationListingPageComponent } from './pages/calibration-listing-page/calibration-listing-page.component';
import { CalibrationLandingPageComponent } from './pages/calibration-landing-page/calibration-landing-page.component';
import { LobbyLandingPageComponent } from './pages/lobby-landing-page/lobby-landing-page.component';

// Presentational
import { CalibrationTableComponent } from './components/calibration-table/calibration-table.component';
import { DistributionPanelComponent } from './components/distribution-panel/distribution-panel.component';
import { CommentPanelComponent } from './components/comment-panel/comment-panel.component';
import { AuditPanelComponent } from './components/audit-panel/audit-panel.component';
import { LobbyCardComponent } from './components/lobby-card/lobby-card.component';

const routes: Routes = [
  { path: 'calibration', component: CalibrationListingPageComponent },
  { path: 'calibration/:cycleId', component: CalibrationLandingPageComponent },
  { path: 'calibration/:cycleId/lobby/:lobbyId', component: LobbyLandingPageComponent },
];

@NgModule({
  declarations: [
    CalibrationListingPageComponent,
    CalibrationLandingPageComponent,
    LobbyLandingPageComponent,
    CalibrationTableComponent,
    DistributionPanelComponent,
    CommentPanelComponent,
    AuditPanelComponent,
    LobbyCardComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule.forChild(routes),
    SdsButtonModule,
    SdsBadgeModule,
    SdsDropdownModule,
    SdsAvatarModule,
    SdsToggleModule,
    SdsPaginationModule,
    SdsPanelRightModule,
    SdsBreadcrumbModule,
    SdsSegmentedControlModule,
    SdsAlertModule,
    SdsTooltipModule,
    SdsPillModule,
  ],
})
export class CalibrationModule {}
