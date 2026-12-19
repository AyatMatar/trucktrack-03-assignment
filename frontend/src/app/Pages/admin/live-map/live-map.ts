import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  Component,
  Inject,
  OnDestroy,
  PLATFORM_ID,
} from '@angular/core';

@Component({
  selector: 'app-live-map',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './live-map.html',
  styleUrl: './live-map.css',
})
export class LiveMap implements AfterViewInit, OnDestroy {
  private map?: any;
  private isBrowser: boolean;

  // بيانات مبدئية للعرض والتصميم قبل ربطها بـ GET api/live-map و SignalR
  trucks = [
    { id: 'TRK-101', driver: 'أحمد العلي', status: 'In Transit', speed: 78, lat: 31.9539, lng: 35.9106 },
    { id: 'TRK-204', driver: 'محمد خالد', status: 'Alert', speed: 0, lat: 31.965, lng: 35.94 },
    { id: 'TRK-309', driver: 'رامي حسن', status: 'In Transit', speed: 62, lat: 31.92, lng: 35.89 },
  ];

  selectedTruck = this.trucks[0];

  constructor(@Inject(PLATFORM_ID) platformId: object) {
    this.isBrowser = isPlatformBrowser(platformId);
  }

  async ngAfterViewInit(): Promise<void> {
    if (!this.isBrowser) return;

    const L = await import('leaflet');

    this.map = L.map('admin-live-map', {
      center: [31.9539, 35.9106], // عمّان
      zoom: 12,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(this.map);

    this.trucks.forEach((t) => {
      const color = t.status === 'Alert' ? '#dc3545' : '#0d6efd';
      L.circleMarker([t.lat, t.lng], {
        radius: 9,
        color,
        fillColor: color,
        fillOpacity: 0.85,
      })
        .addTo(this.map)
        .bindPopup(`<b>${t.id}</b><br>${t.driver}<br>${t.status}`);
    });
  }

  focusTruck(truck: (typeof this.trucks)[number]): void {
    this.selectedTruck = truck;
    if (this.map) {
      this.map.flyTo([truck.lat, truck.lng], 14);
    }
  }

  ngOnDestroy(): void {
    if (this.map) {
      this.map.remove();
    }
  }
}