using Microsoft.EntityFrameworkCore;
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
}