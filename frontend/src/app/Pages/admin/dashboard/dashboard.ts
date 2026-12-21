import { Component } from '@angular/core';
import { KpiCards } from './kpi-cards/kpi-cards';
import { DashboardCharts } from './dashboard-charts/dashboard-charts';

@Component({
  imports: [KpiCards, DashboardCharts],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {}
