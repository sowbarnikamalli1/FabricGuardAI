import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService, InspectionResult } from '../api.service';

@Component({
  selector: 'app-live-inspection',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './live-inspection.component.html',
  styleUrls: ['./live-inspection.component.scss']
})
export class LiveInspectionComponent {
  private api = inject(ApiService);
  private router = inject(Router);

  batchId: string = 'BATCH-001';
  fabricType: string = 'Cotton';
  fabricColor: string = 'White';

  fabricTypes = ['Cotton', 'Polyester', 'Silk', 'Wool', 'Linen', 'Rayon', 'Denim'];
  fabricColors = ['White', 'Black', 'Red', 'Blue', 'Green', 'Yellow', 'Grey', 'Brown', 'Other'];

  selectedFile: File | null = null;
  previewUrl: string | null = null;
  isDragOver = false;

  loading = false;
  uploading = false;
  processing = false;
  errorMsg: string = '';
  result: InspectionResult | null = null;

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length) {
      this.handleFile(input.files[0]);
    }
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver = false;
    if (event.dataTransfer && event.dataTransfer.files.length > 0) {
      this.handleFile(event.dataTransfer.files[0]);
    }
  }

  handleFile(file: File) {
    const allowed = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!allowed.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png)$/i)) {
      this.errorMsg = 'Invalid file type. Please upload a JPG or PNG image.';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.errorMsg = 'File is too large. Maximum size is 10 MB.';
      return;
    }

    this.selectedFile = file;
    this.errorMsg = '';
    const reader = new FileReader();
    reader.onload = (e) => {
      this.previewUrl = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }

  removeFile() {
    this.selectedFile = null;
    this.previewUrl = null;
  }

  submit() {
    if (!this.batchId || !this.fabricType) {
      this.errorMsg = 'Batch ID and Fabric Type are required.';
      return;
    }
    if (!this.selectedFile) {
      this.errorMsg = 'Please select or drop a fabric image to inspect.';
      return;
    }

    const formData = new FormData();
    formData.append('file', this.selectedFile, this.selectedFile.name);
    formData.append('batch_id', this.batchId.trim());
    formData.append('fabric_type', this.fabricType);
    if (this.fabricColor) {
      formData.append('fabric_color', this.fabricColor);
    }

    this.loading = true;
    this.uploading = true;
    this.processing = false;
    this.errorMsg = '';
    this.result = null;

    // Simulate progress transition for realistic UX
    setTimeout(() => {
      if (this.loading) {
        this.uploading = false;
        this.processing = true;
      }
    }, 400);

    this.api.inspectImage(formData).subscribe({
      next: (res) => {
        this.result = res;
        this.loading = false;
        this.uploading = false;
        this.processing = false;
      },
      error: (err) => {
        this.errorMsg = err?.error?.detail || err?.message || 'Inspection failed. Please check backend connection.';
        this.loading = false;
        this.uploading = false;
        this.processing = false;
      }
    });
  }

  resetForm() {
    this.result = null;
    this.batchId = 'BATCH-001';
    this.fabricType = 'Cotton';
    this.fabricColor = 'White';
    this.selectedFile = null;
    this.previewUrl = null;
    this.errorMsg = '';
    this.loading = false;
  }

  inspectAnother() {
    this.result = null;
    this.selectedFile = null;
    this.previewUrl = null;
    this.errorMsg = '';
  }

  getImageUrl(result: InspectionResult): string {
    return this.api.resolveImageUrl(result.image_url || result.image_path);
  }

  getQualityRating(score: number): { text: string; class: string } {
    if (score >= 90) return { text: 'Excellent Quality', class: 'rating-excellent' };
    if (score >= 75) return { text: 'Standard Quality', class: 'rating-standard' };
    if (score >= 60) return { text: 'Minor Flaws / Degradation', class: 'rating-warning' };
    return { text: 'Severe Defect Detected', class: 'rating-defective' };
  }

  getStatusBadgeClass(status: string): string {
    const s = (status || '').toUpperCase();
    if (s === 'GOOD' || s === 'APPROVED') return 'badge-good';
    if (s === 'DEFECTIVE' || s === 'REJECTED') return 'badge-defective';
    if (s === 'NEEDS REVIEW' || s === 'WARNING') return 'badge-warning';
    return 'badge-neutral';
  }

  goToDetails() {
    if (this.result) {
      this.router.navigate(['/inspection-details', this.result.inspection_id]);
    }
  }

  goToReview() {
    this.router.navigate(['/review-center']);
  }
}
