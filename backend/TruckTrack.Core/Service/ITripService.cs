using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Service;

public interface ITripService
{
    Task<TripResponseDto> CreateAsync(CreateTripRequestDto dto);

    Task<TripResponseDto> GetByIdAsync(int id);
    Task<TripResponseDto> DispatchAsync(int id);
    Task AssignAsync(int id, AssignTripRequestDto dto);
    Task<TripDetailsResponseDto> GetDetailsByIdAsync(int id);
}
