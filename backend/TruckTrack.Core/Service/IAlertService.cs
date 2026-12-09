using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Service;

public interface IAlertService
{
    Task<List<LiveAlertDto>> CheckPingAsync(LocationPingDto ping);

    Task AcknowledgeAsync(int id, int userId);

    Task ResolveAsync(int id, string? resolutionNote);
    Task<PageResult<AlertResponseDto>> GetAllAsync(
    int page, int pageSize, AlertStatus? status, AlertType? type, int? tripId,
    CancellationToken cancellationToken);

    Task<List<LiveAlertDto>> GetOpenAlertsAsync(CancellationToken cancellationToken);
}
