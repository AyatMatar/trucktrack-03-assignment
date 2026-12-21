export interface ChartPoint {
  label: string;
  value: number;
}

export interface DashboardKpis {
  trucksOnTheRoad: number;
  tripsToday: number;
  onTimeRate: number;
  openAlerts: number;
  tripsCompletedPerDay: ChartPoint[];
  alertsByType: ChartPoint[];
}
