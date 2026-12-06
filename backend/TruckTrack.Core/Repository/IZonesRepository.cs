using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Repository
{
    public interface IZonesRepository
    {
        Task<PageResult<ZoneResponseDto>> GetAllZonesAsync(
            int page, int pageSize, string? searchTerm, ZoneType? type, int? customerId,
            string? sortBy, bool sortDescending);
        Task<Zone?> GetByIdAsync(int id);
        Task<List<Zone>> GetByIdsAsync(List<int> ids);
        Task<List<Zone>> GetByTypeAsync(ZoneType type);
        Task CreateAsync(Zone zone);
        Task UpdateAsync(Zone zone);
        Task<bool> DeleteAsync(int id);
        Task SaveChangesAsync();
    }
}