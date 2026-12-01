import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, InspectionItem } from '../api.service';

@Component({
  selector: 'app-inspection-results',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './inspection-results.component.html',
  styleUrls: ['./inspection-results.component.scss']
})
export class InspectionResultsComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);

  loading = true;
  error = '';
  allInspections: InspectionItem[] = [];
  filteredInspections: InspectionItem[] = [];

  // Filter and Search states
  searchTerm = '';
  statusFilter = 'ALL';
  fabricFilter = 'ALL';
  sortBy = 'NEWEST';

  fabricTypes: string[] = ['Cotton', 'Polyester', 'Silk', 'Wool', 'Linen', 'Rayon', 'Denim'];

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading = true;
    this.error = '';
    this.api.getInspections().subscribe({
      next: (data) => {
        this.allInspections = data;
        this.applyFilters();
        this.loading = false;
      },
      error: (err) => {
        this.error = err?.error?.detail || 'Failed to load inspection records from database.';
        this.loading = false;
      }
    });
  }

  refresh() {
    this.load();
  }

  applyFilters() {
    let list = [...this.allInspections];

    // Text search
    if (this.searchTerm.trim()) {
      const term = this.searchTerm.trim().toLowerCase();
      list = list.filter(i => 
        (i.inspection_id && i.inspection_id.toLowerCase().includes(term)) ||
        (i.batch_id && i.batch_id.toLowerCase().includes(term)) ||
        (i.defect_type && i.defect_type.toLowerCase().includes(term))
      );
    }

    // Status filter
    if (this.statusFilter !== 'ALL') {
      list = list.filter(i => (i.status || '').toUpperCase() === this.statusFilter);
    }

    // Fabric filter
    if (this.fabricFilter !== 'ALL') {
      list = list.filter(i => (i.fabric_type || '').toLowerCase() === this.fabricFilter.toLowerCase());
    }

    // Sorting
    if (this.sortBy === 'NEWEST') {
      list.sort((a, b) => new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime());
    } else if (this.sortBy === 'OLDEST') {
      list.sort((a, b) => new Date(a.created_at || '').getTime() - new Date(b.created_at || '').getTime());
    } else if (this.sortBy === 'QUALITY_HIGH') {
      list.sort((a, b) => (b.quality_score || 0) - (a.quality_score || 0));
    } else if (this.sortBy === 'QUALITY_LOW') {
      list.sort((a, b) => (a.quality_score || 0) - (b.quality_score || 0));
    }

    this.filteredInspections = list;
  }

  onFilterChange() {
    this.applyFilters();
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

  viewDetails(id: string) {
    this.router.navigate(['/inspection-details', id]);
  }

  goToReview(id: string) {
    this.router.navigate(['/review-center']);
  }
}
