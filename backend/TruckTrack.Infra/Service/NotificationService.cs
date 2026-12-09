using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Mappings;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service;

public class NotificationService(INotificationRepository notificationRepository, IUserRepository userRepository) : INotificationService
{
    public async Task<List<NotificationResponseDto>> GetMineAsync(int userId, bool unreadOnly, int take)
    {
        var notifications = await notificationRepository.GetForUserAsync(
            userId, unreadOnly, Math.Clamp(take, 1, 50));

        return notifications.Select(n => n.ToDto()).ToList();
    }
    public async Task<int> GetUnreadCountAsync(int userId)
    {
        return await notificationRepository.CountUnreadAsync(userId);
    }
    public async Task MarkAsReadAsync(int id, int userId)
    {
        // if notification doesn't exist or doesn't belong this user send 404
        if (!await notificationRepository.MarkAsReadAsync(id, userId))
            throw new NotFoundException("Notification not found.");
    }
    public async Task NotifyDispatchersAsync(string title, string message, string? link)
    {
        var dispatcherIds = await userRepository.GetActiveUserIdsByRoleAsync(RoleNames.Dispatcher);
        if (dispatcherIds.Count == 0)
            return;

        var notifications = dispatcherIds.Select(userId => new Notification
        {
            UserId = userId,
            Title = title,
            Message = message,
            Link = link,
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        }).ToList();

        await notificationRepository.AddRangeAsync(notifications);
    }
}