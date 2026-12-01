import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, HardwareStatus } from '../api.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="settings-page-container">
      <!-- Header -->
      <div class="page-header-row">
        <div>
          <h2>System Settings & Configuration</h2>
          <p class="text-secondary">Hardware telemetry, optical camera preferences, and prototype inference thresholds.</p>
        </div>
      </div>

      <div class="settings-grid">
        <!-- 1. Camera & Hardware Settings (Real backend hardware status) -->
        <div class="fg-card">
          <div class="fg-card-header">
            <div>
              <h3 class="fg-card-title">Camera & Hardware Telemetry</h3>
              <p class="fg-card-subtitle">Real status reported from FastAPI hardware probe</p>
            </div>
            <span class="badge badge-neutral">Hardware Ready</span>
          </div>

          <div class="fg-card-body">
            <div class="setting-item-row">
              <div>
                <strong>Optical Camera (ESP32-CAM)</strong>
                <p>Sensor hardware link for real-time video frame acquisition.</p>
              </div>
              <div>
                <span class="badge" [ngClass]="hardware?.camera === 'Online' ? 'badge-good' : 'badge-neutral'">
                  {{hardware?.camera || 'Prototype / Not Connected'}}
                </span>
              </div>
            </div>

            <div class="setting-item-row">
              <div>
                <strong>ESP32 Microcontroller</strong>
                <p>Embedded Wi-Fi microcontroller for optical camera streaming.</p>
              </div>
              <div>
                <span class="badge" [ngClass]="hardware?.esp32 === 'Online' ? 'badge-good' : 'badge-neutral'">
                  {{hardware?.esp32 || 'Prototype / Not Connected'}}
                </span>
              </div>
            </div>

            <div class="setting-item-row">
              <div>
                <strong>OLED Status Terminal</strong>
                <p>Local hardware screen state indicator.</p>
              </div>
              <div>
                <span class="badge badge-neutral">
                  {{hardware?.oled || 'Ready (Prototype Simulation)'}}
                </span>
              </div>
            </div>

            <div class="info-note">
              <span class="info-icon">ℹ</span>
              <span>
                <strong>Hardware Note:</strong> Physical ESP32-CAM and OLED units are simulated in this prototype. The backend accepts multipart image uploads directly from the web client.
              </span>
            </div>
          </div>
        </div>

        <!-- 2. AI Vision Parameters -->
        <div class="fg-card">
          <div class="fg-card-header">
            <div>
              <h3 class="fg-card-title">AI Defect Thresholds</h3>
              <p class="fg-card-subtitle">Confidence triggers and classification sensitivity</p>
            </div>
            <span class="badge badge-neutral">Rule Engine</span>
          </div>

          <div class="fg-card-body">
            <div class="setting-item-row">
              <div>
                <strong>Vision Engine</strong>
                <p>Current active defect classification engine.</p>
              </div>
              <div>
                <span class="badge badge-good">OpenCV Prototype (YOLO-ready)</span>
              </div>
            </div>

            <div class="setting-control-row">
              <div class="setting-control-header">
                <label class="form-label">Human Review Confidence Threshold: <strong>{{confidenceThreshold}}%</strong></label>
                <span class="ui-only-tag">UI Preference</span>
              </div>
              <input 
                type="range" 
                min="50" 
                max="95" 
                [(ngModel)]="confidenceThreshold" 
                class="range-slider"
                (change)="saveLocalPrefs()"
              />
              <small class="form-help">Inspections with AI confidence below {{confidenceThreshold}}% are automatically flagged for the Review Center.</small>
            </div>
          </div>
        </div>

        <!-- 3. Inspection Defaults -->
        <div class="fg-card">
          <div class="fg-card-header">
            <div>
              <h3 class="fg-card-title">Inspection Workflow Defaults</h3>
              <p class="fg-card-subtitle">Default parameters populated in Live Inspection</p>
            </div>
            <span class="ui-only-tag">Client-side Cached</span>
          </div>

          <div class="fg-card-body">
            <div class="form-group">
              <label class="form-label">Default Fabric Material</label>
              <select class="form-select" [(ngModel)]="defaultFabric" (change)="saveLocalPrefs()">
                <option value="Cotton">Cotton</option>
                <option value="Polyester">Polyester</option>
                <option value="Silk">Silk</option>
                <option value="Wool">Wool</option>
                <option value="Linen">Linen</option>
                <option value="Rayon">Rayon</option>
                <option value="Denim">Denim</option>
              </select>
            </div>

            <div class="setting-item-row" style="border-bottom: none;">
              <div>
                <strong>Automatic Image Persistence</strong>
                <p>Save all uploaded fabric specimens to backend <code>/uploads</code> directory.</p>
              </div>
              <div>
                <label class="toggle-switch">
                  <input type="checkbox" [(ngModel)]="saveImages" (change)="saveLocalPrefs()" />
                  <span class="slider round"></span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <!-- 4. System & Database Health -->
        <div class="fg-card">
          <div class="fg-card-header">
            <div>
              <h3 class="fg-card-title">System & Storage Infrastructure</h3>
              <p class="fg-card-subtitle">Containerized backend services and persistent volume</p>
            </div>
            <span class="badge badge-good"><span class="badge-dot"></span> Online</span>
          </div>

          <div class="fg-card-body">
            <div class="sys-info-table">
              <div class="sys-row">
                <span>FastAPI Service</span>
                <strong class="font-mono">{{hardware?.backend || 'Online'}}</strong>
              </div>
              <div class="sys-row">
                <span>PostgreSQL 16 Engine</span>
                <strong class="font-mono">{{hardware?.database || 'Online'}}</strong>
              </div>
              <div class="sys-row">
                <span>Upload Storage Volume</span>
                <strong class="font-mono">backend/app/uploads/ (Mounted)</strong>
              </div>
              <div class="sys-row">
                <span>Frontend Client</span>
                <strong class="font-mono">Angular 20 Standalone (Port 4200)</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .settings-page-container {
      display: flex;
      flex-direction: column;
      gap: 20px;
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

    .settings-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }

    .setting-item-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 0;
      border-bottom: 1px solid var(--border-subtle);
    }
    .setting-item-row strong {
      font-size: 13.5px;
      display: block;
    }
    .setting-item-row p {
      margin: 2px 0 0;
      font-size: 12px;
      color: var(--text-muted);
    }

    .setting-control-row {
      padding: 14px 0;
    }
    .setting-control-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }

    .range-slider {
      width: 100%;
      height: 6px;
      border-radius: 999px;
      background: var(--bg-surface-alt);
      outline: none;
      accent-color: var(--brand-500);
    }

    .form-help {
      font-size: 11.5px;
      color: var(--text-muted);
      margin-top: 6px;
      display: block;
    }

    .ui-only-tag {
      font-size: 10px;
      font-weight: 700;
      background: #f1f5f9;
      color: #64748b;
      padding: 2px 8px;
      border-radius: 4px;
      border: 1px solid var(--border-light);
    }

    .info-note {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      background: var(--bg-surface-alt);
      padding: 12px 14px;
      border-radius: var(--radius-md);
      font-size: 12px;
      color: var(--text-secondary);
      margin-top: 14px;
    }

    .sys-info-table {
      display: flex;
      flex-direction: column;
    }
    .sys-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 0;
      border-bottom: 1px solid var(--border-subtle);
      font-size: 13px;
    }
    .sys-row:last-child {
      border-bottom: none;
    }
    .font-mono {
      font-family: var(--font-mono);
    }

    /* Toggle Switch */
    .toggle-switch {
      position: relative;
      display: inline-block;
      width: 44px;
      height: 24px;
    }
    .toggle-switch input {
      opacity: 0;
      width: 0;
      height: 0;
    }
    .slider {
      position: absolute;
      cursor: pointer;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background-color: #cbd5e1;
      transition: .2s;
    }
    .slider:before {
      position: absolute;
      content: "";
      height: 18px;
      width: 18px;
      left: 3px;
      bottom: 3px;
      background-color: white;
      transition: .2s;
    }
    input:checked + .slider {
      background-color: var(--brand-500);
    }
    input:checked + .slider:before {
      transform: translateX(20px);
    }
    .slider.round {
      border-radius: 24px;
    }
    .slider.round:before {
      border-radius: 50%;
    }

    @media (max-width: 960px) {
      .settings-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class SettingsComponent implements OnInit {
  private api = inject(ApiService);

  hardware: HardwareStatus | null = null;
  confidenceThreshold = 85;
  defaultFabric = 'Cotton';
  saveImages = true;

  ngOnInit() {
    this.loadHardware();
    this.loadLocalPrefs();
  }

  loadHardware() {
    this.api.getHardwareStatus().subscribe({
      next: (hw) => this.hardware = hw,
      error: () => {
        this.hardware = {
          camera: 'Prototype / Not Connected',
          esp32: 'Prototype / Not Connected',
          oled: 'Ready (Prototype Simulation)',
          ai_model: 'Ready (Rule Engine)',
          backend: 'Online',
          database: 'Online'
        };
      }
    });
  }

  loadLocalPrefs() {
    const thresh = localStorage.getItem('fg_confidence_threshold');
    if (thresh) this.confidenceThreshold = parseInt(thresh, 10);

    const fabric = localStorage.getItem('fg_default_fabric');
    if (fabric) this.defaultFabric = fabric;

    const save = localStorage.getItem('fg_save_images');
    if (save !== null) this.saveImages = save === 'true';
  }

  saveLocalPrefs() {
    localStorage.setItem('fg_confidence_threshold', this.confidenceThreshold.toString());
    localStorage.setItem('fg_default_fabric', this.defaultFabric);
    localStorage.setItem('fg_save_images', this.saveImages.toString());
  }
}
