import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService, InspectionItem } from '../api.service';

@Component({
  selector: 'app-review-center',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="review-page-container">
      <!-- Header -->
      <div class="page-header-row">
        <div>
          <h2>Human Verification & Review Center</h2>
          <p class="text-secondary">Audit flagged inspections, low-confidence classifications, and quality overrides.</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" (click)="loadPendingReviews()">
            <span>↻ Refresh Queue</span>
          </button>
        </div>
      </div>

      <!-- Success Notification Banner -->
      <div *ngIf="successMsg" class="alert-box success">
        <span class="alert-icon">✓</span>
        <span>{{successMsg}}</span>
      </div>

      <!-- Error Notification Banner -->
      <div *ngIf="errorMsg" class="alert-box error">
        <span class="alert-icon">⚠</span>
        <span>{{errorMsg}}</span>
      </div>

      <!-- Loading State -->
      <div *ngIf="loading" class="state-container">
        <div class="spinner"></div>
        <h3 class="state-title">Loading review queue...</h3>
        <p class="state-description">Filtering database records requiring human oversight.</p>
      </div>

      <!-- Empty State when no pending reviews -->
      <div *ngIf="!loading && pendingList.length === 0" class="fg-card">
        <div class="state-container">
          <div class="state-icon" style="color: var(--brand-500);">✓</div>
          <h3 class="state-title">Review Queue Clear</h3>
          <p class="state-description">
            All inspection classifications meet automated confidence thresholds. No pending human reviews.
          </p>
          <a routerLink="/live-inspection" class="btn btn-primary">
            <span>◉ Perform New Inspection</span>
          </a>
        </div>
      </div>

      <!-- List of Items Requiring Review -->
      <div *ngIf="!loading && pendingList.length > 0" class="review-cards-list">
        <div *ngFor="let item of pendingList" class="fg-card review-card">
          <div class="review-card-layout">
            <!-- Specimen Image -->
            <div class="review-image-pane">
              <img [src]="getImageUrl(item)" alt="Review Specimen" class="review-img" />
              <span class="specimen-id-badge font-mono">{{item.inspection_id}}</span>
            </div>

            <!-- Telemetry & Details -->
            <div class="review-info-pane">
              <div class="review-info-top">
                <div>
                  <span class="batch-tag">BATCH: {{item.batch_id}}</span>
                  <h3 class="review-fabric-title">{{item.fabric_type}} <small *ngIf="item.fabric_color">({{item.fabric_color}})</small></h3>
                </div>
                <span class="badge" [ngClass]="getStatusBadgeClass(item.status)">
                  <span class="badge-dot"></span>
                  <span>{{item.status}}</span>
                </span>
              </div>

              <div class="review-metrics-row">
                <div class="metric-item">
                  <span class="metric-label">AI PREDICTION</span>
                  <strong class="metric-val" [style.color]="item.defect_type !== 'NONE' ? '#dc2626' : 'var(--brand-700)'">
                    {{item.defect_type}}
                  </strong>
                </div>
                <div class="metric-item">
                  <span class="metric-label">CONFIDENCE</span>
                  <strong class="metric-val" [style.color]="item.confidence < 85 ? '#b45309' : 'inherit'">
                    {{item.confidence}}%
                  </strong>
                </div>
                <div class="metric-item">
                  <span class="metric-label">QUALITY SCORE</span>
                  <strong class="metric-val">{{item.quality_score}}%</strong>
                </div>
              </div>

              <!-- Human Review Action Controls -->
              <div class="review-actions-pane">
                <span class="actions-label">OPERATOR VERIFICATION ACTION:</span>
                
                <div class="buttons-bar">
                  <button 
                    class="btn btn-sm btn-primary" 
                    [disabled]="actionInProgress === item.inspection_id"
                    (click)="approveAsGood(item)"
                  >
                    ✓ Approve as Good (Clear Flaw)
                  </button>
                  
                  <button 
                    class="btn btn-sm btn-danger" 
                    [disabled]="actionInProgress === item.inspection_id"
                    (click)="confirmDefect(item)"
                  >
                    ⚠ Confirm as Defective
                  </button>
                </div>

                <!-- Defect Correction Dropdown -->
                <div class="correct-defect-row">
                  <span class="correct-label">Or Reclassify Defect:</span>
                  <select class="form-select select-sm" [(ngModel)]="selectedDefectCorrection[item.inspection_id]">
                    <option value="" disabled selected>Select Correct Flaw Class</option>
                    <option value="NONE">NONE (Flawless Fabric)</option>
                    <option value="STAIN">STAIN</option>
                    <option value="HOLE">HOLE</option>
                    <option value="TEAR">TEAR</option>
                    <option value="WEAVING_DEFECT">WEAVING DEFECT</option>
                    <option value="WRINKLE">WRINKLE</option>
                    <option value="BROKEN_THREAD">BROKEN THREAD</option>
                    <option value="COLOR_VARIATION">COLOR VARIATION</option>
                  </select>
                  <button 
                    class="btn btn-sm btn-secondary"
                    [disabled]="actionInProgress === item.inspection_id || !selectedDefectCorrection[item.inspection_id]"
                    (click)="correctDefect(item)"
                  >
                    Apply Reclassification
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .review-page-container {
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

    .alert-box {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 18px;
      border-radius: var(--radius-md);
      font-size: 13.5px;
      font-weight: 500;
    }
    .alert-box.success {
      background: var(--status-good-bg);
      border: 1px solid var(--status-good-border);
      color: var(--brand-700);
    }
    .alert-box.error {
      background: var(--status-defective-bg);
      border: 1px solid var(--status-defective-border);
      color: #b91c1c;
    }

    .review-cards-list {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .review-card-layout {
      display: grid;
      grid-template-columns: 240px 1fr;
    }

    .review-image-pane {
      background: #0f172a;
      position: relative;
      overflow: hidden;
      min-height: 220px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .review-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .specimen-id-badge {
      position: absolute;
      bottom: 10px;
      left: 10px;
      background: rgba(0, 0, 0, 0.8);
      color: white;
      padding: 3px 8px;
      border-radius: var(--radius-sm);
      font-size: 11px;
      font-weight: 700;
    }

    .review-info-pane {
      padding: 24px 28px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .review-info-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
    }

    .batch-tag {
      font-size: 11px;
      font-weight: 800;
      color: var(--text-muted);
      font-family: var(--font-mono);
      letter-spacing: 0.5px;
    }

    .review-fabric-title {
      font-size: 18px;
      font-weight: 800;
      margin: 4px 0 0;
      color: var(--text-main);
    }

    .review-metrics-row {
      display: flex;
      gap: 24px;
      background: var(--bg-surface-alt);
      padding: 12px 16px;
      border-radius: var(--radius-md);
    }

    .metric-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .metric-label {
      font-size: 10px;
      font-weight: 800;
      color: var(--text-muted);
      letter-spacing: 0.5px;
    }

    .metric-val {
      font-size: 15px;
    }

    .review-actions-pane {
      border-top: 1px solid var(--border-light);
      padding-top: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .actions-label {
      font-size: 11px;
      font-weight: 800;
      color: var(--text-muted);
      letter-spacing: 0.5px;
    }

    .buttons-bar {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }

    .correct-defect-row {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .correct-label {
      font-size: 12.5px;
      color: var(--text-secondary);
      font-weight: 500;
    }

    .select-sm {
      width: auto;
      min-width: 220px;
      padding: 6px 12px;
      font-size: 13px;
    }

    .font-mono {
      font-family: var(--font-mono);
    }

    @media (max-width: 768px) {
      .review-card-layout {
        grid-template-columns: 1fr;
      }
      .review-image-pane {
        height: 200px;
      }
    }
  `]
})
export class ReviewCenterComponent implements OnInit {
  private api = inject(ApiService);

  pendingList: InspectionItem[] = [];
  loading = true;
  actionInProgress: string | null = null;
  successMsg = '';
  errorMsg = '';
  selectedDefectCorrection: { [id: string]: string } = {};

  ngOnInit() {
    this.loadPendingReviews();
  }

  loadPendingReviews() {
    this.loading = true;
    this.errorMsg = '';
    this.api.getInspections().subscribe({
      next: (all) => {
        // Find inspections requiring human review:
        // status is "NEEDS REVIEW" or "DEFECTIVE", or confidence < 85
        this.pendingList = all.filter(
          i => i.status === 'NEEDS REVIEW' || i.status === 'WARNING' || i.status === 'DEFECTIVE' || i.confidence < 85
        );
        this.loading = false;
      },
      error: (err) => {
        this.errorMsg = err?.error?.detail || 'Failed to load review queue.';
        this.loading = false;
      }
    });
  }

  approveAsGood(item: InspectionItem) {
    this.actionInProgress = item.inspection_id;
    this.api.reviewInspection(item.inspection_id, { action: 'APPROVE' }).subscribe({
      next: () => {
        this.successMsg = `Inspection ${item.inspection_id} approved as GOOD fabric. Status updated in PostgreSQL.`;
        this.actionInProgress = null;
        this.loadPendingReviews();
        setTimeout(() => this.successMsg = '', 5000);
      },
      error: (err) => {
        this.errorMsg = err?.error?.detail || 'Failed to save review.';
        this.actionInProgress = null;
      }
    });
  }

  confirmDefect(item: InspectionItem) {
    this.actionInProgress = item.inspection_id;
    this.api.reviewInspection(item.inspection_id, { action: 'REJECT' }).subscribe({
      next: () => {
        this.successMsg = `Inspection ${item.inspection_id} confirmed as DEFECTIVE. Status persisted in PostgreSQL.`;
        this.actionInProgress = null;
        this.loadPendingReviews();
        setTimeout(() => this.successMsg = '', 5000);
      },
      error: (err) => {
        this.errorMsg = err?.error?.detail || 'Failed to save review.';
        this.actionInProgress = null;
      }
    });
  }

  correctDefect(item: InspectionItem) {
    const correction = this.selectedDefectCorrection[item.inspection_id];
    if (!correction) return;

    this.actionInProgress = item.inspection_id;
    this.api.reviewInspection(item.inspection_id, { 
      action: 'CORRECT',
      defect_type: correction 
    }).subscribe({
      next: () => {
        this.successMsg = `Inspection ${item.inspection_id} reclassified as ${correction}. Saved to PostgreSQL.`;
        this.actionInProgress = null;
        this.loadPendingReviews();
        setTimeout(() => this.successMsg = '', 5000);
      },
      error: (err) => {
        this.errorMsg = err?.error?.detail || 'Failed to save reclassification.';
        this.actionInProgress = null;
      }
    });
  }

  getImageUrl(item: InspectionItem): string {
    return this.api.resolveImageUrl(item.image_url || item.image_path);
  }

  getStatusBadgeClass(status: string): string {
    const s = (status || '').toUpperCase();
    if (s === 'GOOD' || s === 'APPROVED') return 'badge-good';
    if (s === 'DEFECTIVE' || s === 'REJECTED') return 'badge-defective';
    if (s === 'NEEDS REVIEW' || s === 'WARNING') return 'badge-warning';
    return 'badge-neutral';
  }
}
