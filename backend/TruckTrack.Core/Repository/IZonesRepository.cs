using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Repository
{
    public interface IZonesRepository
    {
        Task<List<Zone>> GetAllZonesAsync();
        Task<Zone?> GetByIdAsync(int id);
        Task<List<Zone>> GetByIdsAsync(List<int> ids);
        Task<List<Zone>> GetByTypeAsync(ZoneType type);
        Task<List<Zone>> GetByCustomerIdAsync(int customerId);
        Task CreateAsync(Zone zone);
        Task UpdateAsync(Zone zone);
        Task<bool> DeleteAsync(int id);
        Task SaveChangesAsync();
    }
}