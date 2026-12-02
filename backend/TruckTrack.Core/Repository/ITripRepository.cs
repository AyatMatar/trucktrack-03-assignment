using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Repository;

public interface ITripRepository
{
    Task<bool> ReferenceExistsAsync(string reference);

    Task CreateWithStopsAsync(Trip trip, List<TripStop> stops);

    Task<Trip?> GetByIdAsync(int id);

    Task<List<(TripStop Stop, Zone Zone)>> GetStopsWithZonesAsync(int tripId);

    Task<Trip?> GetByIdForUpdateAsync(int id);

    Task SaveDispatchAsync(Notification notification);
}
