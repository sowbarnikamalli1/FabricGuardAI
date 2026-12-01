import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from './auth.service';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="signup-page">
      <div class="signup-card-container">
        <!-- Brand Header -->
        <div class="signup-header">
          <div class="brand-icon-lg" (click)="onBrandClick()" title="FabricGuard AI Home">FG</div>
          <h2>FabricGuard AI</h2>
          <p class="subtitle">AI-Powered Fabric Quality Inspection & Monitoring</p>
        </div>

        <!-- Signup Card -->
        <div class="fg-card signup-card">
          <div class="signup-card-body">
            <h3>Create Inspector Account</h3>
            <p class="card-instruction">Register for quality control & AI inspection terminal access</p>

            <div *ngIf="errorMessage" class="auth-alert error">
              <span class="alert-icon">⚠</span>
              <span>{{ errorMessage }}</span>
            </div>

            <form (ngSubmit)="onSubmit()" #signupForm="ngForm" novalidate>
              <div class="form-group">
                <label class="form-label" for="fullName">Full Name <span class="req">*</span></label>
                <input 
                  type="text" 
                  id="fullName" 
                  name="fullName" 
                  class="form-control" 
                  [class.is-invalid]="submitted && !fullName.trim()"
                  placeholder="e.g. Alex Mercer"
                  [(ngModel)]="fullName" 
                  required 
                  autocomplete="name"
                />
                <div *ngIf="submitted && !fullName.trim()" class="field-error">
                  Full name is required.
                </div>
              </div>

              <div class="form-group">
                <label class="form-label" for="email">Work Email <span class="req">*</span></label>
                <input 
                  type="email" 
                  id="email" 
                  name="email" 
                  class="form-control" 
                  [class.is-invalid]="submitted && !isValidEmail(email)"
                  placeholder="inspector@textilemill.com"
                  [(ngModel)]="email" 
                  required 
                  autocomplete="email"
                />
                <div *ngIf="submitted && !isValidEmail(email)" class="field-error">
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
                  [class.is-invalid]="submitted && (!password || password.length < 6)"
                  placeholder="At least 6 characters"
                  [(ngModel)]="password" 
                  required 
                  autocomplete="new-password"
                />
                <div *ngIf="submitted && (!password || password.length < 6)" class="field-error">
                  Password must be at least 6 characters.
                </div>
              </div>

              <div class="form-group">
                <label class="form-label" for="confirmPassword">Confirm Password <span class="req">*</span></label>
                <input 
                  [type]="showPassword ? 'text' : 'password'" 
                  id="confirmPassword" 
                  name="confirmPassword" 
                  class="form-control" 
                  [class.is-invalid]="submitted && (confirmPassword !== password)"
                  placeholder="Re-type password"
                  [(ngModel)]="confirmPassword" 
                  required 
                  autocomplete="new-password"
                />
                <div *ngIf="submitted && (confirmPassword !== password)" class="field-error">
                  Passwords do not match.
                </div>
              </div>

              <button type="submit" class="btn btn-primary btn-block btn-lg" [disabled]="submitting">
                <span *ngIf="!submitting">Create Account &rarr;</span>
                <span *ngIf="submitting">Creating Account...</span>
              </button>
            </form>

            <div class="signup-footer-switch">
              <span>Already have an account?</span>
              <a routerLink="/login" class="login-link">Login</a>
            </div>
          </div>
        </div>

        <div class="signup-footer-meta">
          <span>FabricGuard AI Security Platform &bull; ISO 9001 Compliant</span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .signup-page {
      min-height: 100vh;
      background: linear-gradient(135deg, #0c1c17 0%, #142a23 50%, #0f172a 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 28px 16px;
    }
    .signup-card-container {
      width: 100%;
      max-width: 460px;
    }
    .signup-header {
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
    .signup-header h2 {
      color: #ffffff;
      font-size: 24px;
      font-weight: 800;
      margin: 0 0 6px;
      letter-spacing: -0.5px;
    }
    .signup-header .subtitle {
      color: #94a3b8;
      font-size: 13.5px;
      margin: 0;
    }
    .signup-card {
      background: #ffffff;
      border-radius: var(--radius-xl);
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.4);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .signup-card-body {
      padding: 32px 30px;
    }
    .signup-card-body h3 {
      font-size: 20px;
      font-weight: 700;
      margin: 0 0 6px;
      color: var(--text-main);
    }
    .card-instruction {
      font-size: 13px;
      color: var(--text-muted);
      margin: 0 0 22px;
    }
    .auth-alert {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      border-radius: var(--radius-md);
      font-size: 13px;
      margin-bottom: 20px;
    }
    .auth-alert.error {
      background: var(--status-defective-bg);
      border: 1px solid var(--status-defective-border);
      color: #b91c1c;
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
    .btn-block {
      width: 100%;
      margin-top: 10px;
    }
    .signup-footer-switch {
      text-align: center;
      margin-top: 22px;
      padding-top: 18px;
      border-top: 1px solid var(--border-light);
      font-size: 13.5px;
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
    }
    .login-link {
      color: var(--brand-600);
      font-weight: 700;
      text-decoration: none;
    }
    .login-link:hover {
      text-decoration: underline;
    }
    .signup-footer-meta {
      text-align: center;
      margin-top: 20px;
      font-size: 12px;
      color: #64748b;
    }
    @media (max-width: 480px) {
      .signup-card-body {
        padding: 24px 20px;
      }
    }
  `]
})
export class SignupComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  fullName = '';
  email = '';
  password = '';
  confirmPassword = '';
  showPassword = false;
  submitting = false;
  submitted = false;
  errorMessage = '';

  ngOnInit(): void {
    if (this.auth.isLoggedIn()) {
      this.router.navigate(['/dashboard']);
    }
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

  onSubmit(): void {
    this.submitted = true;
    this.errorMessage = '';

    const name = this.fullName.trim();
    const mail = this.email.trim();
    const pass = this.password;
    const confirm = this.confirmPassword;

    if (!name) {
      this.errorMessage = 'Please enter your full name.';
      return;
    }
    if (!this.isValidEmail(mail)) {
      this.errorMessage = 'Please enter a valid email address.';
      return;
    }
    if (!pass || pass.length < 6) {
      this.errorMessage = 'Password must be at least 6 characters.';
      return;
    }
    if (pass !== confirm) {
      this.errorMessage = 'Passwords do not match.';
      return;
    }

    this.submitting = true;
    this.auth.signup(name, mail, pass).subscribe({
      next: (res) => {
        this.submitting = false;
        // Redirect to /login with success parameter
        this.router.navigate(['/login'], {
          queryParams: { registered: 'true' }
        });
      },
      error: (err) => {
        this.submitting = false;
        this.errorMessage = err.message || 'Registration failed. Please try again.';
      }
    });
  }
}
