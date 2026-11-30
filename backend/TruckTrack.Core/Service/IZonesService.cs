using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Service
{
    public interface IZonesService
    {
        Task<List<ZoneResponseDto>> GetAllZonesAsync();
        Task<ZoneResponseDto> GetByIdAsync(int id);
        Task<List<ZoneResponseDto>> GetByTypeAsync(ZoneType type);
        Task<List<ZoneResponseDto>> GetByCustomerIdAsync(int customerId);
        Task<ZoneResponseDto> CreateAsync(CreateZoneRequestDto dto);
        Task UpdateAsync(int id, UpdateZoneRequestDto dto);
        Task DeleteAsync(int id);
    }
}