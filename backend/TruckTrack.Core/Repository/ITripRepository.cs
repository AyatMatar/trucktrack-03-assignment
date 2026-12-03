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
    Task<bool> TruckHasActiveTripAsync(int truckId);
    Task<bool> DriverHasActiveTripAsync(int driverId);
    // to save the updated trip after assigning a truck and driver to it..
    Task UpdateTripAsync(Trip trip);
    Task<List<Alert>> GetAlertsByTripIdAsync(int Id);
    Task<List<LocationPing>> GetLocationPingsByTripIdAsync(int Id);
}
