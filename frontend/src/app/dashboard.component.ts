import { Component, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, DashboardStats, HardwareStatus, InspectionItem } from './api.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, DatePipe, FormsModule],
  template: `
    <div class="dashboard-view">

      <!-- ── Loading State ── -->
      <div *ngIf="loading" class="state-container">
        <div class="spinner"></div>
        <h3 class="state-title">Loading telemetry and inspection records...</h3>
        <p class="state-description">Connecting to FabricGuard AI backend.</p>
      </div>

      <!-- ── Error State ── -->
      <div *ngIf="!loading && errorMsg" class="state-container">
        <div class="state-icon" style="color: #ef4444;">⚠</div>
        <h3 class="state-title">Unable to Load Dashboard</h3>
        <p class="state-description">{{errorMsg}}</p>
        <button class="btn btn-secondary" (click)="loadDashboardData()">↻ Retry Connection</button>
      </div>

      <!-- ── Main Dashboard Content ── -->
      <div *ngIf="!loading && !errorMsg">

        <!-- ══ TOP ROW: 3 MAIN INDUSTRIAL CARDS ══ -->
        <div class="top-cards-grid">

          <!-- CARD 1: LIVE CAMERA FEED / LATEST OPTICAL SPECIMEN -->
          <div class="fg-card camera-card">
            <div class="fg-card-header">
              <div>
                <h3 class="fg-card-title">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19 4h-3.2L14.4 2H9.6L8.2 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"></path></svg>
                  <span>Live Camera Feed</span>
                </h3>
                <p class="fg-card-subtitle">Optical inspection sensor acquisition</p>
              </div>
              <div class="camera-status-pill" [class.live]="latestInspection">
                <span class="cam-dot"></span>
                <span>{{ latestInspection ? (isLiveModel ? 'LIVE YOLO STREAM' : 'SPECIMEN ' + latestInspection.inspection_id) : 'ESP32-CAM STANDBY' }}</span>
              </div>
            </div>

            <div class="fg-card-body camera-body">
              <!-- Case A: Latest inspection image available -->
              <div *ngIf="latestInspection && (latestInspection.image_url || latestInspection.image_path)" class="specimen-viewport">
                <img [src]="resolveImageUrl(latestInspection.image_url || latestInspection.image_path)"
                     alt="Inspected Specimen"
                     class="specimen-image" />

                <!-- Bounding boxes overlay -->
                <div *ngFor="let box of latestBoxes" class="detection-bbox"
                     [style.left.%]="box.bbox_norm[0] * 100"
                     [style.top.%]="box.bbox_norm[1] * 100"
                     [style.width.%]="(box.bbox_norm[2] - box.bbox_norm[0]) * 100"
                     [style.height.%]="(box.bbox_norm[3] - box.bbox_norm[1]) * 100">
                  <span class="bbox-tag">{{box.class | uppercase}} {{box.confidence * 100 | number:'1.0-0'}}%</span>
                </div>

                <!-- Viewport metadata overlay footer -->
                <div class="viewport-overlay-meta">
                  <div class="overlay-left">
                    <span class="overlay-badge">RES 1600×1200</span>
                    <span class="overlay-badge">OV2640 OPTICAL</span>
                    <span class="overlay-badge">{{ latestInspection.fabric_type }}</span>
                  </div>
                  <div class="overlay-right">
                    <span>{{ latestInspection.created_at | date:'HH:mm:ss' }}</span>
                  </div>
                </div>
              </div>

              <!-- Case B: No image / camera disconnected placeholder -->
              <div *ngIf="!latestInspection || (!latestInspection.image_url && !latestInspection.image_path)" class="camera-placeholder">
                <div class="placeholder-scanline"></div>
                <div class="placeholder-content">
                  <div class="cam-icon-wrap">
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
                  </div>
                  <h4>Optical Camera Standby</h4>
                  <p>ESP32-CAM optical sensor is offline or awaiting specimen. Upload a fabric image or trigger a live inspection.</p>
                  <button class="btn btn-sm btn-primary" (click)="navigateToInspection()">
                    <span>◉ Start Live Inspection</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- CARD 2: DETECTION RESULT -->
          <div class="fg-card result-card">
            <div class="fg-card-header">
              <div>
                <h3 class="fg-card-title">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                  <span>Detection Result</span>
                </h3>
                <p class="fg-card-subtitle">AI classification & quality verification</p>
              </div>
              <span *ngIf="latestInspection" class="badge" [ngClass]="getStatusBadgeClass(latestInspection.status)">
                <span class="badge-dot"></span>
                {{ latestInspection.status === 'GOOD' ? 'PASSED / ACCEPT' : 'DEFECTIVE / REJECT' }}
              </span>
              <span *ngIf="!latestInspection" class="badge badge-neutral">No Inspections</span>
            </div>

            <div class="fg-card-body">
              <div *ngIf="latestInspection" class="result-body-content">
                <!-- Large Status / Class Banner -->
                <div class="result-banner" [class.defective]="latestInspection.status === 'DEFECTIVE'" [class.good]="latestInspection.status === 'GOOD'">
                  <div class="banner-icon">
                    <span *ngIf="latestInspection.status === 'DEFECTIVE'">⚠</span>
                    <span *ngIf="latestInspection.status === 'GOOD'">✓</span>
                  </div>
                  <div class="banner-info">
                    <span class="banner-sublabel">Detected Defect Class</span>
                    <strong class="banner-classname">
                      {{ latestInspection.defect_type === 'NONE' ? 'NO DEFECT DETECTED' : latestInspection.defect_type }}
                    </strong>
                    <span class="banner-status-text">
                      {{ latestInspection.status === 'GOOD' ? 'Confirmed Defect-Free • Standard Compliant' : 'Defect Detected • Rejected from Roll' }}
                    </span>
                  </div>
                </div>

                <!-- Confidence & Quality Meters -->
                <div class="metrics-meters">
                  <!-- Confidence Meter -->
                  <div class="meter-block">
                    <div class="meter-header">
                      <span class="meter-label">Model Confidence</span>
                      <strong class="meter-value" [style.color]="getConfidenceColor(latestInspection.confidence)">
                        {{ latestInspection.confidence }}%
                      </strong>
                    </div>
                    <div class="meter-track">
                      <div class="meter-fill"
                           [style.width.%]="latestInspection.confidence"
                           [style.background]="getConfidenceColor(latestInspection.confidence)"></div>
                    </div>
                  </div>

                  <!-- Quality Score Meter -->
                  <div class="meter-block">
                    <div class="meter-header">
                      <span class="meter-label">Fabric Quality Score</span>
                      <strong class="meter-value" [style.color]="getQualityColor(latestInspection.quality_score)">
                        {{ latestInspection.quality_score }}%
                      </strong>
                    </div>
                    <div class="meter-track">
                      <div class="meter-fill"
                           [style.width.%]="latestInspection.quality_score"
                           [style.background]="getQualityColor(latestInspection.quality_score)"></div>
                    </div>
                  </div>
                </div>

                <!-- Specimen Info Key-Value Grid -->
                <div class="specimen-meta-grid">
                  <div class="meta-item">
                    <span class="meta-key">Specimen ID</span>
                    <strong class="meta-val font-mono">{{ latestInspection.inspection_id }}</strong>
                  </div>
                  <div class="meta-item">
                    <span class="meta-key">Batch Code</span>
                    <strong class="meta-val font-mono">{{ latestInspection.batch_id }}</strong>
                  </div>
                  <div class="meta-item">
                    <span class="meta-key">Material Type</span>
                    <strong class="meta-val">{{ latestInspection.fabric_type }}</strong>
                  </div>
                  <div class="meta-item">
                    <span class="meta-key">Base Color</span>
                    <strong class="meta-val">{{ latestInspection.fabric_color || 'Standard' }}</strong>
                  </div>
                </div>
              </div>

              <!-- Empty state when no inspections yet -->
              <div *ngIf="!latestInspection" class="empty-result-state">
                <div class="state-icon">🔬</div>
                <h4>Awaiting Optical Inspection</h4>
                <p>No specimen records found. Run an inspection to view live defect classification, bounding boxes, and quality scoring.</p>
                <button class="btn btn-sm btn-primary" (click)="navigateToInspection()">New Inspection</button>
              </div>
            </div>
          </div>

          <!-- CARD 3: INSPECTION CONTROLS & SYSTEM STATUS -->
          <div class="fg-card controls-card">
            <div class="fg-card-header">
              <div>
                <h3 class="fg-card-title">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect><line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line></svg>
                  <span>Controls & Hardware</span>
                </h3>
                <p class="fg-card-subtitle">Quick triggers & peripheral telemetry</p>
              </div>
              <span class="badge badge-good">
                <span class="badge-dot"></span>System Ready
              </span>
            </div>

            <div class="fg-card-body">
              <!-- Action Trigger Buttons -->
              <div class="control-actions-group">
                <button class="btn btn-primary btn-block" (click)="navigateToInspection()">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                  <span>Start Live Inspection</span>
                </button>
                <button class="btn btn-secondary btn-block" disabled title="Requires physical ESP32-CAM video stream. Upload image instead.">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19 4h-3.2L14.4 2H9.6L8.2 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"></path></svg>
                  <span>Capture Frame (Camera Offline)</span>
                </button>
              </div>

              <!-- Hardware Telemetry List -->
              <div class="hardware-telemetry-list">
                <div class="telemetry-row" *ngFor="let item of statusItems">
                  <div class="telemetry-left">
                    <span class="status-dot" [ngClass]="item.dotClass"></span>
                    <span class="telemetry-name">{{ item.label }}</span>
                  </div>
                  <span class="status-pill" [ngClass]="item.pillClass">{{ item.value }}</span>
                </div>
              </div>

              <!-- Hardware note -->
              <div class="hardware-help-note">
                <span>ⓘ Hardware Prototype: Connect ESP32 Wi-Fi module to stream camera frames directly.</span>
              </div>
            </div>
          </div>

        </div>

        <!-- ══ ROW 2: 5 KPI SUMMARY CARDS ══ -->
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Total Inspected</span>
              <div class="kpi-icon-wrap" style="background: #eff6ff; color: #2563eb;">📊</div>
            </div>
            <div class="kpi-value">{{ stats.total_inspected }}</div>
            <div class="kpi-bottom"><span>Live database specimen records</span></div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Good Fabric</span>
              <div class="kpi-icon-wrap" style="background: #ecfdf5; color: #059669;">✓</div>
            </div>
            <div class="kpi-value" style="color: #059669;">{{ stats.good_fabric }}</div>
            <div class="kpi-bottom"><span>Passed industrial standards</span></div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Defective Fabric</span>
              <div class="kpi-icon-wrap" style="background: #fef2f2; color: #dc2626;">⚠</div>
            </div>
            <div class="kpi-value" [style.color]="stats.defective_fabric > 0 ? '#dc2626' : 'inherit'">
              {{ stats.defective_fabric }}
            </div>
            <div class="kpi-bottom"><span>Rejected flaws & surface defects</span></div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Quality Rate</span>
              <div class="kpi-icon-wrap" style="background: #fffbeb; color: #d97706;">★</div>
            </div>
            <div class="kpi-value" [style.color]="getQualityColor(stats.quality_rate)">
              {{ stats.quality_rate }}%
            </div>
            <div class="kpi-bottom">
              <div class="quality-progress-bar" style="width: 100%;">
                <div class="quality-progress-fill"
                     [style.width.%]="stats.quality_rate"
                     [style.background]="getQualityColor(stats.quality_rate)"></div>
              </div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-top">
              <span class="kpi-label">Active Batches</span>
              <div class="kpi-icon-wrap" style="background: #f0fdfa; color: #0d9488;">▤</div>
            </div>
            <div class="kpi-value">{{ stats.active_batches || 0 }}</div>
            <div class="kpi-bottom">
              <a routerLink="/batch-monitoring" style="color: var(--brand-600); font-weight: 600;">View batches →</a>
            </div>
          </div>
        </div>

        <!-- ══ ROW 3: ANALYTICS SECTION (CHARTS & OVERVIEWS) ══ -->
        <div class="analytics-row-grid">

          <!-- Defect Statistics Bar Chart -->
          <div class="fg-card">
            <div class="fg-card-header">
              <div>
                <h3 class="fg-card-title">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
                  <span>Defect Statistics</span>
                </h3>
                <p class="fg-card-subtitle">Defect distribution across 4 industrial classes</p>
              </div>
              <span class="badge badge-neutral">{{ stats.total_inspected }} records</span>
            </div>

            <div class="fg-card-body">
              <div *ngIf="stats.total_inspected === 0" class="empty-chart-note">
                <p>No defect records found. Run inspections to populate statistics.</p>
                <button class="btn btn-sm btn-primary" (click)="navigateToInspection()">Start Inspection</button>
              </div>

              <div *ngIf="stats.total_inspected > 0" class="defect-bar-chart">
                <div class="defect-bar-group" *ngFor="let d of defectChartData">
                  <div class="defect-bar-label">
                    <div class="label-left">
                      <span class="defect-dot" [style.background]="d.color"></span>
                      <span>{{ d.label }}</span>
                    </div>
                    <strong class="defect-count">{{ d.count }}</strong>
                  </div>
                  <div class="defect-bar-track">
                    <div class="defect-bar-fill"
                         [style.width.%]="getDefectBarWidth(d.count)"
                         [style.background]="d.color"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Quality Overview Doughnut -->
          <div class="fg-card">
            <div class="fg-card-header">
              <div>
                <h3 class="fg-card-title">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><path d="M12 2a10 10 0 0 1 10 10"></path></svg>
                  <span>Quality Overview</span>
                </h3>
                <p class="fg-card-subtitle">Accepted vs rejected sample distribution</p>
              </div>
              <span class="badge" [ngClass]="stats.quality_rate >= 80 ? 'badge-good' : 'badge-defective'">
                <span class="badge-dot"></span>
                {{ stats.quality_rate >= 80 ? 'Target Met' : 'Below Target' }}
              </span>
            </div>

            <div class="fg-card-body">
              <div *ngIf="stats.total_inspected === 0" class="empty-chart-note">
                <p>Run inspections to populate quality telemetry metrics.</p>
              </div>

              <div *ngIf="stats.total_inspected > 0" class="quality-overview-layout">
                <!-- SVG Doughnut Chart -->
                <div class="doughnut-wrapper">
                  <svg viewBox="0 0 120 120" class="doughnut-svg">
                    <circle cx="60" cy="60" r="45" fill="none" stroke="#f1f5f9" stroke-width="18"/>
                    <!-- Good segment -->
                    <circle cx="60" cy="60" r="45" fill="none"
                            stroke="#10b981" stroke-width="18"
                            stroke-dasharray="{{getArcLength(stats.good_fabric)}} 283"
                            stroke-dashoffset="0"
                            stroke-linecap="round"
                            transform="rotate(-90 60 60)"/>
                    <!-- Defective segment -->
                    <circle cx="60" cy="60" r="45" fill="none"
                            stroke="#ef4444" stroke-width="18"
                            stroke-dasharray="{{getArcLength(stats.defective_fabric)}} 283"
                            stroke-dashoffset="-{{getArcLength(stats.good_fabric)}}"
                            stroke-linecap="round"
                            transform="rotate(-90 60 60)"/>
                    <!-- Center label -->
                    <text x="60" y="55" text-anchor="middle" font-size="18" font-weight="800" fill="#0f172a">
                      {{ acceptancePct }}%
                    </text>
                    <text x="60" y="71" text-anchor="middle" font-size="9" font-weight="600" fill="#64748b">
                      Accepted
                    </text>
                  </svg>
                </div>

                <!-- Legend details -->
                <div class="doughnut-legend">
                  <div class="legend-row">
                    <span class="legend-swatch" style="background: #10b981;"></span>
                    <div>
                      <div class="legend-row-label">Accepted Fabric</div>
                      <div class="legend-row-val">{{ stats.good_fabric }} <small>({{ acceptancePct }}%)</small></div>
                    </div>
                  </div>
                  <div class="legend-row">
                    <span class="legend-swatch" style="background: #ef4444;"></span>
                    <div>
                      <div class="legend-row-label">Rejected Defective</div>
                      <div class="legend-row-val">{{ stats.defective_fabric }} <small>({{ rejectionPct }}%)</small></div>
                    </div>
                  </div>
                  <div class="legend-divider"></div>
                  <div class="legend-row">
                    <span class="legend-swatch" style="background: #2563eb;"></span>
                    <div>
                      <div class="legend-row-label">Total Inspected</div>
                      <div class="legend-row-val">{{ stats.total_inspected }}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>

        <!-- ══ ROW 4: RECENT INSPECTIONS TABLE ══ -->
        <div class="fg-card" style="margin-top: 24px;">
          <div class="fg-card-header">
            <div>
              <h3 class="fg-card-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
                <span>Recent Inspections</span>
              </h3>
              <p class="fg-card-subtitle">Latest fabric quality classifications and specimen logs</p>
            </div>
            <div class="table-header-tools">
              <!-- Search Input -->
              <input class="search-input" placeholder="Search ID, batch, defect..."
                     [(ngModel)]="searchQuery" (ngModelChange)="filterInspections()"
                     *ngIf="recentInspections.length > 0" />

              <!-- Status Filter Select -->
              <select class="filter-select" [(ngModel)]="selectedStatusFilter" (ngModelChange)="filterInspections()" *ngIf="recentInspections.length > 0">
                <option value="ALL">All Statuses</option>
                <option value="GOOD">Passed Only</option>
                <option value="DEFECTIVE">Defective Only</option>
              </select>

              <a routerLink="/inspection-results" class="btn btn-sm btn-secondary">View All Records →</a>
            </div>
          </div>

          <!-- Empty state when 0 inspections -->
          <div *ngIf="recentInspections.length === 0" class="state-container">
            <div class="state-icon">▣</div>
            <h3 class="state-title">No Inspection Records Yet</h3>
            <p class="state-description">Run your first fabric inspection to see automated optical classification records here.</p>
            <button class="btn btn-primary" (click)="navigateToInspection()">◉ Start Live Inspection</button>
          </div>

          <!-- Table with records -->
          <div *ngIf="recentInspections.length > 0" class="table-container" style="border: none; border-radius: 0;">
            <table class="modern-table">
              <thead>
                <tr>
                  <th>Inspection ID</th>
                  <th>Date / Time</th>
                  <th>Batch ID</th>
                  <th>Fabric Material</th>
                  <th>Defect Class</th>
                  <th>Confidence</th>
                  <th>Quality Score</th>
                  <th>Status</th>
                  <th>Mode</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let row of filteredInspections">
                  <td><strong class="font-mono text-main">{{ row.inspection_id }}</strong></td>
                  <td style="white-space: nowrap; font-size: 12px; color: var(--text-muted);">
                    {{ row.created_at | date:'dd MMM, HH:mm' }}
                  </td>
                  <td><span class="font-mono" style="font-size: 12px;">{{ row.batch_id }}</span></td>
                  <td>
                    <span>{{ row.fabric_type }}</span>
                    <small *ngIf="row.fabric_color" style="color: var(--text-muted); display: block; font-size: 11px;">
                      {{ row.fabric_color }}
                    </small>
                  </td>
                  <td>
                    <span [style.fontWeight]="row.defect_type !== 'NONE' ? '700' : '500'"
                          [style.color]="row.defect_type !== 'NONE' ? '#dc2626' : 'var(--text-secondary)'">
                      {{ row.defect_type === 'NONE' ? '— None (Clean)' : row.defect_type }}
                    </span>
                  </td>
                  <td>
                    <span [style.color]="getConfidenceColor(row.confidence)">{{ row.confidence }}%</span>
                  </td>
                  <td>
                    <span style="font-weight: 700;" [style.color]="getQualityColor(row.quality_score)">
                      {{ row.quality_score }}%
                    </span>
                  </td>
                  <td>
                    <span class="badge" [ngClass]="getStatusBadgeClass(row.status)">
                      <span class="badge-dot"></span>
                      {{ row.status }}
                    </span>
                  </td>
                  <td>
                    <span class="mode-tag" [class.live-tag]="row.inference_mode === 'real'">
                      {{ row.inference_mode === 'real' ? 'LIVE' : 'DEMO' }}
                    </span>
                  </td>
                  <td>
                    <a [routerLink]="['/inspection-details', row.inspection_id]" class="btn btn-sm btn-secondary">
                      Details
                    </a>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    .dashboard-view {
      display: flex;
      flex-direction: column;
      gap: 0;
    }

    /* ══ TOP ROW 3-CARDS GRID ══ */
    .top-cards-grid {
      display: grid;
      grid-template-columns: 1.3fr 1fr 1fr;
      gap: 20px;
      margin-bottom: 24px;
    }

    @media (max-width: 1200px) {
      .top-cards-grid {
        grid-template-columns: 1fr 1fr;
      }
      .controls-card {
        grid-column: span 2;
      }
    }

    @media (max-width: 800px) {
      .top-cards-grid {
        grid-template-columns: 1fr;
      }
      .controls-card {
        grid-column: auto;
      }
    }

    /* Card 1: Camera */
    .camera-card {
      display: flex;
      flex-direction: column;
    }

    .camera-status-pill {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      background: var(--bg-surface-alt);
      border: 1px solid var(--border-light);
      padding: 4px 10px;
      border-radius: 999px;
      letter-spacing: 0.3px;
    }
    .camera-status-pill.live {
      color: #0284c7;
      background: #f0f9ff;
      border-color: #bae6fd;
    }
    .cam-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #94a3b8;
    }
    .camera-status-pill.live .cam-dot {
      background: #0284c7;
      box-shadow: 0 0 6px #38bdf8;
    }

    .camera-body {
      padding: 16px;
      flex: 1;
      display: flex;
    }

    .specimen-viewport {
      position: relative;
      width: 100%;
      min-height: 240px;
      max-height: 300px;
      border-radius: var(--radius-md);
      overflow: hidden;
      background: #0f172a;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid #334155;
    }

    .specimen-image {
      width: 100%;
      height: 100%;
      max-height: 280px;
      object-fit: cover;
      display: block;
    }

    .detection-bbox {
      position: absolute;
      border: 2px solid #ef4444;
      background: rgba(239, 68, 68, 0.15);
      border-radius: 3px;
      pointer-events: none;
      box-shadow: 0 0 10px rgba(239, 68, 68, 0.4);
    }

    .bbox-tag {
      position: absolute;
      top: -20px;
      left: -2px;
      background: #ef4444;
      color: white;
      font-size: 10px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 3px;
      white-space: nowrap;
      letter-spacing: 0.3px;
    }

    .viewport-overlay-meta {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 8px 12px;
      background: linear-gradient(180deg, transparent, rgba(15, 23, 42, 0.85));
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: white;
      font-size: 11px;
    }

    .overlay-left {
      display: flex;
      gap: 6px;
    }

    .overlay-badge {
      background: rgba(255, 255, 255, 0.2);
      backdrop-filter: blur(4px);
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.3px;
    }

    .camera-placeholder {
      width: 100%;
      min-height: 240px;
      border: 2px dashed #cbd5e1;
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 24px;
      background: var(--bg-surface-alt);
      position: relative;
      overflow: hidden;
    }

    .placeholder-content {
      position: relative;
      z-index: 2;
      max-width: 280px;
    }

    .cam-icon-wrap {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: #e2e8f0;
      color: #64748b;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 12px;
    }

    .camera-placeholder h4 {
      margin: 0 0 6px;
      font-size: 15px;
      color: var(--text-main);
      font-weight: 700;
    }

    .camera-placeholder p {
      margin: 0 0 16px;
      font-size: 12px;
      color: var(--text-secondary);
      line-height: 1.4;
    }

    /* Card 2: Detection Result */
    .result-body-content {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .result-banner {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 14px 16px;
      border-radius: var(--radius-md);
      border: 1px solid transparent;
    }

    .result-banner.good {
      background: var(--status-good-bg);
      border-color: var(--status-good-border);
      color: var(--brand-700);
    }
    .result-banner.good .banner-icon {
      background: #10b981;
      color: white;
    }

    .result-banner.defective {
      background: var(--status-defective-bg);
      border-color: var(--status-defective-border);
      color: #b91c1c;
    }
    .result-banner.defective .banner-icon {
      background: #ef4444;
      color: white;
    }

    .banner-icon {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      font-weight: 800;
      flex-shrink: 0;
    }

    .banner-info {
      display: flex;
      flex-direction: column;
    }

    .banner-sublabel {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      opacity: 0.8;
    }

    .banner-classname {
      font-size: 17px;
      font-weight: 800;
      letter-spacing: -0.2px;
    }

    .banner-status-text {
      font-size: 11.5px;
      font-weight: 500;
      opacity: 0.85;
      margin-top: 2px;
    }

    .metrics-meters {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .meter-block {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .meter-header {
      display: flex;
      justify-content: space-between;
      font-size: 12.5px;
    }

    .meter-label {
      color: var(--text-secondary);
      font-weight: 600;
    }

    .meter-value {
      font-weight: 700;
    }

    .meter-track {
      height: 7px;
      background: #e2e8f0;
      border-radius: 999px;
      overflow: hidden;
    }

    .meter-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.3s ease;
    }

    .specimen-meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      padding-top: 8px;
      border-top: 1px solid var(--border-light);
    }

    .meta-item {
      display: flex;
      flex-direction: column;
      background: var(--bg-surface-alt);
      padding: 8px 10px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-light);
    }

    .meta-key {
      font-size: 10.5px;
      font-weight: 600;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }

    .meta-val {
      font-size: 13px;
      color: var(--text-main);
      margin-top: 2px;
    }

    .empty-result-state {
      padding: 30px 16px;
      text-align: center;
    }
    .empty-result-state h4 {
      margin: 10px 0 6px;
      font-size: 15px;
      color: var(--text-main);
    }
    .empty-result-state p {
      font-size: 12px;
      color: var(--text-secondary);
      margin: 0 0 16px;
    }

    /* Card 3: Controls */
    .control-actions-group {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-bottom: 18px;
    }

    .btn-block {
      width: 100%;
    }

    .hardware-telemetry-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      border-top: 1px solid var(--border-light);
      padding-top: 14px;
    }

    .telemetry-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 5px 8px;
      border-radius: var(--radius-sm);
      font-size: 12px;
      background: var(--bg-surface-alt);
    }

    .telemetry-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .telemetry-name {
      font-weight: 600;
      color: var(--text-secondary);
    }

    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
    }
    .status-dot.green { background: #10b981; }
    .status-dot.blue  { background: #2563eb; }
    .status-dot.amber { background: #f59e0b; }
    .status-dot.gray  { background: #94a3b8; }
    .status-dot.red   { background: #ef4444; }

    .status-pill {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 999px;
    }
    .status-pill.green { background: #ecfdf5; color: #047857; }
    .status-pill.blue  { background: #eff6ff; color: #1d4ed8; }
    .status-pill.amber { background: #fffbeb; color: #b45309; }
    .status-pill.gray  { background: #f1f5f9; color: #64748b; }
    .status-pill.red   { background: #fef2f2; color: #b91c1c; }

    .hardware-help-note {
      margin-top: 14px;
      font-size: 11px;
      color: var(--text-muted);
      line-height: 1.4;
      background: var(--bg-surface-alt);
      padding: 8px 10px;
      border-radius: var(--radius-sm);
      border-left: 3px solid var(--brand-500);
    }

    /* ══ ROW 3: ANALYTICS SECTION ══ */
    .analytics-row-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      margin-bottom: 24px;
    }

    @media (max-width: 900px) {
      .analytics-row-grid {
        grid-template-columns: 1fr;
      }
    }

    .defect-bar-chart {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .defect-bar-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .defect-bar-label {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 13px;
    }

    .label-left {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--text-secondary);
      font-weight: 500;
    }

    .defect-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
    }

    .defect-count {
      font-weight: 700;
      color: var(--text-main);
    }

    .defect-bar-track {
      height: 8px;
      background: #f1f5f9;
      border-radius: 999px;
      overflow: hidden;
    }

    .defect-bar-fill {
      height: 100%;
      border-radius: 999px;
      transition: width 0.4s ease;
    }

    .empty-chart-note {
      padding: 32px 16px;
      text-align: center;
      color: var(--text-muted);
      font-size: 13px;
    }

    /* Quality Overview */
    .quality-overview-layout {
      display: flex;
      align-items: center;
      gap: 28px;
    }

    .doughnut-wrapper {
      width: 140px;
      height: 140px;
      flex-shrink: 0;
    }

    .doughnut-svg {
      width: 100%;
      height: 100%;
    }

    .doughnut-legend {
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
    }

    .legend-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .legend-swatch {
      width: 10px;
      height: 10px;
      border-radius: 2px;
      flex-shrink: 0;
    }

    .legend-row-label {
      font-size: 12px;
      color: var(--text-muted);
    }

    .legend-row-val {
      font-size: 14px;
      font-weight: 700;
      color: var(--text-main);
    }

    .legend-row-val small {
      font-size: 11px;
      color: var(--text-muted);
      font-weight: normal;
    }

    .legend-divider {
      height: 1px;
      background: var(--border-light);
      margin: 2px 0;
    }

    /* Table Tools */
    .table-header-tools {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .search-input {
      padding: 6px 12px;
      font-size: 12.5px;
      border: 1px solid var(--border-light);
      border-radius: var(--radius-sm);
      outline: none;
      width: 190px;
      background: var(--bg-surface);
      color: var(--text-main);
    }
    .search-input:focus {
      border-color: var(--brand-500);
    }

    .filter-select {
      padding: 6px 10px;
      font-size: 12px;
      border: 1px solid var(--border-light);
      border-radius: var(--radius-sm);
      outline: none;
      background: var(--bg-surface);
      color: var(--text-secondary);
      font-weight: 500;
    }

    .mode-tag {
      font-size: 11px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
      background: #f1f5f9;
      color: #64748b;
    }
    .mode-tag.live-tag {
      background: #eff6ff;
      color: #2563eb;
    }

    .font-mono {
      font-family: var(--font-mono);
    }
    .text-main {
      color: var(--text-main);
    }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private router = inject(Router);

  stats: DashboardStats = {
    total_inspected: 0,
    good_fabric: 0,
    defective_fabric: 0,
    quality_rate: 100,
    pending_reviews: 0,
    active_batches: 0
  };

  recentInspections: InspectionItem[] = [];
  filteredInspections: InspectionItem[] = [];
  hardware: HardwareStatus | null = null;
  loading = true;
  errorMsg = '';
  searchQuery = '';
  selectedStatusFilter = 'ALL';
  currentDateTime = '';
  isLiveModel = false;

  defectBreakdown: { stain: number; hole: number; tear: number; thread_defect: number } = {
    stain: 0,
    hole: 0,
    tear: 0,
    thread_defect: 0
  };

  get latestInspection(): InspectionItem | null {
    return this.recentInspections.length > 0 ? this.recentInspections[0] : null;
  }

  get latestBoxes(): any[] {
    const insp = this.latestInspection;
    if (!insp) return [];
    if (Array.isArray(insp.bounding_boxes)) return insp.bounding_boxes;
    if (typeof insp.bounding_boxes === 'string') {
      try {
        return JSON.parse(insp.bounding_boxes);
      } catch {
        return [];
      }
    }
    return [];
  }

  get defectChartData() {
    return [
      { label: 'Stain',         count: this.defectBreakdown.stain,         color: '#f59e0b' },
      { label: 'Hole',          count: this.defectBreakdown.hole,          color: '#ef4444' },
      { label: 'Tear',          count: this.defectBreakdown.tear,          color: '#8b5cf6' },
      { label: 'Thread Defect', count: this.defectBreakdown.thread_defect,  color: '#0ea5e9' },
    ];
  }

  get statusItems() {
    const hw = this.hardware;
    return [
      {
        label: 'Optical Camera (ESP32-CAM)',
        value: hw?.camera || 'Disconnected — Demo Feed',
        dotClass: (hw?.camera && hw.camera !== 'Disconnected — Demo Mode') ? 'green' : 'amber',
        pillClass: (hw?.camera && hw.camera !== 'Disconnected — Demo Mode') ? 'green' : 'amber'
      },
      {
        label: 'ESP32 Controller',
        value: hw?.esp32 || 'Disconnected — Standby',
        dotClass: (hw?.esp32 && hw.esp32 !== 'Disconnected — Demo Mode') ? 'green' : 'amber',
        pillClass: (hw?.esp32 && hw.esp32 !== 'Disconnected — Demo Mode') ? 'green' : 'amber'
      },
      {
        label: 'OLED Display Terminal',
        value: hw?.oled || 'Simulated (Prototype)',
        dotClass: 'amber',
        pillClass: 'amber'
      },
      {
        label: 'Buzzer Alarm',
        value: hw?.buzzer || 'Simulated (Prototype)',
        dotClass: 'amber',
        pillClass: 'amber'
      },
      {
        label: 'AI Vision Model',
        value: hw?.ai_model || (this.isLiveModel ? 'LIVE MODEL — YOLO' : 'DEMO MODE — Simulated'),
        dotClass: this.isLiveModel ? 'green' : 'blue',
        pillClass: this.isLiveModel ? 'green' : 'blue'
      },
      {
        label: 'Backend Engine API',
        value: hw?.backend || 'Online',
        dotClass: 'green',
        pillClass: 'green'
      },
      {
        label: 'Database Storage',
        value: hw?.database || 'Online',
        dotClass: hw?.database === 'Online' ? 'green' : 'red',
        pillClass: hw?.database === 'Online' ? 'green' : 'red'
      },
    ];
  }

  get acceptancePct(): number {
    if (this.stats.total_inspected === 0) return 100;
    return Math.round((this.stats.good_fabric / this.stats.total_inspected) * 100);
  }

  get rejectionPct(): number {
    return 100 - this.acceptancePct;
  }

  private clockTimer: any;

  ngOnInit() {
    this.updateClock();
    this.clockTimer = setInterval(() => this.updateClock(), 1000);
    this.loadDashboardData();
  }

  ngOnDestroy() {
    if (this.clockTimer) clearInterval(this.clockTimer);
  }

  private updateClock() {
    const now = new Date();
    this.currentDateTime = now.toLocaleString('en-IN', {
      weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }

  resolveImageUrl(pathOrUrl: string | undefined): string {
    return this.api.resolveImageUrl(pathOrUrl);
  }

  loadDashboardData() {
    this.loading = true;
    this.errorMsg = '';

    this.api.getDashboard().subscribe({
      next: (data: any) => {
        this.stats = data;
        if (data.defect_breakdown) {
          this.defectBreakdown = data.defect_breakdown;
        }
        if (data.recent_inspections?.length > 0) {
          this.recentInspections = data.recent_inspections;
        } else {
          this.api.getInspections().subscribe({
            next: (items) => {
              this.recentInspections = items.slice(0, 10);
              this.filterInspections();
            },
            error: () => {}
          });
        }
        this.filterInspections();
        this.loading = false;
      },
      error: (err) => {
        this.errorMsg = err?.error?.detail || err?.message || 'Failed to connect to backend server';
        this.loading = false;
      }
    });

    this.api.getHardwareStatus().subscribe({
      next: (hw: any) => {
        this.hardware = hw;
        this.isLiveModel = hw?.inference_mode === 'real';
      },
      error: () => {
        this.hardware = {
          camera: 'Disconnected — Demo Mode',
          esp32: 'Disconnected — Demo Mode',
          oled: 'Simulated (Prototype)',
          ai_model: 'DEMO MODE — Simulated Inference',
          backend: 'Online',
          database: 'Online'
        };
        this.isLiveModel = false;
      }
    });
  }

  filterInspections() {
    let list = [...this.recentInspections];

    if (this.selectedStatusFilter !== 'ALL') {
      list = list.filter(r => (r.status || '').toUpperCase() === this.selectedStatusFilter);
    }

    const q = this.searchQuery.toLowerCase().trim();
    if (q) {
      list = list.filter(r =>
        (r.inspection_id || '').toLowerCase().includes(q) ||
        (r.batch_id || '').toLowerCase().includes(q) ||
        (r.fabric_type || '').toLowerCase().includes(q) ||
        (r.defect_type || '').toLowerCase().includes(q) ||
        (r.status || '').toLowerCase().includes(q)
      );
    }

    this.filteredInspections = list;
  }

  getDefectBarWidth(count: number): number {
    const max = Math.max(
      this.defectBreakdown.stain, this.defectBreakdown.hole,
      this.defectBreakdown.tear, this.defectBreakdown.thread_defect, 1
    );
    return Math.round((count / max) * 100);
  }

  getArcLength(count: number): number {
    const circumference = 2 * Math.PI * 45; // r=45
    if (this.stats.total_inspected === 0) return 0;
    return Math.round((count / this.stats.total_inspected) * circumference * 10) / 10;
  }

  getQualityColor(rate: number): string {
    if (rate >= 90) return '#10b981';
    if (rate >= 75) return '#f59e0b';
    return '#ef4444';
  }

  getConfidenceColor(conf: number): string {
    if (conf >= 85) return '#2563eb';
    if (conf >= 70) return '#f59e0b';
    return '#ef4444';
  }

  getStatusBadgeClass(status: string): string {
    const s = (status || '').toUpperCase();
    if (s === 'GOOD' || s === 'APPROVED') return 'badge-good';
    if (s === 'DEFECTIVE' || s === 'REJECTED') return 'badge-defective';
    if (s === 'NEEDS REVIEW') return 'badge-warning';
    return 'badge-neutral';
  }

  navigateToInspection() {
    this.router.navigate(['/live-inspection']);
  }
}
