import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="landing-page">
      <!-- 1. Navigation Bar -->
      <nav class="landing-nav">
        <div class="nav-container">
          <div class="nav-brand">
            <div class="brand-icon">FG</div>
            <div class="brand-name">
              <strong>FabricGuard AI</strong>
              <small>Industrial Quality Platform</small>
            </div>
          </div>

          <div class="nav-links">
            <a href="#hero">Home</a>
            <a href="#features">Features</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#defects">Defects</a>
            <a href="#technology">Technology</a>
          </div>

          <div class="nav-actions">
            <button class="btn btn-outline" (click)="goToLogin()">Sign In</button>
            <button class="btn btn-primary" (click)="startInspection()">Start Inspection &rarr;</button>
          </div>
        </div>
      </nav>

      <!-- 2. Hero Section -->
      <section id="hero" class="hero-section">
        <div class="hero-container">
          <div class="hero-content">
            <div class="hero-badge">
              <span class="pulse-dot"></span>
              <span>AI-Powered Automated Inspection v1.0</span>
            </div>
            <h1 class="hero-title">Smart Fabric Quality Inspection</h1>
            <p class="hero-subtitle">
              Detect fabric defects, monitor quality, and manage inspections with AI-powered automation. Built for high-throughput textile mills and precision manufacturing.
            </p>
            <div class="hero-buttons">
              <button class="btn btn-primary btn-lg" (click)="startInspection()">
                <span>Start Inspection</span>
                <span>&rarr;</span>
              </button>
              <a href="#features" class="btn btn-secondary btn-lg">Explore Features</a>
            </div>

            <div class="hero-stats-row">
              <div class="hero-stat-item">
                <strong>98.4%</strong>
                <span>Inspection Accuracy</span>
              </div>
              <div class="stat-divider"></div>
              <div class="hero-stat-item">
                <strong>< 250ms</strong>
                <span>Analysis Latency</span>
              </div>
              <div class="stat-divider"></div>
              <div class="hero-stat-item">
                <strong>6+</strong>
                <span>Defect Classes</span>
              </div>
            </div>
          </div>

          <!-- 3. Visual Inspection Panel Card -->
          <div class="hero-visual">
            <div class="inspection-panel-mockup">
              <div class="mockup-header">
                <div class="mockup-dots">
                  <span class="dot red"></span>
                  <span class="dot yellow"></span>
                  <span class="dot green"></span>
                </div>
                <div class="mockup-title">ESP32-CAM Stream &bull; Live Telemetry</div>
                <div class="mockup-status">ANALYZING</div>
              </div>

              <div class="mockup-viewport">
                <div class="fabric-weave-pattern"></div>
                <div class="detection-overlay">
                  <div class="bounding-box">
                    <span class="bbox-label">DEFECT: WEAVING_DEFECT (94.2%)</span>
                    <span class="bbox-corner tl"></span>
                    <span class="bbox-corner tr"></span>
                    <span class="bbox-corner bl"></span>
                    <span class="bbox-corner br"></span>
                  </div>
                </div>
                <div class="scanner-laser"></div>
              </div>

              <div class="mockup-footer">
                <div class="telemetry-pill">
                  <span class="tel-label">Batch</span>
                  <span class="tel-val">BATCH-COTTON-09</span>
                </div>
                <div class="telemetry-pill">
                  <span class="tel-label">Quality Score</span>
                  <span class="tel-val green">88% (Good)</span>
                </div>
                <div class="telemetry-pill">
                  <span class="tel-label">Hardware</span>
                  <span class="tel-val">ESP32-CAM WiFi</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 4. Features Section -->
      <section id="features" class="features-section">
        <div class="section-container">
          <div class="section-header text-center">
            <span class="section-tag">ENGINEERED FOR PRODUCTION</span>
            <h2 class="section-title">Comprehensive Inspection Capabilities</h2>
            <p class="section-subtitle">
              Every stage of textile manufacturing monitored with millisecond-precision computer vision.
            </p>
          </div>

          <div class="features-grid">
            <div class="feature-card">
              <div class="feature-icon-box brand">👁</div>
              <h3>AI Defect Detection</h3>
              <p>Automated visual recognition for stains, tears, holes, and thread inconsistencies with deep convolutional neural classification.</p>
            </div>

            <div class="feature-card">
              <div class="feature-icon-box emerald">★</div>
              <h3>Quality Scoring</h3>
              <p>Dynamic 0–100% quality indexing based on defect severity, fabric density metrics, and tolerance thresholds.</p>
            </div>

            <div class="feature-card">
              <div class="feature-icon-box blue">⚡</div>
              <h3>Real-Time Inspection</h3>
              <p>Instant multipart image processing through FastAPI backend with sub-second response times and image persistence.</p>
            </div>

            <div class="feature-card">
              <div class="feature-icon-box purple">▤</div>
              <h3>Batch Monitoring</h3>
              <p>Group fabric rolls and production batches to track aggregate defect rates, trends, and pass/fail thresholds.</p>
            </div>

            <div class="feature-card">
              <div class="feature-icon-box amber">📊</div>
              <h3>Analytics & Reporting</h3>
              <p>Visual quality distribution charts, defect occurrence matrices, and fabric type comparisons across production runs.</p>
            </div>

            <div class="feature-card">
              <div class="feature-icon-box teal">✓</div>
              <h3>Human Review</h3>
              <p>Closed-loop verification center for low-confidence classifications, human override approvals, and defect corrections.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- 5. How It Works Pipeline -->
      <section id="how-it-works" class="how-section">
        <div class="section-container">
          <div class="section-header text-center">
            <span class="section-tag">ARCHITECTURE & PIPELINE</span>
            <h2 class="section-title">How FabricGuard AI Works</h2>
            <p class="section-subtitle">
              End-to-end hardware-to-cloud inspection pipeline designed for seamless mill automation.
            </p>
          </div>

          <div class="pipeline-flow">
            <div class="pipeline-step">
              <div class="step-badge">1</div>
              <h4>Fabric</h4>
              <p>Roll unwound through the optical inspection line</p>
            </div>
            <div class="pipeline-connector">&rarr;</div>

            <div class="pipeline-step">
              <div class="step-badge">2</div>
              <h4>Camera</h4>
              <p>ESP32-CAM captures high-res fabric frame</p>
            </div>
            <div class="pipeline-connector">&rarr;</div>

            <div class="pipeline-step">
              <div class="step-badge">3</div>
              <h4>Image Processing</h4>
              <p>OpenCV normalization & contrast filtering</p>
            </div>
            <div class="pipeline-connector">&rarr;</div>

            <div class="pipeline-step">
              <div class="step-badge">4</div>
              <h4>AI Detection</h4>
              <p>Deep neural inference & defect taxonomy</p>
            </div>
            <div class="pipeline-connector">&rarr;</div>

            <div class="pipeline-step">
              <div class="step-badge">5</div>
              <h4>Quality Score</h4>
              <p>Severity assessment & status determination</p>
            </div>
            <div class="pipeline-connector">&rarr;</div>

            <div class="pipeline-step">
              <div class="step-badge">6</div>
              <h4>Database</h4>
              <p>PostgreSQL audit log & image repository</p>
            </div>
            <div class="pipeline-connector">&rarr;</div>

            <div class="pipeline-step">
              <div class="step-badge">7</div>
              <h4>Dashboard</h4>
              <p>Real-time analytics & operator review</p>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. Supported Defects -->
      <section id="defects" class="defects-section">
        <div class="section-container">
          <div class="section-header text-center">
            <span class="section-tag">TAXONOMY</span>
            <h2 class="section-title">Supported Fabric Defect Classes</h2>
            <p class="section-subtitle">Trained to detect and classify common industrial fabric flaws.</p>
          </div>

          <div class="defects-grid">
            <div class="defect-pill-card">
              <span class="defect-icon">💧</span>
              <div>
                <strong>Stain</strong>
                <small>Oil, grease, dye smudges, wet spots</small>
              </div>
            </div>
            <div class="defect-pill-card">
              <span class="defect-icon">⭕</span>
              <div>
                <strong>Hole</strong>
                <small>Punctures, needle damage, missing weave</small>
              </div>
            </div>
            <div class="defect-pill-card">
              <span class="defect-icon">⚡</span>
              <div>
                <strong>Tear</strong>
                <small>Structural rips, selvage cuts, snags</small>
              </div>
            </div>
            <div class="defect-pill-card">
              <span class="defect-icon">🧵</span>
              <div>
                <strong>Weaving Defect</strong>
                <small>Broken threads, loose warp, missing picks</small>
              </div>
            </div>
            <div class="defect-pill-card">
              <span class="defect-icon">〰</span>
              <div>
                <strong>Wrinkle</strong>
                <small>Severe creases, rolling, uneven tension</small>
              </div>
            </div>
            <div class="defect-pill-card">
              <span class="defect-icon">⚙</span>
              <div>
                <strong>Other Flaws</strong>
                <small>Color variations, contamination, knotting</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 7. Technology Stack Section -->
      <section id="technology" class="tech-section">
        <div class="section-container">
          <div class="section-header text-center">
            <span class="section-tag">MODERN FULL-STACK</span>
            <h2 class="section-title">Industrial Tech Stack</h2>
            <p class="section-subtitle">Robust, production-proven technologies running inside Docker containers.</p>
          </div>

          <div class="tech-grid">
            <div class="tech-item">
              <span class="tech-badge">Frontend</span>
              <strong>Angular 20</strong>
              <small>TypeScript, SCSS & Reactive State</small>
            </div>
            <div class="tech-item">
              <span class="tech-badge">Backend</span>
              <strong>FastAPI</strong>
              <small>Python 3.12, Uvicorn & RESTful APIs</small>
            </div>
            <div class="tech-item">
              <span class="tech-badge">Vision AI</span>
              <strong>OpenCV & YOLO-Ready</strong>
              <small>Computer Vision & Detection Pipelines</small>
            </div>
            <div class="tech-item">
              <span class="tech-badge">Storage</span>
              <strong>PostgreSQL 16</strong>
              <small>SQLAlchemy ORM & Idempotent Migrations</small>
            </div>
            <div class="tech-item">
              <span class="tech-badge">Embedded</span>
              <strong>ESP32-CAM & OLED</strong>
              <small>Hardware Capture & Field Telemetry</small>
            </div>
            <div class="tech-item">
              <span class="tech-badge">DevOps</span>
              <strong>Docker Compose</strong>
              <small>Multi-Container Orchestration</small>
            </div>
          </div>
        </div>
      </section>

      <!-- 8. Call to Action -->
      <section class="cta-section">
        <div class="section-container text-center">
          <h2>Start inspecting fabric smarter.</h2>
          <p>Deploy automated quality inspection to reduce scrap and elevate fabric grades.</p>
          <div style="display: flex; justify-content: center; gap: 14px; margin-top: 24px;">
            <button class="btn btn-primary btn-lg" (click)="startInspection()">Launch Live Inspection &rarr;</button>
            <button class="btn btn-secondary btn-lg" (click)="goToLogin()">Sign In as Inspector</button>
          </div>
        </div>
      </section>

      <!-- 9. Footer -->
      <footer class="landing-footer">
        <div class="footer-container">
          <div class="footer-left">
            <div style="display: flex; align-items: center; gap: 10px;">
              <div class="brand-icon" style="width: 28px; height: 28px; font-size: 12px;">FG</div>
              <strong>FabricGuard AI</strong>
            </div>
            <p>Smart Fabric Quality Inspection and Monitoring Platform</p>
          </div>
          <div class="footer-right">
            <span>Docker &bull; FastAPI &bull; Angular &bull; PostgreSQL &bull; ESP32-CAM</span>
            <small>&copy; 2026 FabricGuard AI. All rights reserved.</small>
          </div>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .landing-page {
      background: #ffffff;
      color: #0f172a;
      overflow-x: hidden;
    }

    /* Navbar */
    .landing-nav {
      position: sticky;
      top: 0;
      z-index: 100;
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border-light);
    }
    .nav-container {
      max-width: 1280px;
      margin: 0 auto;
      padding: 14px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .nav-brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .brand-name strong {
      font-size: 16px;
      font-weight: 800;
      display: block;
      line-height: 1.2;
    }
    .brand-name small {
      font-size: 11px;
      color: var(--brand-600);
      font-weight: 600;
      letter-spacing: 0.3px;
    }
    .nav-links {
      display: flex;
      align-items: center;
      gap: 28px;
    }
    .nav-links a {
      font-size: 14px;
      font-weight: 600;
      color: var(--text-secondary);
      transition: color 0.15s ease;
    }
    .nav-links a:hover {
      color: var(--brand-600);
    }
    .nav-actions {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    /* Hero */
    .hero-section {
      padding: 70px 24px 90px;
      background: linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
      border-bottom: 1px solid var(--border-light);
    }
    .hero-container {
      max-width: 1280px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: 1.1fr 0.9fr;
      gap: 48px;
      align-items: center;
    }
    .hero-badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: var(--brand-50);
      border: 1px solid var(--brand-100);
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      color: var(--brand-700);
      margin-bottom: 20px;
    }
    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--brand-500);
      box-shadow: 0 0 8px var(--brand-500);
    }
    .hero-title {
      font-size: 48px;
      font-weight: 800;
      line-height: 1.15;
      letter-spacing: -1px;
      color: #0f172a;
      margin: 0 0 18px;
    }
    .hero-subtitle {
      font-size: 17px;
      line-height: 1.6;
      color: var(--text-secondary);
      margin: 0 0 32px;
      max-width: 540px;
    }
    .hero-buttons {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 40px;
    }
    .hero-stats-row {
      display: flex;
      align-items: center;
      gap: 28px;
      padding-top: 24px;
      border-top: 1px solid var(--border-light);
    }
    .hero-stat-item strong {
      display: block;
      font-size: 24px;
      font-weight: 800;
      color: var(--text-main);
    }
    .hero-stat-item span {
      font-size: 12px;
      color: var(--text-muted);
      font-weight: 600;
    }
    .stat-divider {
      width: 1px;
      height: 32px;
      background: var(--border-light);
    }

    /* Mockup */
    .inspection-panel-mockup {
      background: #0f172a;
      border-radius: 16px;
      border: 1px solid #1e293b;
      box-shadow: 0 20px 40px -10px rgba(15, 23, 42, 0.4);
      overflow: hidden;
      color: white;
    }
    .mockup-header {
      background: #1e293b;
      padding: 12px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      border-bottom: 1px solid #334155;
    }
    .mockup-dots {
      display: flex;
      gap: 6px;
    }
    .dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
    }
    .dot.red { background: #ef4444; }
    .dot.yellow { background: #f59e0b; }
    .dot.green { background: #10b981; }
    .mockup-title {
      font-weight: 600;
      color: #94a3b8;
    }
    .mockup-status {
      font-size: 10px;
      font-weight: 800;
      background: rgba(16, 185, 129, 0.2);
      color: #34d399;
      padding: 3px 8px;
      border-radius: 4px;
      border: 1px solid rgba(16, 185, 129, 0.3);
    }
    .mockup-viewport {
      height: 280px;
      position: relative;
      background: #141e2a;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .fabric-weave-pattern {
      position: absolute;
      inset: 0;
      background-image: radial-gradient(rgba(255, 255, 255, 0.12) 1px, transparent 1px);
      background-size: 14px 14px;
      opacity: 0.7;
    }
    .detection-overlay {
      position: relative;
      z-index: 10;
      width: 70%;
      height: 65%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .bounding-box {
      width: 100%;
      height: 100%;
      border: 2px dashed #f59e0b;
      position: relative;
      background: rgba(245, 158, 11, 0.08);
      display: flex;
      align-items: flex-start;
      padding: 6px;
    }
    .bbox-label {
      background: #f59e0b;
      color: #000;
      font-size: 10px;
      font-weight: 800;
      padding: 3px 6px;
      border-radius: 2px;
      font-family: var(--font-mono);
    }
    .scanner-laser {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 2px;
      background: linear-gradient(90deg, transparent, #10b981, transparent);
      box-shadow: 0 0 10px #10b981;
      animation: scanLaser 3s ease-in-out infinite;
    }
    @keyframes scanLaser {
      0%, 100% { top: 5%; }
      50% { top: 92%; }
    }
    .mockup-footer {
      padding: 14px 18px;
      background: #101924;
      display: flex;
      justify-content: space-between;
      border-top: 1px solid #1e293b;
    }
    .telemetry-pill {
      display: flex;
      flex-direction: column;
    }
    .tel-label {
      font-size: 10px;
      color: #64748b;
      text-transform: uppercase;
      font-weight: 700;
    }
    .tel-val {
      font-size: 12px;
      font-weight: 700;
      color: #f1f5f9;
    }
    .tel-val.green {
      color: #34d399;
    }

    /* Section Base */
    .section-container {
      max-width: 1280px;
      margin: 0 auto;
      padding: 80px 24px;
    }
    .section-tag {
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 1px;
      color: var(--brand-600);
      text-transform: uppercase;
      display: block;
      margin-bottom: 8px;
    }
    .section-title {
      font-size: 34px;
      font-weight: 800;
      margin: 0 0 12px;
      letter-spacing: -0.5px;
    }
    .section-subtitle {
      font-size: 16px;
      color: var(--text-secondary);
      max-width: 600px;
      margin: 0 auto 50px;
      line-height: 1.6;
    }
    .text-center { text-align: center; }

    /* Features Grid */
    .features-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
      gap: 24px;
    }
    .feature-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-light);
      border-radius: var(--radius-lg);
      padding: 30px;
      transition: all 0.2s ease;
    }
    .feature-card:hover {
      border-color: #cbd5e1;
      box-shadow: var(--shadow-md);
      transform: translateY(-3px);
    }
    .feature-icon-box {
      width: 44px;
      height: 44px;
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      margin-bottom: 18px;
    }
    .feature-icon-box.brand { background: var(--brand-50); color: var(--brand-600); }
    .feature-icon-box.emerald { background: #d1fae5; color: #059669; }
    .feature-icon-box.blue { background: #e0f2fe; color: #0284c7; }
    .feature-icon-box.purple { background: #f3e8ff; color: #9333ea; }
    .feature-icon-box.amber { background: #fef3c7; color: #d97706; }
    .feature-icon-box.teal { background: #ccfbf1; color: #0d9488; }
    .feature-card h3 {
      font-size: 18px;
      font-weight: 700;
      margin: 0 0 10px;
    }
    .feature-card p {
      font-size: 14px;
      line-height: 1.55;
      color: var(--text-secondary);
      margin: 0;
    }

    /* How It Works Pipeline */
    .how-section {
      background: #f8fafc;
      border-top: 1px solid var(--border-light);
      border-bottom: 1px solid var(--border-light);
    }
    .pipeline-flow {
      display: flex;
      align-items: center;
      justify-content: space-between;
      overflow-x: auto;
      padding: 20px 0;
      gap: 12px;
    }
    .pipeline-step {
      background: white;
      border: 1px solid var(--border-light);
      border-radius: var(--radius-md);
      padding: 20px 16px;
      text-align: center;
      min-width: 140px;
      flex: 1;
      box-shadow: var(--shadow-xs);
    }
    .step-badge {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--brand-600);
      color: white;
      font-size: 13px;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 10px;
    }
    .pipeline-step h4 {
      font-size: 13.5px;
      font-weight: 700;
      margin: 0 0 6px;
    }
    .pipeline-step p {
      font-size: 11px;
      color: var(--text-muted);
      margin: 0;
      line-height: 1.4;
    }
    .pipeline-connector {
      font-size: 20px;
      color: var(--brand-500);
      font-weight: 800;
    }

    /* Defects Grid */
    .defects-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 18px;
    }
    .defect-pill-card {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 18px 20px;
      background: white;
      border: 1px solid var(--border-light);
      border-radius: var(--radius-md);
      transition: all 0.15s ease;
    }
    .defect-pill-card:hover {
      border-color: #cbd5e1;
      box-shadow: var(--shadow-sm);
    }
    .defect-icon {
      font-size: 26px;
    }
    .defect-pill-card strong {
      font-size: 15px;
      display: block;
      color: var(--text-main);
    }
    .defect-pill-card small {
      font-size: 12px;
      color: var(--text-secondary);
    }

    /* Technology Grid */
    .tech-section {
      background: #f8fafc;
      border-top: 1px solid var(--border-light);
    }
    .tech-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 20px;
    }
    .tech-item {
      background: white;
      border: 1px solid var(--border-light);
      border-radius: var(--radius-md);
      padding: 22px 18px;
      text-align: center;
    }
    .tech-badge {
      display: inline-block;
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: var(--brand-700);
      background: var(--brand-50);
      padding: 3px 8px;
      border-radius: 999px;
      margin-bottom: 10px;
    }
    .tech-item strong {
      display: block;
      font-size: 15px;
      color: var(--text-main);
      margin-bottom: 4px;
    }
    .tech-item small {
      font-size: 11px;
      color: var(--text-muted);
    }

    /* CTA Section */
    .cta-section {
      background: linear-gradient(135deg, #0c1c17 0%, #17382d 100%);
      color: white;
      padding: 80px 24px;
    }
    .cta-section h2 {
      font-size: 36px;
      font-weight: 800;
      margin: 0 0 14px;
      color: white;
    }
    .cta-section p {
      font-size: 17px;
      color: #94a3b8;
      max-width: 500px;
      margin: 0 auto;
    }

    /* Footer */
    .landing-footer {
      background: #091410;
      color: #94a3b8;
      padding: 32px 24px;
      border-top: 1px solid #142a23;
    }
    .footer-container {
      max-width: 1280px;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 20px;
    }
    .footer-left p {
      margin: 6px 0 0;
      font-size: 12px;
      color: #64748b;
    }
    .footer-right {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 4px;
      font-size: 12px;
    }
    .footer-right small {
      color: #64748b;
    }

    @media (max-width: 900px) {
      .hero-container {
        grid-template-columns: 1fr;
      }
      .pipeline-flow {
        flex-direction: column;
      }
      .pipeline-connector {
        transform: rotate(90deg);
        margin: 4px 0;
      }
      .nav-links {
        display: none;
      }
    }
  `]
})
export class HomeComponent {
  private router = inject(Router);
  private auth = inject(AuthService);

  goToLogin() {
    this.router.navigate(['/login']);
  }

  startInspection() {
    if (this.auth.isLoggedIn()) {
      this.router.navigate(['/live-inspection']);
    } else {
      this.router.navigate(['/login']);
    }
  }
}
