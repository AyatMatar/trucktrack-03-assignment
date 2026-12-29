using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Service;

public interface ITripService
{
    Task<PageResult<TripListResponseDto>> GetAllAsync(
        int page, int pageSize, string? searchTerm, TripStatus? status,
        int? customerId, int? driverId, int? truckId, DateOnly? fromDate,
        DateOnly? toDate, string? sortBy, bool sortDescending, CancellationToken cancellationToken);

    Task<TripResponseDto> CreateAsync(CreateTripRequestDto dto);

    Task<TripResponseDto> UpdateAsync(int id, CreateTripRequestDto dto);

    Task<TripResponseDto> GetByIdAsync(int id);
    Task<TripResponseDto> DispatchAsync(int id);
    Task AssignAsync(int id, AssignTripRequestDto dto);
    Task<TripDetailsResponseDto> GetDetailsByIdAsync(int id);
    Task<List<RoutePointDto>> GetReplayAsync(int id);

    Task<PageResult<TripListResponseDto>> GetMyTripsAsync(int driverId, int page, int pageSize, TripStatus? status, CancellationToken cancellationToken);

    Task<TripResponseDto> GetMyTripByIdAsync(int driverId, int tripId);

    Task<TripResponseDto> StartAsync(int driverId, int tripId);
    Task<LocationPingDto> RecordPingAsync(
        int driverId, int tripId, CreateLocationPingRequestDto request, CancellationToken cancellationToken);
    Task<TripResponseDto> RecordProofOfDeliveryAsync(
    int driverId, int tripId, int zoneId, RecordProofOfDeliveryRequestDto request);
    Task CloseAsync(int id);
    Task CancelAsync(int id, CancelTripRequestDto request);
    Task<IReadOnlyList<LiveMapTruckDto>> GetInTransitLiveMapAsync(CancellationToken cancellationToken);
}
