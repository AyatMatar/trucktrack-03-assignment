using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Service;

public interface ITripService
{
    Task<PageResult<TripListResponseDto>> GetAllAsync(
        int page, int pageSize, string? searchTerm, TripStatus? status,
        int? customerId, int? driverId, int? truckId, DateTime? fromDate,
        DateTime? toDate, string? sortBy, bool sortDescending, CancellationToken cancellationToken);

    Task<TripResponseDto> CreateAsync(CreateTripRequestDto dto);

    Task<TripResponseDto> GetByIdAsync(int id);
    Task<TripResponseDto> DispatchAsync(int id);
    Task AssignAsync(int id, AssignTripRequestDto dto);
}
