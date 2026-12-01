import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, AnalyticsData, InspectionItem } from '../api.service';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="analytics-page-container">
      <!-- Header -->
      <div class="page-header-row">
        <div>
          <h2>Quality Analytics & Intelligence</h2>
          <p class="text-secondary">Historical quality distributions, defect occurrences, and fabric material performance.</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" (click)="loadAnalytics()">
            <span>↻ Refresh Analytics</span>
          </button>
        </div>
      </div>

      <!-- Loading State -->
      <div *ngIf="loading" class="state-container">
        <div class="spinner"></div>
        <h3 class="state-title">Aggregating telemetry analytics...</h3>
        <p class="state-description">Processing defect matrices from PostgreSQL database.</p>
      </div>

      <!-- Error State -->
      <div *ngIf="!loading && errorMsg" class="state-container">
        <div class="state-icon" style="color: #ef4444;">⚠</div>
        <h3 class="state-title">Failed to Load Analytics</h3>
        <p class="state-description">{{errorMsg}}</p>
        <button class="btn btn-secondary" (click)="loadAnalytics()">Retry</button>
      </div>

      <!-- Empty State when 0 inspections -->
      <div *ngIf="!loading && !errorMsg && (!analytics || analytics.total_inspections === 0)" class="fg-card">
        <div class="state-container">
          <div class="state-icon">📊</div>
          <h3 class="state-title">Insufficient Data for Analytics</h3>
          <p class="state-description">There are not enough inspection records to compile statistical trends. Run fabric inspections to populate this dashboard.</p>
          <a routerLink="/live-inspection" class="btn btn-primary">
            <span>◉ Start Live Inspection</span>
          </a>
        </div>
      </div>

      <!-- Content when analytics exist -->
      <div *ngIf="!loading && !errorMsg && analytics && analytics.total_inspections > 0">
        <!-- 4 KPI Summary Cards -->
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Inspections Analyzed</span>
              <div class="kpi-icon-wrap" style="background: #e0f2fe; color: #0284c7;">📊</div>
            </div>
            <div class="kpi-value">{{analytics.total_inspections}}</div>
            <div class="kpi-bottom">
              <span>Historical dataset size</span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Defect Rate</span>
              <div class="kpi-icon-wrap" style="background: #fee2e2; color: #dc2626;">⚠</div>
            </div>
            <div class="kpi-value" [style.color]="analytics.defect_rate > 0 ? '#dc2626' : 'var(--brand-600)'">
              {{analytics.defect_rate}}%
            </div>
            <div class="kpi-bottom">
              <span>Total defective specimens</span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Average Quality</span>
              <div class="kpi-icon-wrap" style="background: #d1fae5; color: #059669;">★</div>
            </div>
            <div class="kpi-value" style="color: var(--brand-600);">
              {{analytics.avg_quality}}%
            </div>
            <div class="kpi-bottom">
              <span>Across all fabric types</span>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Top Detected Flaw</span>
              <div class="kpi-icon-wrap" style="background: #fef3c7; color: #d97706;">🧵</div>
            </div>
            <div class="kpi-value" style="font-size: 20px; text-transform: uppercase;">
              {{getTopDefect()}}
            </div>
            <div class="kpi-bottom">
              <span>Most frequent anomaly</span>
            </div>
          </div>
        </div>

        <!-- 2 Column Chart Grid -->
        <div class="analytics-charts-grid">
          <!-- Defect Distribution Chart -->
          <div class="fg-card">
            <div class="fg-card-header">
              <div>
                <h3 class="fg-card-title">Defect Taxonomy Distribution</h3>
                <p class="fg-card-subtitle">Frequency breakdown of identified defect classifications</p>
              </div>
              <span class="badge badge-neutral">{{analytics.defects.length}} Classes</span>
            </div>

            <div class="fg-card-body">
              <div class="defect-bars-list">
                <div *ngFor="let d of analytics.defects" class="defect-row-item">
                  <div class="defect-row-label">
                    <strong>{{d.name}}</strong>
                    <span class="font-mono">{{d.count}} occurrence(s) ({{getPercentage(d.count)}}%)</span>
                  </div>
                  <div class="quality-meter">
                    <div class="quality-progress-bar" style="height: 10px;">
                      <div class="quality-progress-fill" 
                           [style.width.%]="getPercentage(d.count)"
                           [style.background]="d.name === 'NONE' ? 'var(--brand-500)' : 'var(--status-defective)'">
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Fabric Type Performance -->
          <div class="fg-card">
            <div class="fg-card-header">
              <div>
                <h3 class="fg-card-title">Fabric Material Performance</h3>
                <p class="fg-card-subtitle">Pass vs defect rates categorized by textile type</p>
              </div>
              <span class="badge badge-neutral">{{analytics.fabrics.length}} Materials</span>
            </div>

            <div class="fg-card-body">
              <div class="table-container" style="border: none;">
                <table class="modern-table">
                  <thead>
                    <tr>
                      <th>Material</th>
                      <th>Total Scanned</th>
                      <th>Defective</th>
                      <th>Pass Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr *ngFor="let f of analytics.fabrics">
                      <td><strong>{{f.fabric}}</strong></td>
                      <td>{{f.total}}</td>
                      <td>
                        <span [style.color]="f.defective > 0 ? '#dc2626' : 'inherit'" [style.fontWeight]="f.defective > 0 ? '700' : 'normal'">
                          {{f.defective}}
                        </span>
                      </td>
                      <td>
                        <span class="badge" [ngClass]="getFabricPassRate(f) >= 85 ? 'badge-good' : (getFabricPassRate(f) >= 70 ? 'badge-warning' : 'badge-defective')">
                          {{getFabricPassRate(f)}}%
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <!-- Trend History Section -->
        <div class="fg-card" style="margin-top: 24px;">
          <div class="fg-card-header">
            <div>
              <h3 class="fg-card-title">Quality Score Trajectory</h3>
              <p class="fg-card-subtitle">Inspection-by-inspection quality metric chronography</p>
            </div>
            <span class="badge badge-neutral">Chronological Log</span>
          </div>

          <div class="fg-card-body">
            <div class="trend-points-scroll">
              <div *ngFor="let t of analytics.trends" class="trend-chip">
                <span class="chip-score" [style.color]="t.quality_score >= 85 ? 'var(--brand-600)' : (t.quality_score >= 70 ? 'var(--status-warning)' : 'var(--status-defective)')">
                  {{t.quality_score}}%
                </span>
                <span class="chip-id font-mono">{{t.inspection_id}}</span>
                <span class="chip-date">{{t.date}}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .analytics-page-container {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .page-header-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
    }
    .page-header-row h2 {
      font-size: 24px;
      font-weight: 800;
      margin: 0 0 6px;
    }
    .text-secondary {
      color: var(--text-secondary);
      font-size: 13.5px;
      margin: 0;
    }

    .analytics-charts-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }

    .defect-bars-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .defect-row-item {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .defect-row-label {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
    }

    .font-mono {
      font-family: var(--font-mono);
    }

    .trend-points-scroll {
      display: flex;
      gap: 14px;
      overflow-x: auto;
      padding: 10px 0;
    }

    .trend-chip {
      background: var(--bg-surface-alt);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-md);
      padding: 14px 18px;
      display: flex;
      flex-direction: column;
      align-items: center;
      min-width: 120px;
    }

    .chip-score {
      font-size: 20px;
      font-weight: 800;
    }

    .chip-id {
      font-size: 11px;
      color: var(--text-main);
      margin: 4px 0 2px;
      font-weight: 700;
    }

    .chip-date {
      font-size: 10px;
      color: var(--text-muted);
    }

    @media (max-width: 960px) {
      .analytics-charts-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class AnalyticsComponent implements OnInit {
  private api = inject(ApiService);

  analytics: AnalyticsData | null = null;
  loading = true;
  errorMsg = '';

  ngOnInit() {
    this.loadAnalytics();
  }

  loadAnalytics() {
    this.loading = true;
    this.errorMsg = '';

    this.api.getAnalytics().subscribe({
      next: (data) => {
        this.analytics = data;
        this.loading = false;
      },
      error: (err) => {
        this.errorMsg = err?.error?.detail || 'Failed to aggregate analytics data.';
        this.loading = false;
      }
    });
  }

  getTopDefect(): string {
    if (!this.analytics || !this.analytics.defects) return 'None';
    const nonNone = this.analytics.defects.filter(d => d.name !== 'NONE');
    if (nonNone.length === 0) return 'None';
    nonNone.sort((a, b) => b.count - a.count);
    return nonNone[0].name;
  }

  getPercentage(count: number): number {
    if (!this.analytics || this.analytics.total_inspections === 0) return 0;
    return Math.round((count / this.analytics.total_inspections) * 100);
  }

  getFabricPassRate(f: { total: number; defective: number }): number {
    if (f.total === 0) return 100;
    const good = f.total - f.defective;
    return Math.round((good / f.total) * 100);
  }
}
