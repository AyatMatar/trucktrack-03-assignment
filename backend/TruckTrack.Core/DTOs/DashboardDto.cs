namespace TruckTrack.Core.DTOs;

public record DashboardResponseDto(
    int TrucksOnTheRoad,
    int TripsToday,
    double OnTimeRate,
    int OpenAlerts,
    IReadOnlyList<DashboardChartPointDto> TripsCompletedPerDay,
    IReadOnlyList<DashboardChartPointDto> AlertsByType);

public record DashboardChartPointDto(
    string Label,
    int Value);

public record DriverDashboardResponseDto(
    int TripsThisMonth,
    int DeliveredThisMonth,
    double OnTimeRate,
    int OpenAlerts,
    int TotalAlerts);
