using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Service;

public interface IAlertService
{
    Task<List<LiveAlertDto>> CheckPingAsync(LocationPingDto ping);

    Task AcknowledgeAsync(int id, int userId);

    Task ResolveAsync(int id, string? resolutionNote);
}
