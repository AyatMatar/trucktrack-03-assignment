using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;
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
        var tripsCompletedFrom = dayStart.AddDays(-13);
        var alertsFrom = dayStart.AddDays(-29);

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

        var completedTrips =
            await dashboardRepository.GetCompletedTripsPerDayAsync(
                tripsCompletedFrom,
                dayEnd);

        var alertsByType =
            await dashboardRepository.GetAlertsByTypeAsync(
                alertsFrom,
                dayEnd);

        var completedTripsByDate = completedTrips.ToDictionary(
            point => point.Label,
            point => point.Value);

        var completedTripsPerDay = Enumerable.Range(0, 14)
            .Select(offset =>
            {
                var date = tripsCompletedFrom.AddDays(offset);
                var label = date.ToString("yyyy-MM-dd");

                return new DashboardChartPointDto(
                    label,
                    completedTripsByDate.GetValueOrDefault(label));
            })
            .ToList();

        var alertsByTypeDictionary = alertsByType.ToDictionary(
            point => point.Label,
            point => point.Value);

        var alertsByTypeWithZeroValues = Enum.GetValues<AlertType>()
            .Select(type =>
            {
                var label = type.ToString();

                return new DashboardChartPointDto(
                    label,
                    alertsByTypeDictionary.GetValueOrDefault(label));
            })
            .ToList();

        return new DashboardResponseDto(
            trucksOnTheRoad,
            tripsToday,
            onTimeRate,
            openAlerts,
            completedTripsPerDay,
            alertsByTypeWithZeroValues);
    }
}