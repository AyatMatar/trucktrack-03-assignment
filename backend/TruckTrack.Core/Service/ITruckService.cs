using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Service
{
    public interface ITruckService
    {
        Task<PageResult<TruckResponseDto>> GetAllAsync(
            int page, int pageSize, string? searchTerm, TruckStatus? status, string? sortBy, bool sortDescending);
        Task<TruckResponseDto> GetByIdAsync(int id);
        Task<TruckResponseDto> CreateAsync(TruckRequestDto dto);
        Task UpdateTruckAsync(int id, TruckRequestDto dto);
        Task DeleteTruckAsync(int id);
    }
}