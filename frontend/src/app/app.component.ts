import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService, UserProfile } from './auth.service';
import { ApiService } from './api.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <!-- Public Layout for Login, Signup, etc. -->
    <ng-container *ngIf="isPublicRoute">
      <router-outlet></router-outlet>
    </ng-container>

    <!-- Authenticated SaaS Layout Shell -->
    <div class="app-shell" *ngIf="!isPublicRoute">
      <!-- Sidebar -->
      <aside class="app-sidebar" [class.open]="isMobileMenuOpen">
        <div class="sidebar-header" (click)="onBrandClick()" style="cursor: pointer;" title="FabricGuardAI Home">
          <div class="brand-icon">FG</div>
          <div class="brand-title">
            <strong>FabricGuardAI</strong>
            <small>Smarter Fabric. Better Quality.</small>
          </div>
        </div>

        <nav class="sidebar-nav">
          <a routerLink="/dashboard" routerLinkActive="active" class="nav-link" (click)="closeMobileMenu()">
            <svg class="nav-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
            <span>Dashboard</span>
          </a>
          <a routerLink="/live-inspection" routerLinkActive="active" class="nav-link" (click)="closeMobileMenu()">
            <svg class="nav-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19 4h-3.2L14.4 2H9.6L8.2 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"></path></svg>
            <span>Live Inspection</span>
          </a>
          <a routerLink="/inspection-results" routerLinkActive="active" class="nav-link" (click)="closeMobileMenu()">
            <svg class="nav-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
            <span>Batch Records</span>
          </a>
          <a routerLink="/analytics" routerLinkActive="active" class="nav-link" (click)="closeMobileMenu()">
            <svg class="nav-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
            <span>Analytics</span>
          </a>
          <a routerLink="/review-center" routerLinkActive="active" class="nav-link" (click)="closeMobileMenu()">
            <svg class="nav-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
            <span>Review Center</span>
          </a>
          <a routerLink="/batch-monitoring" routerLinkActive="active" class="nav-link" (click)="closeMobileMenu()">
            <svg class="nav-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>
            <span>Batch Monitoring</span>
          </a>
          <a routerLink="/settings" routerLinkActive="active" class="nav-link" (click)="closeMobileMenu()">
            <svg class="nav-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
            <span>Settings</span>
          </a>
        </nav>

        <div class="sidebar-footer">
          <div class="user-badge">
            <div class="user-avatar">{{ userInitials }}</div>
            <div class="user-meta">
              <strong>{{ userName }}</strong>
              <span>{{ userRole }}</span>
              <span class="user-dept">{{ userDept }}</span>
            </div>
          </div>
          <button class="logout-btn" (click)="onLogout()" title="Sign Out">
            <span>Sign Out</span>
          </button>
        </div>
      </aside>


      <!-- Main App Content Area -->
      <div class="app-main">
        <header class="app-topbar">
          <div class="topbar-left">
            <button class="mobile-toggle" (click)="toggleMobileMenu()" aria-label="Toggle navigation">
              ☰
            </button>
            <div class="topbar-titles">
              <h2 class="topbar-page-title">{{ currentPageTitle }}</h2>
              <span class="topbar-page-subtitle">{{ currentPageSubtitle }}</span>
            </div>
          </div>

          <div class="topbar-right">
            <div class="topbar-clock">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              <span>{{ currentDateTime }}</span>
            </div>

            <div class="system-status-chip">
              <span class="status-indicator-dot" [style.background]="statusDotColor" [style.box-shadow]="statusDotShadow"></span>
              <span class="status-indicator-text" [style.color]="statusTextColor">{{ statusText }}</span>
            </div>

            <div class="topbar-user-pill">
              <span class="user-initials">{{ userInitials }}</span>
              <span class="user-name-short">{{ userNameShort }}</span>
            </div>
          </div>
        </header>

        <main class="app-content">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    .mobile-toggle {
      display: none;
      background: none;
      border: 1px solid var(--border-light);
      padding: 6px 10px;
      border-radius: var(--radius-sm);
      font-size: 16px;
      cursor: pointer;
    }
    .topbar-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .topbar-titles {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .topbar-page-title {
      margin: 0;
      font-size: 17px;
      font-weight: 700;
      color: var(--text-main);
      letter-spacing: -0.3px;
      line-height: 1.2;
    }
    .topbar-page-subtitle {
      font-size: 11.5px;
      font-weight: 500;
      color: var(--text-muted);
    }
    .topbar-right {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .topbar-clock {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-secondary);
      background: var(--bg-surface-alt);
      padding: 5px 12px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-light);
    }
    .topbar-clock svg {
      color: var(--brand-600);
    }
    .system-status-chip {
      display: flex;
      align-items: center;
      gap: 7px;
      background: var(--brand-50);
      border: 1px solid var(--brand-100);
      padding: 5px 12px;
      border-radius: 999px;
      transition: all 0.2s ease;
    }
    .status-indicator-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--brand-600);
      box-shadow: 0 0 6px var(--brand-500);
    }
    .status-indicator-text {
      font-size: 12px;
      font-weight: 600;
      color: var(--brand-700);
    }
    .topbar-user-pill {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 10px 4px 4px;
      border: 1px solid var(--border-light);
      border-radius: 999px;
      background: var(--bg-surface);
    }
    .user-initials {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: var(--brand-700);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
    }
    .user-name-short {
      font-size: 12px;
      font-weight: 600;
      color: var(--text-main);
    }
    @media (max-width: 860px) {
      .topbar-clock {
        display: none;
      }
    }
    @media (max-width: 768px) {
      .mobile-toggle {
        display: block;
      }
      .system-status-chip {
        display: none;
      }
    }

    .user-dept {
      font-size: 10px;
      color: #94a3b8;
      display: block;
    }
  `]
})
export class AppComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private auth = inject(AuthService);
  private api = inject(ApiService);

  isPublicRoute = true;
  isMobileMenuOpen = false;
  currentPageTitle = 'Dashboard';
  currentPageSubtitle = 'Fabric Inspection & Monitoring Overview';
  currentDateTime = '';

  userName = 'Dr. Sarah Jenkins';
  userNameShort = 'Admin';
  userRole = 'Lead Quality Engineer';
  userDept = 'Textile QA & Inspection';
  userInitials = 'SJ';

  statusText = 'API Online • DB Connected';
  statusDotColor = 'var(--brand-600)';
  statusDotShadow = '0 0 6px var(--brand-500)';
  statusTextColor = 'var(--brand-700)';
  private statusTimer: any;
  private clockTimer: any;

  ngOnInit() {
    this.updateClock();
    this.clockTimer = setInterval(() => this.updateClock(), 1000);
    this.updateRouteState(this.router.url);
    this.checkSystemStatus();
    this.statusTimer = setInterval(() => this.checkSystemStatus(), 15000);

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.updateRouteState(event.urlAfterRedirects || event.url);
      this.isMobileMenuOpen = false;
    });

    this.auth.getCurrentUser$().subscribe((user) => {
      if (user) {
        this.userName = user.name || 'Quality Inspector';
        this.userRole = user.role || 'Lead Quality Engineer';
        this.userDept = user.department || 'Textile QA & Inspection';
        const parts = this.userName.split(' ').filter(p => !!p);
        this.userNameShort = parts[0] || 'Inspector';
        if (parts.length >= 2) {
          this.userInitials = (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        } else if (parts.length === 1) {
          this.userInitials = parts[0].substring(0, 2).toUpperCase();
        } else {
          this.userInitials = 'FG';
        }
      }
    });
  }

  private updateClock() {
    const now = new Date();
    this.currentDateTime = now.toLocaleString('en-IN', {
      weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }

  private updateRouteState(url: string) {
    const cleanUrl = url.split('?')[0].split('#')[0];
    const publicPaths = ['/login', '/signup', '/forgot-password'];
    this.isPublicRoute = publicPaths.includes(cleanUrl) || !this.auth.isLoggedIn();

    if (cleanUrl.includes('live-inspection')) {
      this.currentPageTitle = 'Live Inspection';
      this.currentPageSubtitle = 'Real-time AI optical defect detection & inference';
    } else if (cleanUrl.includes('inspection-details')) {
      this.currentPageTitle = 'Inspection Details';
      this.currentPageSubtitle = 'Specimen telemetry, localized defect boxes & review log';
    } else if (cleanUrl.includes('inspection-results')) {
      this.currentPageTitle = 'Batch Records';
      this.currentPageSubtitle = 'Historical fabric inspection log & quality classifications';
    } else if (cleanUrl.includes('batch-monitoring')) {
      this.currentPageTitle = 'Batch Monitoring';
      this.currentPageSubtitle = 'Roll-by-roll defect density & quality consistency metrics';
    } else if (cleanUrl.includes('analytics')) {
      this.currentPageTitle = 'Analytics';
      this.currentPageSubtitle = 'Aggregated defect matrices & material performance trends';
    } else if (cleanUrl.includes('review-center')) {
      this.currentPageTitle = 'Review Center';
      this.currentPageSubtitle = 'Quality assurance manual verification & approval workflow';
    } else if (cleanUrl.includes('settings')) {
      this.currentPageTitle = 'Settings';
      this.currentPageSubtitle = 'Hardware telemetry, camera preferences & model thresholds';
    } else {
      this.currentPageTitle = 'Dashboard';
      this.currentPageSubtitle = 'Fabric Inspection & Monitoring Overview';
    }
  }

  onBrandClick(): void {
    if (this.auth.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    } else {
      this.router.navigate(['/login']);
    }
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen = !this.isMobileMenuOpen;
  }

  closeMobileMenu() {
    this.isMobileMenuOpen = false;
  }

  onLogout() {
    this.auth.logout();
  }

  checkSystemStatus() {
    this.api.getHardwareStatus().subscribe({
      next: (hw) => {
        if (hw?.database === 'Online') {
          this.statusText = 'API Online • DB Connected';
          this.statusDotColor = 'var(--brand-600)';
          this.statusDotShadow = '0 0 6px var(--brand-500)';
          this.statusTextColor = 'var(--brand-700)';
        } else {
          this.statusText = 'API Online • DB Disconnected';
          this.statusDotColor = '#dc2626';
          this.statusDotShadow = '0 0 6px #dc2626';
          this.statusTextColor = '#dc2626';
        }
      },
      error: () => {
        this.statusText = 'System Offline';
        this.statusDotColor = '#ef4444';
        this.statusDotShadow = '0 0 6px #ef4444';
        this.statusTextColor = '#ef4444';
      }
    });
  }

  ngOnDestroy() {
    if (this.statusTimer) {
      clearInterval(this.statusTimer);
    }
    if (this.clockTimer) {
      clearInterval(this.clockTimer);
    }
  }
}