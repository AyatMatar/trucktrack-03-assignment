using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;

namespace TruckTrack.Infra.Repository
{
    public class ZonesRepository(AppDbContext db) : IZonesRepository
    {
        public async Task<List<Zone>> GetAllZonesAsync()
        {
            return await db.Zones.ToListAsync();
        }

        public async Task<Zone?> GetByIdAsync(int id)
        {
            return await db.Zones
                .AsNoTracking()
                .FirstOrDefaultAsync(z => z.Id == id);
        }

        public async Task<List<Zone>> GetByIdsAsync(List<int> ids)
        {
            return await db.Zones
                .AsNoTracking()
                .Where(z => ids.Contains(z.Id))
                .ToListAsync();
        }

        public async Task<List<Zone>> GetByTypeAsync(ZoneType type)
        {
            return await db.Zones
                .Where(z => z.Type == type)
                .ToListAsync();
        }

        public async Task<List<Zone>> GetByCustomerIdAsync(int customerId)
        {
            return await db.Zones
                .Where(z => z.CustomerId == customerId)
                .ToListAsync();
        }

        public async Task CreateAsync(Zone zone)
        {
            await db.Zones.AddAsync(zone);
            await db.SaveChangesAsync();
        }

        public Task UpdateAsync(Zone zone)
        {
            db.Zones.Update(zone);
            return Task.CompletedTask;
        }

        public async Task<bool> DeleteAsync(int id)
        {
            var zone = await db.Zones.FindAsync(id);
            if (zone is null) return false;

            db.Zones.Remove(zone);
            await db.SaveChangesAsync();
            return true;
        }

        public async Task SaveChangesAsync()
        {
            await db.SaveChangesAsync();
        }
    }
}