import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';

export interface BoundingBox {
  class: string;
  confidence: number;
  bbox_norm: number[];  // [x1, y1, x2, y2] normalized 0-1
}

export interface InspectionItem {
  id?: number;
  inspection_id: string;
  inspection_code?: string;
  batch_id: string;
  batch_code?: string;
  fabric_type: string;
  fabric_color?: string;
  defect_type: string;
  defect?: string;
  confidence: number;
  quality_score: number;
  status: string;
  image_path?: string;
  image_url?: string;
  inference_mode?: string;
  bounding_boxes?: BoundingBox[];
  created_at?: string;
}

export interface InspectionResult {
  inspection_id: string;
  batch_id: string;
  fabric_type: string;
  fabric_color?: string;
  defect_type: string;
  confidence: number;
  quality_score: number;
  status: string;
  inference_mode?: string;
  detections?: BoundingBox[];
  processing_time_ms?: number;
  message: string;
  image_path?: string;
  image_url?: string;
  created_at?: string;
}

export interface DashboardStats {
  total_inspected: number;
  good_fabric: number;
  defective_fabric: number;
  quality_rate: number;
  pending_reviews?: number;
  active_batches?: number;
  defect_breakdown?: { stain: number; hole: number; tear: number; thread_defect: number };
  recent_inspections?: InspectionItem[];
}

export interface BatchStats {
  id: number;
  batch_id: string;
  batch_code?: string;
  fabric_type: string;
  inspected: number;
  good: number;
  defective: number;
  quality_rate: number;
  created_at?: string;
}

export interface HardwareStatus {
  camera: string;
  esp32: string;
  oled: string;
  buzzer?: string;
  ai_model: string;
  inference_mode?: string;
  backend: string;
  database: string;
  timestamp?: string;
}

export interface AnalyticsData {
  total_inspections: number;
  defective_inspections: number;
  defect_rate: number;
  avg_quality: number;
  defects: { name: string; count: number }[];
  fabrics: { fabric: string; total: number; defective: number }[];
  trends: { inspection_id: string; quality_score: number; confidence: number; date: string }[];
  defect_breakdown?: { stain: number; hole: number; tear: number; thread_defect: number };
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  public baseUrl = environment.apiBaseUrl;
  private api = `${environment.apiBaseUrl}/api`;

  getHealth(): Observable<{ status: string; service: string; inference_mode?: string }> {
    return this.http.get<any>(`${this.api}/health`);
  }

  getDashboard(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${this.api}/dashboard`);
  }

  getInspections(): Observable<InspectionItem[]> {
    return this.http.get<InspectionItem[]>(`${this.api}/inspections`);
  }

  getInspection(id: string): Observable<InspectionItem> {
    return this.http.get<InspectionItem>(`${this.api}/inspections/${id}`);
  }

  inspectImage(formData: FormData): Observable<InspectionResult> {
    return this.http.post<InspectionResult>(`${this.api}/inspect-image`, formData);
  }

  reviewInspection(id: string, payload: { action: string; status?: string; defect_type?: string; notes?: string }): Observable<any> {
    return this.http.post<any>(`${this.api}/inspections/${id}/review`, payload);
  }

  getBatches(): Observable<BatchStats[]> {
    return this.http.get<BatchStats[]>(`${this.api}/batches`);
  }

  getAnalytics(): Observable<AnalyticsData> {
    return this.http.get<AnalyticsData>(`${this.api}/analytics`);
  }

  getHardwareStatus(): Observable<HardwareStatus> {
    return this.http.get<HardwareStatus>(`${this.api}/hardware/status`);
  }

  getSystemInfo(): Observable<any> {
    return this.http.get<any>(`${this.api}/system/info`);
  }

  resolveImageUrl(pathOrUrl: string | undefined): string {
    if (!pathOrUrl) return 'assets/placeholder.png';
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) return pathOrUrl;
    const cleanPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
    return `${this.baseUrl}${cleanPath}`;
  }
}