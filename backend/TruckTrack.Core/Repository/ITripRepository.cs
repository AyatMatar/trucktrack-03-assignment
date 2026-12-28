using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Repository;

public interface ITripRepository
{
    Task<PageResult<TripListResponseDto>> GetAllAsync(
        int page, int pageSize, string? searchTerm, TripStatus? status,
        int? customerId, int? driverId, int? truckId, DateOnly? fromDate,
        DateOnly? toDate, string? sortBy, bool sortDescending, CancellationToken cancellationToken);

    Task<bool> ReferenceExistsAsync(string reference);

    Task CreateWithStopsAsync(Trip trip, List<TripStop> stops);

    Task UpdateWithStopsAsync(Trip trip, List<TripStop> stops, Notification? notification);

    Task<Trip?> GetByIdAsync(int id);
    Task<List<(TripStop Stop, Zone Zone)>> GetStopsWithZonesAsync(int tripId);

    Task<Trip?> GetByIdForUpdateAsync(int id);

    Task SaveDispatchAsync(Notification notification);
    Task<bool> TruckHasActiveTripAsync(int truckId);
    Task<bool> DriverHasActiveTripAsync(int driverId);
    // to save the updated trip after assigning a truck and driver to it, with the drivers' notifications in the same save
    Task SaveAssignAsync(Trip trip, IReadOnlyList<Notification> notifications);
    Task<List<Alert>> GetAlertsByTripIdAsync(int Id);
    Task<List<LocationPing>> GetLocationPingsByTripIdAsync(int Id);
    Task<LocationPing> AddLocationPingAsync(LocationPing ping, CancellationToken cancellationToken);
    Task MarkStopsArrivedAsync(
        int tripId, IReadOnlyCollection<int> zoneIds, DateTime arrivedAt, CancellationToken cancellationToken);

    Task<bool> TryStartTripAsync(int tripId, int driverId, int truckId, DateTime startedAt);
    Task<TripStop?> GetStopAsync(int tripId, int zoneId);
    Task SaveProofOfDeliveryAsync(TripStop stop, Trip? tripToUpdate);
    Task SaveCloseAsync();
    // after cancel notify driver
    Task SaveCancelAsync(Notification? notification);

    Task<Trip?> GetByTrackingTokenAsync(string trackingToken);
    Task<LocationPing?> GetLastPingAsync(int tripId);
    Task<IReadOnlyList<LiveMapTruckDto>> GetInTransitLiveMapAsync(CancellationToken cancellationToken);
}
