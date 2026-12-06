using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;

namespace TruckTrack.Infra.Repository
{
    public class ZonesRepository(AppDbContext db) : IZonesRepository
    {
        public async Task<PageResult<ZoneResponseDto>> GetAllZonesAsync(
            int page, int pageSize, string? searchTerm, ZoneType? type, int? customerId,
            string? sortBy, bool sortDescending)
        {
            var query = db.Zones.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(searchTerm))
            {
                searchTerm = searchTerm.Trim().ToLower();
                query = query.Where(z => z.Name.ToLower().Contains(searchTerm));
            }

            if (type.HasValue)
            {
                query = query.Where(z => z.Type == type.Value);
            }

            if (customerId.HasValue)
            {
                query = query.Where(z => z.CustomerId == customerId.Value);
            }

            var count = await query.CountAsync();
            var sort = sortBy?.Trim().ToLowerInvariant();
            var orderedQuery = sort switch
            {
                "name" => sortDescending ? query.OrderByDescending(z => z.Name) : query.OrderBy(z => z.Name),
                "type" => sortDescending ? query.OrderByDescending(z => z.Type) : query.OrderBy(z => z.Type),
                "customerid" => sortDescending ? query.OrderByDescending(z => z.CustomerId) : query.OrderBy(z => z.CustomerId),
                "radiusmeters" => sortDescending ? query.OrderByDescending(z => z.RadiusMeters) : query.OrderBy(z => z.RadiusMeters),
                _ => sortDescending ? query.OrderByDescending(z => z.Id) : query.OrderBy(z => z.Id)
            };

            if (sort is not null and not "id")
            {
                orderedQuery = orderedQuery.ThenBy(z => z.Id);
            }

            var items = await orderedQuery
                .Skip((int)Math.Min((long)(page - 1) * pageSize, int.MaxValue))
                .Take(pageSize)
                .Select(z => new ZoneResponseDto(
                    z.Id,
                    z.Name,
                    z.Type,
                    z.Latitude,
                    z.Longitude,
                    z.RadiusMeters,
                    z.Type == ZoneType.Delivery ? z.CustomerId : null))
                .ToListAsync();
            return new PageResult<ZoneResponseDto>(items, page, pageSize, count);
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
            return await db.Zones.AsNoTracking().Where(z => z.Type == type).ToListAsync();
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