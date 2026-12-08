using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Repository;

public interface IAlertRepository
{
    Task<bool> HasRecentOpenAlertAsync(int tripId, AlertType type, DateTime since);

    Task AddRangeAsync(List<Alert> alerts);

    Task<Alert?> GetByIdAsync(int id);

    Task SaveChangesAsync();
}
