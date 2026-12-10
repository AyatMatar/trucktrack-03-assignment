using Microsoft.EntityFrameworkCore;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;

namespace TruckTrack.Infra.Repository;

public class ReportRepository(AppDbContext db) : IReportRepository
{
    public async Task<List<(int TripId, TripReportRowDto Row)>> GetTripReportRowsAsync(
        DateTime fromUtc, DateTime toUtcExclusive, CancellationToken cancellationToken)
    {
        var rows = await (
            from trip in db.Trips.AsNoTracking()
            join driverItem in db.Users.AsNoTracking() on trip.DriverId equals driverItem.Id into drivers
            from driver in drivers.DefaultIfEmpty()
            join truckItem in db.Trucks.AsNoTracking() on trip.TruckId equals truckItem.Id into trucks
            from truck in trucks.DefaultIfEmpty()
            where trip.PlannedStart >= fromUtc && trip.PlannedStart < toUtcExclusive
            orderby trip.PlannedStart, trip.Id
            select new
            {
                trip.Id,
                Row = new TripReportRowDto(
                    trip.Reference,
                    trip.CustomerName,
                    truck == null ? null : truck.PlateNumber,
                    driver == null ? null : driver.FullName,
                    trip.PlannedStart,
                    trip.ExpectedArrival,
                    trip.StartedAt,
                    trip.DeliveredAt,
                    0,
                    db.Alerts.Count(a => a.TripId == trip.Id),
                    trip.Status)
            }
        ).ToListAsync(cancellationToken);

        return rows.Select(r => (r.Id, r.Row)).ToList();
    }

    public async Task<List<LocationPing>> GetPingsByTripIdsAsync(
        List<int> tripIds, CancellationToken cancellationToken)
    {
        return await db.LocationPings
            .AsNoTracking()
            .Where(p => tripIds.Contains(p.TripId))
            .OrderBy(p => p.TripId)
            .ThenBy(p => p.RecordedAt)
            .ToListAsync(cancellationToken);
    }
}
