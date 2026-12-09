using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Mappings;

public static class NotificationMappings
{
    public static NotificationResponseDto ToDto(this Notification n) =>
        new(n.Id, n.Title, n.Message, n.Link, n.IsRead, n.CreatedAt);

    // no need for toEntity cuz we're not using request dto passed here.
}