using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Service
{
    public interface IZonesService
    {
        Task<PageResult<ZoneResponseDto>> GetAllZonesAsync(
            int page, int pageSize, string? searchTerm, ZoneType? type, int? customerId,string? sortBy, bool sortDescending);
        Task<ZoneResponseDto> GetByIdAsync(int id);
        Task<PageResult<ZoneResponseDto>> GetByCustomerIdAsync(
            int customerId, int page, int pageSize, string? searchTerm, ZoneType? type,
            string? sortBy, bool sortDescending);
        Task<ZoneResponseDto> CreateAsync(CreateZoneRequestDto dto);
        Task UpdateAsync(int id, UpdateZoneRequestDto dto);
        Task DeleteAsync(int id);
    }
}