import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, InspectionItem } from '../api.service';

@Component({
  selector: 'app-inspection-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="details-page-container">
      <!-- Top Navigation & Breadcrumb -->
      <div class="details-nav-bar">
        <a routerLink="/inspection-results" class="back-link">&larr; Back to Inspection History</a>
        <div class="header-actions">
          <button class="btn btn-secondary btn-sm" (click)="loadDetails()">↻ Refresh Record</button>
          <a routerLink="/live-inspection" class="btn btn-primary btn-sm">◉ New Inspection</a>
        </div>
      </div>

      <!-- Loading State -->
      <div *ngIf="loading" class="state-container">
        <div class="spinner"></div>
        <h3 class="state-title">Loading inspection record...</h3>
        <p class="state-description">Fetching record from PostgreSQL for ID: {{inspectionId}}</p>
      </div>

      <!-- Error State -->
      <div *ngIf="!loading && errorMsg" class="state-container">
        <div class="state-icon" style="color: #ef4444;">⚠</div>
        <h3 class="state-title">Inspection Record Not Found</h3>
        <p class="state-description">{{errorMsg}}</p>
        <a routerLink="/inspection-results" class="btn btn-secondary">Return to Results List</a>
      </div>

      <!-- Detail Content when record exists -->
      <div *ngIf="!loading && item" class="details-content">
        <!-- Top Summary Header Card -->
        <div class="fg-card details-header-card">
          <div class="header-main">
            <span class="detail-tag">INSPECTION RECORD DOSSIER</span>
            <h1 class="inspection-title font-mono">{{item.inspection_id}}</h1>
            <p class="inspection-date">
              Recorded on {{item.created_at ? (item.created_at | date:'fullDate') : 'Unknown Date'}} at {{item.created_at ? (item.created_at | date:'mediumTime') : ''}}
            </p>
          </div>

          <div class="header-status-group">
            <div class="status-box">
              <span class="status-label">CURRENT STATUS</span>
              <span class="badge" [ngClass]="getStatusBadgeClass(item.status)">
                <span class="badge-dot"></span>
                <span>{{item.status}}</span>
              </span>
            </div>

            <div class="status-box">
              <span class="status-label">QUALITY SCORE</span>
              <strong class="quality-big" [style.color]="getQualityColor(item.quality_score)">
                {{item.quality_score}}%
              </strong>
            </div>
          </div>
        </div>

        <!-- 2 Column Layout: Image/Defect on left, Metadata & Specs on right -->
        <div class="details-grid-2col">
          <!-- Left Column: Optical Specimen Image & Defect Overlay -->
          <div class="fg-card specimen-card">
            <div class="fg-card-header">
              <h3 class="fg-card-title">Optical Specimen Image</h3>
              <span class="badge badge-neutral font-mono">100% Native Specimen</span>
            </div>

            <div class="fg-card-body">
              <div class="specimen-image-container">
                <img [src]="getImageUrl(item)" alt="Fabric Inspection Specimen" class="specimen-image" />
                
                <div class="defect-overlay-tag" *ngIf="item.defect_type !== 'NONE'">
                  <span class="overlay-icon">⚠</span>
                  <span>FLAW DETECTED: {{item.defect_type}}</span>
                </div>
              </div>

              <div class="image-meta-bar">
                <span class="meta-label">Path: <code>{{item.image_path || 'Stored on Server'}}</code></span>
                <a [href]="getImageUrl(item)" target="_blank" class="btn btn-sm btn-outline">
                  Open Raw Image ↗
                </a>
              </div>
            </div>
          </div>

          <!-- Right Column: Specs, Diagnostics, & Batch Information -->
          <div class="details-side-column">
            <!-- Fabric Specifications Card -->
            <div class="fg-card specs-card">
              <div class="fg-card-header">
                <h3 class="fg-card-title">Fabric & Batch Profile</h3>
                <span class="badge badge-neutral">Production Metadata</span>
              </div>

              <div class="fg-card-body">
                <div class="specs-table-rows">
                  <div class="spec-row">
                    <span class="spec-key">Fabric Material</span>
                    <strong class="spec-val">{{item.fabric_type}}</strong>
                  </div>
                  <div class="spec-row">
                    <span class="spec-key">Fabric Base Color</span>
                    <strong class="spec-val">{{item.fabric_color || 'Standard / Unspecified'}}</strong>
                  </div>
                  <div class="spec-row">
                    <span class="spec-key">Production Batch Code</span>
                    <strong class="spec-val font-mono">
                      <a [routerLink]="['/batch-monitoring']" style="color: var(--brand-700); text-decoration: underline;">
                        {{item.batch_id}}
                      </a>
                    </strong>
                  </div>
                  <div class="spec-row">
                    <span class="spec-key">Database Record ID</span>
                    <strong class="spec-val font-mono">#{{item.id || item.inspection_id}}</strong>
                  </div>
                </div>
              </div>
            </div>

            <!-- AI Vision Diagnostics Card -->
            <div class="fg-card ai-diagnostics-card">
              <div class="fg-card-header">
                <h3 class="fg-card-title">AI Vision Diagnostics</h3>
                <span class="badge badge-good">YOLO-Ready Rule Engine</span>
              </div>

              <div class="fg-card-body">
                <div class="diagnostic-item">
                  <div class="diag-top">
                    <span>Defect Classification</span>
                    <strong [style.color]="item.defect_type !== 'NONE' ? '#dc2626' : 'var(--brand-700)'">
                      {{item.defect_type}}
                    </strong>
                  </div>
                  <p class="diag-desc">
                    {{getDefectDescription(item.defect_type)}}
                  </p>
                </div>

                <div class="diagnostic-item">
                  <div class="diag-top">
                    <span>Algorithm Confidence</span>
                    <strong>{{item.confidence}}%</strong>
                  </div>
                  <div class="quality-meter" style="margin-top: 6px;">
                    <div class="quality-progress-bar">
                      <div class="quality-progress-fill" 
                           [style.width.%]="item.confidence"
                           [style.background]="item.confidence >= 85 ? 'var(--brand-500)' : 'var(--status-warning)'">
                      </div>
                    </div>
                  </div>
                </div>

                <!-- Human Review Recommendation Banner -->
                <div *ngIf="item.confidence < 85 || item.status === 'NEEDS REVIEW'" class="review-box-inner">
                  <span class="alert-icon">⚠</span>
                  <div class="review-box-text">
                    <strong>Human review recommended:</strong> Confidence score ({{item.confidence}}%) falls below threshold. An inspector should confirm or adjust the defect tag.
                  </div>
                </div>

                <div class="card-footer-actions">
                  <button class="btn btn-secondary btn-sm" (click)="goToReview()">
                    <span>Open in Review Center &rarr;</span>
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
    .details-page-container {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .details-nav-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .back-link {
      font-size: 13.5px;
      font-weight: 600;
      color: var(--brand-700);
      transition: color 0.15s ease;
    }
    .back-link:hover {
      color: var(--brand-900);
      text-decoration: underline;
    }

    .header-actions {
      display: flex;
      gap: 10px;
    }

    /* Details Header Card */
    .details-header-card {
      padding: 24px 28px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 20px;
      border-left: 4px solid var(--brand-600);
    }

    .detail-tag {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.8px;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    .inspection-title {
      font-size: 28px;
      font-weight: 800;
      margin: 4px 0 6px;
      color: var(--text-main);
    }

    .inspection-date {
      margin: 0;
      font-size: 13px;
      color: var(--text-secondary);
    }

    .header-status-group {
      display: flex;
      align-items: center;
      gap: 24px;
    }

    .status-box {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 4px;
    }

    .status-label {
      font-size: 10.5px;
      font-weight: 700;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .quality-big {
      font-size: 26px;
      font-weight: 800;
      line-height: 1.1;
    }

    /* 2 Column Grid */
    .details-grid-2col {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 24px;
      align-items: flex-start;
    }

    .specimen-image-container {
      width: 100%;
      height: 380px;
      background: #0f172a;
      border-radius: var(--radius-md);
      overflow: hidden;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .specimen-image {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    .defect-overlay-tag {
      position: absolute;
      bottom: 14px;
      left: 14px;
      background: rgba(220, 38, 38, 0.95);
      color: white;
      padding: 6px 14px;
      border-radius: var(--radius-sm);
      font-size: 12px;
      font-weight: 800;
      font-family: var(--font-mono);
      display: flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }

    .image-meta-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 14px;
      padding-top: 14px;
      border-top: 1px solid var(--border-light);
    }

    .meta-label {
      font-size: 12px;
      color: var(--text-muted);
    }

    .meta-label code {
      font-family: var(--font-mono);
      background: var(--bg-surface-alt);
      padding: 2px 6px;
      border-radius: 4px;
    }

    /* Specs & Diagnostics Side Column */
    .details-side-column {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .specs-table-rows {
      display: flex;
      flex-direction: column;
    }

    .spec-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid var(--border-subtle);
      font-size: 13.5px;
    }

    .spec-row:last-child {
      border-bottom: none;
    }

    .spec-key {
      color: var(--text-secondary);
      font-weight: 500;
    }

    .spec-val {
      color: var(--text-main);
      font-weight: 700;
    }

    .font-mono {
      font-family: var(--font-mono);
    }

    /* Diagnostics */
    .diagnostic-item {
      padding: 12px 0;
      border-bottom: 1px solid var(--border-subtle);
    }

    .diagnostic-item:first-child {
      padding-top: 0;
    }

    .diag-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 13.5px;
    }

    .diag-desc {
      font-size: 12px;
      color: var(--text-muted);
      margin: 4px 0 0;
      line-height: 1.4;
    }

    .review-box-inner {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      background: var(--status-warning-bg);
      border: 1px solid var(--status-warning-border);
      color: #92400e;
      padding: 10px 14px;
      border-radius: var(--radius-md);
      font-size: 12.5px;
      margin-top: 14px;
    }

    .card-footer-actions {
      margin-top: 18px;
    }

    @media (max-width: 960px) {
      .details-grid-2col {
        grid-template-columns: 1fr;
      }
      .details-header-card {
        flex-direction: column;
        align-items: flex-start;
      }
      .header-status-group {
        align-self: flex-start;
      }
    }
  `]
})
export class InspectionDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(ApiService);

  inspectionId = '';
  item: InspectionItem | null = null;
  loading = true;
  errorMsg = '';

  ngOnInit() {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.inspectionId = id;
        this.loadDetails();
      } else {
        this.errorMsg = 'No inspection ID specified in route.';
        this.loading = false;
      }
    });
  }

  loadDetails() {
    this.loading = true;
    this.errorMsg = '';

    this.api.getInspection(this.inspectionId).subscribe({
      next: (data) => {
        this.item = data;
        this.loading = false;
      },
      error: (err) => {
        this.errorMsg = err?.error?.detail || `Unable to load record for Inspection '${this.inspectionId}'.`;
        this.loading = false;
      }
    });
  }

  getImageUrl(insp: InspectionItem): string {
    return this.api.resolveImageUrl(insp.image_url || insp.image_path);
  }

  getQualityColor(rate: number): string {
    if (rate >= 90) return 'var(--brand-600)';
    if (rate >= 75) return 'var(--status-warning)';
    return 'var(--status-defective)';
  }

  getStatusBadgeClass(status: string): string {
    const s = (status || '').toUpperCase();
    if (s === 'GOOD' || s === 'APPROVED') return 'badge-good';
    if (s === 'DEFECTIVE' || s === 'REJECTED') return 'badge-defective';
    if (s === 'NEEDS REVIEW' || s === 'WARNING') return 'badge-warning';
    return 'badge-neutral';
  }

  getDefectDescription(defect: string): string {
    const d = (defect || '').toUpperCase();
    switch (d) {
      case 'STAIN':
        return 'Surface discoloration or foreign liquid contaminant detected across textile fibers.';
      case 'HOLE':
        return 'Physical aperture or missing yarn structure causing light permeability rupture.';
      case 'TEAR':
        return 'Structural rip along the warp or weft direction requiring selvage rejection.';
      case 'BROKEN_THREAD':
        return 'Interrupted continuous filament or yarn tension anomaly.';
      case 'WRINKLE':
        return 'Severe surface creasing beyond allowable flatness tolerance.';
      case 'WEAVING_DEFECT':
        return 'Pattern inconsistency, misaligned picks, or loom tension flaw.';
      case 'NONE':
        return 'Optical scan demonstrates uniform fiber density and flawless thread distribution.';
      default:
        return 'Anomaly detected during visual optical texture comparison.';
    }
  }

  goToReview() {
    this.router.navigate(['/review-center']);
  }
}
