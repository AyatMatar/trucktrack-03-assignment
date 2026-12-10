using TruckTrack.Core.DTOs;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service;

public class DashboardService(IDashboardRepository dashboardRepository)
    : IDashboardService
{
    public async Task<DashboardResponseDto> GetKpisAsync()
    {
        var now = DateTime.UtcNow;
        var dayStart = now.Date;
        var dayEnd = dayStart.AddDays(1);
        var from = now.AddDays(-30);

        var trucksOnTheRoad =
            await dashboardRepository.CountTrucksOnTheRoadAsync();

        var tripsToday =
            await dashboardRepository.CountTripsTodayAsync(dayStart, dayEnd);

        var deliveredTrips =
            await dashboardRepository.CountDeliveredTripsAsync(from, now);

        var onTimeTrips =
            await dashboardRepository.CountOnTimeTripsAsync(from, now);

        double onTimeRate = deliveredTrips == 0
            ? 0
            : (double)onTimeTrips / deliveredTrips * 100;

        var openAlerts =
            await dashboardRepository.CountOpenAlertsAsync();

        return new DashboardResponseDto(
            trucksOnTheRoad,
            tripsToday,
            onTimeRate,
            openAlerts);
    }
}