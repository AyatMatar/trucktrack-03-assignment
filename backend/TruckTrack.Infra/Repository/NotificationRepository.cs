using Microsoft.EntityFrameworkCore;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;

namespace TruckTrack.Infra.Repository;

public class NotificationRepository(AppDbContext db) : INotificationRepository
{
    public async Task<List<Notification>> GetForUserAsync(int userId, bool unreadOnly, int take)
    {
        var query = db.Notifications.AsNoTracking().Where(n => n.UserId == userId);

        if (unreadOnly)
            query = query.Where(n => !n.IsRead);

        return await query
            .OrderByDescending(n => n.CreatedAt)// newest first
            .ThenByDescending(n => n.Id)
            .Take(take) // limiting number of notification the user gets.
            .ToListAsync();
    }

    public async Task<int> CountUnreadAsync(int userId)
    {
        return await db.Notifications.CountAsync(n => n.UserId == userId && !n.IsRead);
    }

    public async Task<bool> MarkAsReadAsync(int id, int userId)
    {
        var updated = await db.Notifications
            .Where(n => n.Id == id && n.UserId == userId)
            .ExecuteUpdateAsync(s => s.SetProperty(n => n.IsRead, true));

        return updated > 0; // means the notification was found and belongs to this user
    }
    // save the notifications to the db.
    public async Task AddRangeAsync(List<Notification> notifications)
    {
        await db.Notifications.AddRangeAsync(notifications);
        await db.SaveChangesAsync();
    }
}