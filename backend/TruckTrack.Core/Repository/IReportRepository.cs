using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Repository;

public interface IReportRepository
{
    Task<List<(int TripId, TripReportRowDto Row)>> GetTripReportRowsAsync(
        DateTime fromUtc, DateTime toUtcExclusive, CancellationToken cancellationToken);

    Task<List<LocationPing>> GetPingsByTripIdsAsync(
        List<int> tripIds, CancellationToken cancellationToken);
}
