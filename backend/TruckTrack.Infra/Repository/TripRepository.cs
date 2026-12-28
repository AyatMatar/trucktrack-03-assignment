using Microsoft.EntityFrameworkCore;
using Npgsql;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;
using TruckTrack.Core.Enums;
using TruckTrack.Core.DTOs;

namespace TruckTrack.Infra.Repository;

public class TripRepository(AppDbContext db) : ITripRepository
{
    public async Task<PageResult<TripListResponseDto>> GetAllAsync(
        int page, int pageSize, string? searchTerm, TripStatus? status,
        int? customerId, int? driverId, int? truckId, DateOnly? fromDate,
        DateOnly? toDate, string? sortBy, bool sortDescending, CancellationToken cancellationToken)
    {
        var query =
            from trip in db.Trips.AsNoTracking()
            join customer in db.Customers.AsNoTracking() on trip.CustomerId equals customer.Id
            join driverItem in db.Users.AsNoTracking() on trip.DriverId equals driverItem.Id into drivers
            from driver in drivers.DefaultIfEmpty()
            join truckItem in db.Trucks.AsNoTracking() on trip.TruckId equals truckItem.Id into trucks
            from truck in trucks.DefaultIfEmpty()
            select new { Trip = trip, Customer = customer, Driver = driver, Truck = truck };

        if (!string.IsNullOrWhiteSpace(searchTerm))
        {
            searchTerm = searchTerm.Trim().ToLower();
            query = query.Where(t =>
                t.Trip.Reference.ToLower().Contains(searchTerm) ||
                t.Trip.CustomerName.ToLower().Contains(searchTerm) ||
                t.Customer.Name.ToLower().Contains(searchTerm));
        }

        if (status.HasValue)
            query = query.Where(t => t.Trip.Status == status.Value);

        if (customerId.HasValue)
            query = query.Where(t => t.Trip.CustomerId == customerId.Value);

        if (driverId.HasValue)
            query = query.Where(t => t.Trip.DriverId == driverId.Value);

        if (truckId.HasValue)
            query = query.Where(t => t.Trip.TruckId == truckId.Value);

        if (fromDate.HasValue)
        {
            var fromDateUtc = DateTime.SpecifyKind(
                fromDate.Value.ToDateTime(TimeOnly.MinValue),
                DateTimeKind.Utc);
            query = query.Where(t => t.Trip.PlannedStart >= fromDateUtc);
        }

        if (toDate.HasValue)
        {
            if (toDate.Value == DateOnly.MaxValue)
            {
                var toDateUtc = DateTime.SpecifyKind(
                    toDate.Value.ToDateTime(TimeOnly.MaxValue),
                    DateTimeKind.Utc);
                query = query.Where(t => t.Trip.PlannedStart <= toDateUtc);
            }
            else
            {
                var toDateExclusive = DateTime.SpecifyKind(
                    toDate.Value.AddDays(1).ToDateTime(TimeOnly.MinValue),
                    DateTimeKind.Utc);
                query = query.Where(t => t.Trip.PlannedStart < toDateExclusive);
            }
        }

        var count = await query.CountAsync(cancellationToken);
        var sort = sortBy?.Trim().ToLowerInvariant();
        var orderedQuery = sort switch
        {
            "reference" => sortDescending ? query.OrderByDescending(t => t.Trip.Reference) : query.OrderBy(t => t.Trip.Reference),
            "customer" or "customername" => sortDescending ? query.OrderByDescending(t => t.Trip.CustomerName) : query.OrderBy(t => t.Trip.CustomerName),
            "driver" or "drivername" => sortDescending ? query.OrderByDescending(t => t.Driver == null ? string.Empty : t.Driver.FullName) : query.OrderBy(t => t.Driver == null ? string.Empty : t.Driver.FullName),
            "truck" or "truckplatenumber" => sortDescending ? query.OrderByDescending(t => t.Truck == null ? string.Empty : t.Truck.PlateNumber) : query.OrderBy(t => t.Truck == null ? string.Empty : t.Truck.PlateNumber),
            "plannedstart" => sortDescending ? query.OrderByDescending(t => t.Trip.PlannedStart) : query.OrderBy(t => t.Trip.PlannedStart),
            "expectedarrival" => sortDescending ? query.OrderByDescending(t => t.Trip.ExpectedArrival) : query.OrderBy(t => t.Trip.ExpectedArrival),
            "status" => sortDescending ? query.OrderByDescending(t => t.Trip.Status) : query.OrderBy(t => t.Trip.Status),
            _ => sortDescending ? query.OrderByDescending(t => t.Trip.Id) : query.OrderBy(t => t.Trip.Id)
        };

        var items = await orderedQuery
            .ThenBy(t => t.Trip.Id)
            .Skip((int)Math.Min((long)(page - 1) * pageSize, int.MaxValue))
            .Take(pageSize)
            .Select(t => new TripListResponseDto(
                t.Trip.Id,
                t.Trip.Reference,
                t.Trip.CustomerId,
                t.Trip.CustomerName,
                t.Trip.DriverId,
                t.Driver == null ? null : t.Driver.FullName,
                t.Trip.TruckId,
                t.Truck == null ? null : t.Truck.PlateNumber,
                t.Trip.PlannedStart,
                t.Trip.ExpectedArrival,
                t.Trip.Status))
            .ToListAsync(cancellationToken);

        return new PageResult<TripListResponseDto>(items, page, pageSize, count);
    }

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

