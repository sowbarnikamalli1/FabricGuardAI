import { Routes, Router } from '@angular/router';
import { inject } from '@angular/core';
import { LoginComponent } from './login.component';
import { SignupComponent } from './signup.component';
import { DashboardComponent } from './dashboard.component';
import { LiveInspectionComponent } from './live-inspection/live-inspection.component';
import { InspectionResultsComponent } from './inspection-results/inspection-results.component';
import { InspectionDetailsComponent } from './inspection-details/inspection-details.component';
import { BatchMonitoringComponent } from './batch-monitoring/batch-monitoring.component';
import { AnalyticsComponent } from './analytics/analytics.component';
import { ReviewCenterComponent } from './review-center/review-center.component';
import { SettingsComponent } from './settings/settings.component';
import { PageComponent } from './page.component';
import { authGuard, guestGuard, rootGuard, wildcardGuard } from './auth.guard';
import { AuthService } from './auth.service';

export const routes: Routes = [
  // Root route: redirects unauthenticated to /login, authenticated to /dashboard
  { path: '', pathMatch: 'full', canActivate: [rootGuard], component: PageComponent },

  // Public authentication routes (prevent authenticated users from returning)
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'signup', component: SignupComponent, canActivate: [guestGuard] },

  // Protected application routes
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'live-inspection', component: LiveInspectionComponent, canActivate: [authGuard] },
  { path: 'inspection-results', component: InspectionResultsComponent, canActivate: [authGuard] },
  { path: 'history', redirectTo: 'inspection-results', pathMatch: 'full' },
  { path: 'inspection-details/:id', component: InspectionDetailsComponent, canActivate: [authGuard] },
  { path: 'batch-monitoring', component: BatchMonitoringComponent, canActivate: [authGuard] },
  { path: 'analytics', component: AnalyticsComponent, canActivate: [authGuard] },
  { path: 'review-center', component: ReviewCenterComponent, canActivate: [authGuard] },
  { path: 'settings', component: SettingsComponent, canActivate: [authGuard] },

  // Explicit logout route
  { 
    path: 'logout', 
    canActivate: [() => { 
      inject(AuthService).logout(); 
      return inject(Router).parseUrl('/login'); 
    }],
    component: PageComponent
  },

  // Unknown routes: redirects unauthenticated to /login, authenticated to /dashboard
  { path: '**', canActivate: [wildcardGuard], component: PageComponent }
];