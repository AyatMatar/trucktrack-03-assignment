using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Service
{
    public interface ITruckService
    {
        Task<List<TruckResponseDto>> GetAllAsync();
        Task<TruckResponseDto> GetByIdAsync(int id);
        Task<TruckResponseDto> CreateAsync(TruckRequestDto dto);
        Task UpdateTruckAsync(int id, TruckRequestDto dto);
        Task DeleteTruckAsync(int id);
    }
}