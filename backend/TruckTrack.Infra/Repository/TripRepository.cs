using Microsoft.EntityFrameworkCore;
using Npgsql;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;
using TruckTrack.Core.Enums;

namespace TruckTrack.Infra.Repository;

public class TripRepository(AppDbContext db) : ITripRepository
{
    public async Task<bool> ReferenceExistsAsync(string reference)
    {
        return await db.Trips.AnyAsync(t => t.Reference == reference);
    }

    public async Task CreateWithStopsAsync(Trip trip, List<TripStop> stops)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();

        try
        {
            await db.Trips.AddAsync(trip);
            await db.SaveChangesAsync();

            foreach (var stop in stops)
                stop.TripId = trip.Id;

            await db.TripStops.AddRangeAsync(stops);
            await db.SaveChangesAsync();

            await transaction.CommitAsync();
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            await transaction.RollbackAsync();
            throw new ConflictException($"A trip with reference '{trip.Reference}' already exists.");
        }
    }

    public async Task<Trip?> GetByIdAsync(int id)
    {
        return await db.Trips.AsNoTracking().FirstOrDefaultAsync(t => t.Id == id);
    }

    public async Task<List<(TripStop Stop, Zone Zone)>> GetStopsWithZonesAsync(int tripId)
    {
        var rows = await (
            from stop in db.TripStops.AsNoTracking()
            join zone in db.Zones.AsNoTracking() on stop.ZoneId equals zone.Id
            where stop.TripId == tripId
            orderby stop.Sequence
            select new { stop, zone }
        ).ToListAsync();

        return rows.Select(r => (r.stop, r.zone)).ToList();
    }

    public async Task<Trip?> GetByIdForUpdateAsync(int id)
    {
        return await db.Trips.FirstOrDefaultAsync(t => t.Id == id);
    }

    public async Task SaveDispatchAsync(Notification notification)
    {
        await db.Notifications.AddAsync(notification);
        await db.SaveChangesAsync();
    }
    public async Task<bool> TruckHasActiveTripAsync(int truckId)
    {
        return await db.Trips.AnyAsync(t => t.TruckId == truckId
            && (t.Status == TripStatus.Dispatched || t.Status == TripStatus.InTransit));
    }
    public async Task<bool> DriverHasActiveTripAsync(int driverId)
    {
        return await db.Trips.AnyAsync(t => t.DriverId == driverId
            && (t.Status == TripStatus.Dispatched || t.Status == TripStatus.InTransit));
    }



    public async Task UpdateTripAsync(Trip trip)
    {
        db.Trips.Update(trip);
        await db.SaveChangesAsync();
    }



    public async Task<List<Alert>> GetAlertsByTripIdAsync(int Id)
    {
        return await db.Alerts
            .AsNoTracking()
            .Where(a => a.TripId == Id)
            .OrderByDescending(a => a.CreatedAt)
            .ToListAsync();
    }

    public async Task<List<LocationPing>> GetLocationPingsByTripIdAsync(int Id)
    {
        return await db.LocationPings
            .AsNoTracking()
            .Where(p => p.TripId == Id)
            .OrderBy(p => p.RecordedAt)
            .ToListAsync();
    }



}
