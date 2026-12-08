using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Service;

public interface INotificationService
{
    Task<List<NotificationResponseDto>> GetMineAsync(int userId, bool unreadOnly, int take); // get my notifications per user
    Task<int> GetUnreadCountAsync(int userId);
    Task MarkAsReadAsync(int id, int userId);
    Task NotifyDispatchersAsync(string title, string message, string? link);

}