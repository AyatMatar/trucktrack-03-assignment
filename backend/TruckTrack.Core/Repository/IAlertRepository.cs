using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Repository;

public interface IAlertRepository
{
    Task<bool> HasRecentOpenAlertAsync(int tripId, AlertType type, DateTime since);

    Task AddRangeAsync(List<Alert> alerts);

    Task<Alert?> GetByIdAsync(int id);

    Task SaveChangesAsync();
    Task<PageResult<AlertResponseDto>> GetPagedAsync(
    int page, int pageSize, AlertStatus? status, AlertType? type, int? tripId,
    CancellationToken cancellationToken);

    Task<List<LiveAlertDto>> GetOpenAsync(CancellationToken cancellationToken);

}
