import { Component, input } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { DashboardKpis } from '../../../../core/models/dashboard.models';

// the four headline numbers at the top of the dashboard
@Component({
  imports: [DecimalPipe],
  selector: 'app-kpi-cards',
  styleUrl: './kpi-cards.css',
  templateUrl: './kpi-cards.html',
})
export class KpiCards {
  readonly kpis = input.required<DashboardKpis>();
}
