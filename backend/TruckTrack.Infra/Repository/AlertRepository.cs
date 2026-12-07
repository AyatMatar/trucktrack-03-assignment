using Microsoft.EntityFrameworkCore;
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

}
