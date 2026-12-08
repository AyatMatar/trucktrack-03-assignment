using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Repository;

public interface INotificationRepository
{
    Task<List<Notification>> GetForUserAsync(int userId, bool unreadOnly, int take);
    Task<int> CountUnreadAsync(int userId);
    Task<bool> MarkAsReadAsync(int id, int userId);
    // a way to save the notifications to the db.
    Task AddRangeAsync(List<Notification> notifications);
}