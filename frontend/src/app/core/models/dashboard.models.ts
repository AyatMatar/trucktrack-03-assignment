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

export interface DriverDashboard {
  tripsThisMonth: number;
  deliveredThisMonth: number;
  onTimeRate: number;
  openAlerts: number;
  totalAlerts: number;
}
