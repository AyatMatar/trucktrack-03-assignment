using Microsoft.EntityFrameworkCore;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;

namespace TruckTrack.Infra.Repository;

public class DashboardRepository(AppDbContext db) : IDashboardRepository
{
    public Task<int> CountTrucksOnTheRoadAsync()
    {
        return db.Trips
            .Where(t => t.Status == TripStatus.InTransit
                     && t.TruckId.HasValue)
            .Select(t => t.TruckId)
            .Distinct()
            .CountAsync();
    }

    public Task<int> CountTripsTodayAsync(DateTime dayStart, DateTime dayEnd)
    {
        return db.Trips.CountAsync(t =>
            t.PlannedStart >= dayStart &&
            t.PlannedStart < dayEnd);
    }

    public Task<int> CountDeliveredTripsAsync(DateTime from, DateTime to)
    {
        return db.Trips.CountAsync(t =>
            t.DeliveredAt.HasValue &&
            t.DeliveredAt >= from &&
            t.DeliveredAt <= to);
    }

    public Task<int> CountOnTimeTripsAsync(DateTime from, DateTime to)
    {
        return db.Trips.CountAsync(t =>
            t.DeliveredAt.HasValue &&
            t.DeliveredAt >= from &&
            t.DeliveredAt <= to &&
            t.DeliveredAt <= t.ExpectedArrival);
    }

    public Task<int> CountOpenAlertsAsync()
    {
        return db.Alerts.CountAsync(a =>
            a.Status == AlertStatus.Open);
    }

    public async Task<IReadOnlyList<DashboardChartPointDto>> GetCompletedTripsPerDayAsync(
        DateTime from,
        DateTime to)
    {
        var completedTrips = await db.Trips
            .Where(t => t.CompletedAt.HasValue &&
                        t.CompletedAt.Value >= from &&
                        t.CompletedAt.Value < to)
            .Select(t => t.CompletedAt!.Value.Date)
            .ToListAsync();

        return completedTrips
            .GroupBy(date => date)
            .Select(group => new DashboardChartPointDto(
                group.Key.ToString("yyyy-MM-dd"),
                group.Count()))
            .OrderBy(point => point.Label)
            .ToList();
    }

    public async Task<IReadOnlyList<DashboardChartPointDto>> GetAlertsByTypeAsync(
        DateTime from,
        DateTime to)
    {
        var alerts = await db.Alerts
            .Where(a => a.CreatedAt >= from && a.CreatedAt < to)
            .Select(a => a.Type)
            .ToListAsync();

        return alerts
            .GroupBy(type => type)
            .Select(group => new DashboardChartPointDto(
                group.Key.ToString(),
                group.Count()))
            .OrderBy(point => point.Label)
            .ToList();
    }

    public Task<int> CountDriverTripsAsync(int driverId, DateTime fromDate, DateTime toDate)
    {
        return db.Trips.CountAsync(t =>
            t.DriverId == driverId &&
                    t.Status != TripStatus.Cancelled &&

            t.PlannedStart >= fromDate &&
            t.PlannedStart < toDate);
    }

    public Task<int> CountDriverDeliveredAsync(int driverId, DateTime fromDate, DateTime toDate)
    {
        return db.Trips.CountAsync(t =>
            t.DriverId == driverId &&
            t.DeliveredAt.HasValue &&
            t.DeliveredAt >= fromDate &&
            t.DeliveredAt < toDate);
    }

    public Task<int> CountDriverOnTimeAsync(int driverId, DateTime fromDate, DateTime toDate)
    {
        return db.Trips.CountAsync(t =>
            t.DriverId == driverId &&
            t.DeliveredAt.HasValue &&
            t.DeliveredAt >= fromDate &&
            t.DeliveredAt < toDate &&
            t.DeliveredAt <= t.ExpectedArrival);
    }

    public Task<int> CountDriverAlertsAsync(int driverId, DateTime fromDate, DateTime toDate, bool openOnly)
    {
        return (from a in db.Alerts
                join t in db.Trips on a.TripId equals t.Id
                where t.DriverId == driverId
                      && a.CreatedAt >= fromDate
                      && a.CreatedAt < toDate
                      && (!openOnly || a.Status == AlertStatus.Open)
                select a.Id).CountAsync();
    }
}