namespace TruckTrack.Core.DTOs;

public record DashboardResponseDto(
    int TrucksOnTheRoad,
    int TripsToday,
    double OnTimeRate,
    int OpenAlerts);



public record DriverDashboardResponseDto(
    int TripsThisMonth,
    int DeliveredThisMonth,
    double OnTimeRate,
    int OpenAlerts,
    int TotalAlerts);