    public async Task UpdateWithStopsAsync(Trip trip, List<TripStop> stops, Notification? notification)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();

        try
        {
            await db.TripStops.Where(s => s.TripId == trip.Id).ExecuteDeleteAsync();

            foreach (var stop in stops)
                stop.TripId = trip.Id;

            await db.TripStops.AddRangeAsync(stops);

            if (notification is not null)
                await db.Notifications.AddAsync(notification);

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



    public async Task SaveAssignAsync(Trip trip, IReadOnlyList<Notification> notifications)
    {
        db.Trips.Update(trip);

        if (notifications.Count > 0)
            await db.Notifications.AddRangeAsync(notifications);

        // one save: the trip and its notifications are stored together or not at all
        await db.SaveChangesAsync();
    }

    public async Task<bool> TryStartTripAsync(int tripId, int driverId, int truckId, DateTime startedAt)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();

        var updated = await db.Trips
            .Where(t => t.Id == tripId && t.DriverId == driverId && t.Status == TripStatus.Dispatched)
            .ExecuteUpdateAsync(s => s
                .SetProperty(t => t.Status, TripStatus.InTransit)
                .SetProperty(t => t.StartedAt, startedAt));

        if (updated == 0)
            return false;

        await db.Trucks
            .Where(t => t.Id == truckId)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.Status, TruckStatus.OnTrip));

        await transaction.CommitAsync();
        return true;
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

    public async Task<LocationPing> AddLocationPingAsync(
        LocationPing ping, CancellationToken cancellationToken)
    {
        await db.LocationPings.AddAsync(ping, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return ping;
    }

    public async Task MarkStopsArrivedAsync(
        int tripId, IReadOnlyCollection<int> zoneIds, DateTime arrivedAt, CancellationToken cancellationToken)
    {
        if (zoneIds.Count == 0)
            return;

        await db.TripStops
            .Where(s => s.TripId == tripId && zoneIds.Contains(s.ZoneId) && s.ArrivedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(stop => stop.ArrivedAt, arrivedAt), cancellationToken);
    }

    public async Task<TripStop?> GetStopAsync(int tripId, int zoneId)
    {
        return await db.TripStops
            .FirstOrDefaultAsync(s => s.TripId == tripId && s.ZoneId == zoneId);
    }
    public async Task SaveProofOfDeliveryAsync(TripStop stop, Trip? tripToUpdate)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();

        db.TripStops.Update(stop);

        if (tripToUpdate is not null)
        {
            db.Trips.Update(tripToUpdate);
        }

        await db.SaveChangesAsync();
        await transaction.CommitAsync();
    }
    public async Task SaveCloseAsync()
    {
        await db.SaveChangesAsync();
    }
    public async Task SaveCancelAsync(Notification? notification)
    {
        if (notification is not null)
            await db.Notifications.AddAsync(notification);

        await db.SaveChangesAsync();
    }

    public async Task<Trip?> GetByTrackingTokenAsync(string trackingToken)
    {
        return await db.Trips.AsNoTracking().FirstOrDefaultAsync(t => t.TrackingToken == trackingToken);
    }

    public async Task<LocationPing?> GetLastPingAsync(int tripId)
    {
        return await db.LocationPings.AsNoTracking().Where(p => p.TripId == tripId).OrderByDescending(p => p.RecordedAt).FirstOrDefaultAsync();
    }
    public async Task<IReadOnlyList<LiveMapTruckDto>> GetInTransitLiveMapAsync(CancellationToken cancellationToken)
    {
        var query =
            from trip in db.Trips.AsNoTracking()
            where trip.Status == TripStatus.InTransit
            join driverItem in db.Users.AsNoTracking() on trip.DriverId equals driverItem.Id into drivers
            from driver in drivers.DefaultIfEmpty()
            join truckItem in db.Trucks.AsNoTracking() on trip.TruckId equals truckItem.Id into trucks
            from truck in trucks.DefaultIfEmpty()
            let lastPing = db.LocationPings
                .AsNoTracking()
                .Where(p => p.TripId == trip.Id)
                .OrderByDescending(p => p.RecordedAt)
                .FirstOrDefault()
            select new LiveMapTruckDto(
                trip.Id,
                trip.Reference,
                trip.TruckId,
                truck == null ? null : truck.PlateNumber,
                trip.DriverId,
                driver == null ? null : driver.FullName,
                lastPing == null ? null : lastPing.Latitude,
                lastPing == null ? null : lastPing.Longitude,
                lastPing == null ? null : lastPing.SpeedKmh,
                lastPing == null ? null : lastPing.RecordedAt);

        return await query.ToListAsync(cancellationToken);
    }
}
