using Microsoft.EntityFrameworkCore;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;

namespace TruckTrack.Infra.Repository;

public class AlertRepository(AppDbContext db) : IAlertRepository
{
    public async Task<bool> HasRecentOpenAlertAsync(int tripId, AlertType type, DateTime since)
    {
        return await db.Alerts.AnyAsync(a =>
            a.TripId == tripId &&
            a.Type == type &&
            a.Status == AlertStatus.Open &&
            a.CreatedAt >= since);
    }

    public async Task AddRangeAsync(List<Alert> alerts)
    {
        await db.Alerts.AddRangeAsync(alerts);
        await db.SaveChangesAsync();
    }

    public async Task<Alert?> GetByIdAsync(int id)
    {
        return await db.Alerts.FirstOrDefaultAsync(a => a.Id == id);
    }

    public async Task SaveChangesAsync()
    {
        await db.SaveChangesAsync();
    }
    public async Task<PageResult<AlertResponseDto>> GetPagedAsync(
    int page, int pageSize, AlertStatus? status, AlertType? type, int? tripId,
    CancellationToken cancellationToken)
    {
        var query = db.Alerts.AsNoTracking().AsQueryable();

        if (status.HasValue) query = query.Where(a => a.Status == status.Value);
        if (type.HasValue) query = query.Where(a => a.Type == type.Value);
        if (tripId.HasValue) query = query.Where(a => a.TripId == tripId.Value);

        var count = await query.CountAsync(cancellationToken);

        var items = await (
       from a in query
       join t in db.Trips.AsNoTracking() on a.TripId equals t.Id
       join tr in db.Trucks.AsNoTracking() on t.TruckId equals tr.Id into trucks
       from truck in trucks.DefaultIfEmpty()
       join u in db.Users.AsNoTracking() on a.HandledById equals u.Id into handlers
       from handler in handlers.DefaultIfEmpty()
       orderby a.CreatedAt descending, a.Id descending
       select new AlertResponseDto(
           a.Id, a.TripId, t.Reference,
           truck == null ? null : truck.PlateNumber,
           a.Type, a.Message, a.Latitude, a.Longitude, a.Status, a.CreatedAt,
           handler == null ? null : handler.FullName,
           a.ResolutionNote))
       .Skip((page - 1) * pageSize)
       .Take(pageSize)
       .ToListAsync(cancellationToken);

        return new PageResult<AlertResponseDto>(items, page, pageSize, count);
    }

    public async Task<List<LiveAlertDto>> GetOpenAsync(CancellationToken cancellationToken)
    {
        return await (
            from a in db.Alerts.AsNoTracking()
            where a.Status == AlertStatus.Open
            join t in db.Trips.AsNoTracking() on a.TripId equals t.Id
            join tr in db.Trucks.AsNoTracking() on t.TruckId equals tr.Id into trucks
            from truck in trucks.DefaultIfEmpty()
            orderby a.CreatedAt descending, a.Id descending
            select new LiveAlertDto(
                a.Id, a.TripId, t.TruckId ?? 0,
                truck == null ? string.Empty : truck.PlateNumber,
                a.Type, a.Message, a.Latitude, a.Longitude, a.Status, a.CreatedAt))
            .ToListAsync(cancellationToken);
    }

}
