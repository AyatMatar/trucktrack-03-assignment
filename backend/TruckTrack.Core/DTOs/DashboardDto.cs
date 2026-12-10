namespace TruckTrack.Core.DTOs;

public record DashboardResponseDto(
    int TrucksOnTheRoad,
    int TripsToday,
    double OnTimeRate,
    int OpenAlerts);