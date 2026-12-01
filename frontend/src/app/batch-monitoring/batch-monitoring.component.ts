import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { ApiService, BatchStats, InspectionItem } from '../api.service';

@Component({
  selector: 'app-batch-monitoring',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './batch-monitoring.component.html',
  styleUrls: ['./batch-monitoring.component.scss']
})
export class BatchMonitoringComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);

  loading = true;
  error = '';
  batches: BatchStats[] = [];
  selectedBatch: BatchStats | null = null;
  batchInspections: InspectionItem[] = [];
  loadingInspections = false;

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.error = '';
    this.api.getBatches().subscribe({
      next: (data) => {
        this.batches = data;
        this.loading = false;
        if (this.batches.length > 0 && !this.selectedBatch) {
          this.selectBatch(this.batches[0]);
        }
      },
      error: (err) => {
        this.error = err?.error?.detail || 'Failed to load batch records.';
        this.loading = false;
      }
    });
  }

  refresh() {
    this.load();
  }

  selectBatch(b: BatchStats) {
    this.selectedBatch = b;
    this.loadingInspections = true;
    this.api.getInspections().subscribe({
      next: (all) => {
        this.batchInspections = all.filter(
          i => i.batch_id === b.batch_id || i.batch_code === b.batch_id || i.batch_id === b.batch_code
        );
        this.loadingInspections = false;
      },
      error: () => {
        this.loadingInspections = false;
      }
    });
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

  viewInspection(id: string) {
    this.router.navigate(['/inspection-details', id]);
  }
}
