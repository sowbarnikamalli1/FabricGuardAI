import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="login-page">
      <div class="login-card-container">
        <!-- Brand Header -->
        <div class="login-header">
          <div class="brand-icon-lg" (click)="onBrandClick()" title="FabricGuard AI Home">FG</div>
          <h2>FabricGuard AI</h2>
          <p class="brand-subtitle">AI-Powered Fabric Quality Inspection & Monitoring</p>
        </div>

        <!-- Login Card -->
        <div class="fg-card login-card">
          <div class="login-card-body">
            <h3>Operator Sign In</h3>
            <p class="subtitle">Access your inspection terminal and quality analytics</p>

            <!-- Success notification after registration -->
            <div *ngIf="successMessage" class="login-alert success">
              <span class="alert-icon">✓</span>
              <span>{{ successMessage }}</span>
            </div>

            <!-- Error message on login failure -->
            <div *ngIf="errorMessage" class="login-alert error">
              <span class="alert-icon">⚠</span>
              <span>{{ errorMessage }}</span>
            </div>

            <form (ngSubmit)="onSubmit()" #loginForm="ngForm" novalidate>
              <div class="form-group">
                <label class="form-label" for="email">Inspector Email <span class="req">*</span></label>
                <input 
                  type="email" 
                  id="email" 
                  name="email" 
                  class="form-control" 
                  [class.is-invalid]="submitted && !isValidEmail(email)"
                  placeholder="admin@fabricguard.ai"
                  [(ngModel)]="email" 
                  required 
                  autocomplete="username"
                />
                <div *ngIf="submitted && !email.trim()" class="field-error">
                  Email is required.
                </div>
                <div *ngIf="submitted && email.trim() && !isValidEmail(email)" class="field-error">
                  Please enter a valid email address.
                </div>
              </div>

              <div class="form-group">
                <div class="form-label-row">
                  <label class="form-label" for="password">Password <span class="req">*</span></label>
                  <button type="button" class="btn-text" (click)="toggleShowPassword()">
                    {{ showPassword ? 'Hide' : 'Show' }}
                  </button>
                </div>
                <input 
                  [type]="showPassword ? 'text' : 'password'" 
                  id="password" 
                  name="password" 
                  class="form-control" 
                  [class.is-invalid]="submitted && !password.trim()"
                  placeholder="••••••••"
                  [(ngModel)]="password" 
                  required 
                  autocomplete="current-password"
                />
                <div *ngIf="submitted && !password.trim()" class="field-error">
                  Password is required.
                </div>
              </div>

              <div class="form-row-utility">
                <label class="checkbox-label">
                  <input type="checkbox" [(ngModel)]="rememberMe" name="rememberMe" />
                  <span>Remember this terminal</span>
                </label>
                <button type="button" class="forgot-link" (click)="showForgotModal = true">
                  Forgot Password?
                </button>
              </div>

              <button type="submit" class="btn btn-primary btn-block btn-lg" [disabled]="submitting">
                <span *ngIf="!submitting">Sign In to Dashboard &rarr;</span>
                <span *ngIf="submitting">Authenticating...</span>
              </button>
            </form>

            <div class="signup-prompt">
              <span>Don't have an account?</span>
              <a routerLink="/signup" class="signup-link">Sign Up</a>
            </div>

            <!-- Demo credentials box -->
            <div class="demo-credentials-box">
              <div class="demo-header">
                <span class="demo-tag">DEMO CREDENTIALS</span>
                <button type="button" class="btn btn-sm btn-secondary" (click)="fillDemoCredentials()">
                  Autofill
                </button>
              </div>
              <div class="demo-info">
                <div><span>Email:</span> <code>admin&#64;fabricguard.ai</code></div>
                <div><span>Pass:</span> <code>admin123</code></div>
              </div>
            </div>
          </div>
        </div>

        <div class="login-footer-meta">
          <span>FabricGuard AI Security Platform &bull; ISO 9001 Compliant</span>
        </div>
      </div>

      <!-- Forgot Password Modal -->
      <div class="modal-backdrop" *ngIf="showForgotModal" (click)="showForgotModal = false">
        <div class="modal-box" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h4>Password Reset Information</h4>
            <button class="modal-close" (click)="showForgotModal = false">&times;</button>
          </div>
          <div class="modal-body">
            <p>For industrial security compliance, operator passwords cannot be reset automatically without administrator validation.</p>
            <div class="contact-box">
              <strong>FabricGuard AI Administrator Support</strong>
              <div>Email: <code>admin&#64;fabricguard.ai</code></div>
              <div>System Terminal: Sector 4 Quality Lab</div>
            </div>
            <p class="modal-note">Please contact your mill supervisor or QA administrator to request an immediate temporary credential reset.</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-primary" (click)="showForgotModal = false">Close</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      min-height: 100vh;
      background: linear-gradient(135deg, #0c1c17 0%, #142a23 50%, #0f172a 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 28px 16px;
      position: relative;
    }
    .login-card-container {
      width: 100%;
      max-width: 440px;
    }
    .login-header {
      text-align: center;
      margin-bottom: 24px;
    }
    .brand-icon-lg {
      width: 54px;
      height: 54px;
      border-radius: var(--radius-lg);
      background: linear-gradient(135deg, var(--brand-500), #047857);
      color: white;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 21px;
      box-shadow: 0 8px 24px rgba(16, 185, 129, 0.35);
      margin-bottom: 12px;
      cursor: pointer;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .brand-icon-lg:hover {
      transform: translateY(-2px);
      box-shadow: 0 12px 28px rgba(16, 185, 129, 0.45);
    }
    .login-header h2 {
      color: #ffffff;
      font-size: 24px;
      font-weight: 800;
      margin: 0 0 6px;
      letter-spacing: -0.5px;
    }
    .brand-subtitle {
      color: #94a3b8;
      font-size: 13.5px;
      margin: 0;
      line-height: 1.4;
    }
    .login-card {
      background: #ffffff;
      border-radius: var(--radius-xl);
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.4);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .login-card-body {
      padding: 32px 30px;
    }
    .login-card-body h3 {
      font-size: 20px;
      font-weight: 700;
      margin: 0 0 6px;
      color: var(--text-main);
    }
    .subtitle {
      font-size: 13px;
      color: var(--text-muted);
      margin: 0 0 22px;
    }
    .login-alert {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      border-radius: var(--radius-md);
      font-size: 13px;
      margin-bottom: 20px;
    }
    .login-alert.error {
      background: var(--status-defective-bg);
      border: 1px solid var(--status-defective-border);
      color: #b91c1c;
    }
    .login-alert.success {
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #065f46;
    }
    .form-label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 6px;
    }
    .form-label {
      font-size: 12.5px;
      font-weight: 600;
      color: var(--text-secondary);
      margin-bottom: 6px;
      display: block;
    }
    .req {
      color: #ef4444;
    }
    .field-error {
      color: #dc2626;
      font-size: 12px;
      margin-top: 5px;
      font-weight: 500;
    }
    .form-control.is-invalid {
      border-color: #ef4444 !important;
      background-color: #fffafa;
    }
    .btn-text {
      background: none;
      border: none;
      color: var(--brand-600);
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      padding: 0;
    }
    .form-row-utility {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
    }
    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12.5px;
      color: var(--text-secondary);
      cursor: pointer;
    }
    .forgot-link {
      background: none;
      border: none;
      color: var(--brand-600);
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      padding: 0;
    }
    .forgot-link:hover {
      text-decoration: underline;
    }
    .btn-block {
      width: 100%;
    }
    .signup-prompt {
      text-align: center;
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid var(--border-light);
      font-size: 13.5px;
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .signup-link {
      color: var(--brand-600);
      font-weight: 700;
      text-decoration: none;
    }
    .signup-link:hover {
      text-decoration: underline;
    }
    .demo-credentials-box {
      margin-top: 20px;
      padding: 12px 14px;
      background: #f8fafc;
      border: 1px dashed var(--border-light);
      border-radius: var(--radius-md);
    }
    .demo-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }
    .demo-tag {
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.5px;
      color: var(--brand-700);
    }
    .demo-info {
      font-size: 12px;
      color: var(--text-secondary);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .demo-info code {
      background: #e2e8f0;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: var(--font-mono);
      color: var(--text-main);
    }
    .login-footer-meta {
      text-align: center;
      margin-top: 20px;
      font-size: 12px;
      color: #64748b;
    }
    /* Modal styles */
    .modal-backdrop {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(15, 23, 42, 0.75);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 999;
      padding: 20px;
    }
    .modal-box {
      background: #ffffff;
      border-radius: var(--radius-lg);
      width: 100%;
      max-width: 440px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3);
      overflow: hidden;
    }
    .modal-header {
      padding: 18px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border-light);
    }
    .modal-header h4 {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: var(--text-main);
    }
    .modal-close {
      background: none;
      border: none;
      font-size: 22px;
      cursor: pointer;
      color: var(--text-muted);
      line-height: 1;
    }
    .modal-body {
      padding: 20px;
      font-size: 13.5px;
      color: var(--text-secondary);
      line-height: 1.5;
    }
    .contact-box {
      margin: 14px 0;
      padding: 12px;
      background: #f1f5f9;
      border-radius: var(--radius-sm);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .contact-box strong {
      color: var(--text-main);
    }
    .modal-note {
      font-size: 12.5px;
      color: var(--text-muted);
      margin: 0;
    }
    .modal-footer {
      padding: 14px 20px;
      display: flex;
      justify-content: flex-end;
      border-top: 1px solid var(--border-light);
      background: #f8fafc;
    }
    @media (max-width: 480px) {
      .login-card-body {
        padding: 24px 20px;
      }
    }
  `]
})
export class LoginComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  email = '';
  password = '';
  rememberMe = true;
  showPassword = false;
  submitting = false;
  submitted = false;
  errorMessage = '';
  successMessage = '';
  showForgotModal = false;

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
      return;
    }

    this.route.queryParams.subscribe((params) => {
      if (params['registered'] === 'true') {
        this.successMessage = 'Account created successfully. Please log in.';
      }
    });
  }

  onBrandClick(): void {
    if (this.auth.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    } else {
      this.router.navigate(['/login']);
    }
  }

  toggleShowPassword(): void {
    this.showPassword = !this.showPassword;
  }

  isValidEmail(emailStr: string): boolean {
    if (!emailStr) return false;
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(emailStr.trim());
  }

  fillDemoCredentials(): void {
    this.email = 'admin@fabricguard.ai';
    this.password = 'admin123';
    this.errorMessage = '';
    this.submitted = false;
  }

  onSubmit(): void {
    this.submitted = true;
    this.errorMessage = '';

    const mail = this.email.trim();
    const pass = this.password.trim();

    if (!mail) {
      this.errorMessage = 'Please enter your email.';
      return;
    }
    if (!this.isValidEmail(mail)) {
      this.errorMessage = 'Please enter a valid email address.';
      return;
    }
    if (!pass) {
      this.errorMessage = 'Please enter your password.';
      return;
    }

    this.submitting = true;
    this.auth.login(mail, pass, this.rememberMe).subscribe({
      next: (res) => {
        this.submitting = false;
        this.router.navigate(['/dashboard']);
      },
      error: (err) => {
        this.submitting = false;
        this.errorMessage = err.message || 'Invalid email or password.';
      }
    });
  }
}

