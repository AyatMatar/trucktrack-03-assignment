using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Repository;

public interface IDashboardRepository
{
    Task<int> CountTrucksOnTheRoadAsync();
    Task<int> CountTripsTodayAsync(DateTime dayStart, DateTime dayEnd);
    Task<int> CountDeliveredTripsAsync(DateTime from, DateTime to);
    Task<int> CountOnTimeTripsAsync(DateTime from, DateTime to);
    Task<int> CountOpenAlertsAsync();
    Task<IReadOnlyList<DashboardChartPointDto>> GetCompletedTripsPerDayAsync(
        DateTime from,
        DateTime to);
    Task<IReadOnlyList<DashboardChartPointDto>> GetAlertsByTypeAsync(
        DateTime from,
        DateTime to);
    Task<int> CountDriverTripsAsync(int driverId, DateTime fromDate, DateTime toDate);
    Task<int> CountDriverDeliveredAsync(int driverId, DateTime fromDate, DateTime toDate);
    Task<int> CountDriverOnTimeAsync(int driverId, DateTime fromDate, DateTime toDate);
    Task<int> CountDriverAlertsAsync(int driverId, DateTime fromDate, DateTime toDate, bool openOnly);
}