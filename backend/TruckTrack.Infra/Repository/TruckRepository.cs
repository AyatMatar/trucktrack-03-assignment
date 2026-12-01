using Microsoft.EntityFrameworkCore;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;

namespace TruckTrack.Infra.Repository
{
    public class TruckRepository(AppDbContext db) : ITruckRepository
    {
        public async Task<PageResult<TruckResponseDto>> GetAllAsync(
            int page, int pageSize, string? searchTerm, TruckStatus? status, string? sortBy, bool sortDescending)
        {
            var query = db.Trucks.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(searchTerm))
            {
                searchTerm = searchTerm.Trim().ToLower();
                query = query.Where(t =>
                    t.PlateNumber.ToLower().Contains(searchTerm) ||
                    t.Model.ToLower().Contains(searchTerm));
            }

            if (status.HasValue)
            {
                query = query.Where(t => t.Status == status.Value);
            }

            var count = await query.CountAsync();
            var sort = sortBy?.Trim().ToLowerInvariant();
            var orderedQuery = sort switch
            {
                "platenumber" => sortDescending ? query.OrderByDescending(t => t.PlateNumber) : query.OrderBy(t => t.PlateNumber),
                "model" => sortDescending ? query.OrderByDescending(t => t.Model) : query.OrderBy(t => t.Model),
                "capacitytons" => sortDescending ? query.OrderByDescending(t => t.CapacityTons) : query.OrderBy(t => t.CapacityTons),
                "status" => sortDescending ? query.OrderByDescending(t => t.Status) : query.OrderBy(t => t.Status),
                _ => sortDescending ? query.OrderByDescending(t => t.Id) : query.OrderBy(t => t.Id)
            };

            if (sort is not null and not "id")
            {
                orderedQuery = orderedQuery.ThenBy(t => t.Id);
            }

            var items = await orderedQuery
                .Skip((int)Math.Min((long)(page - 1) * pageSize, int.MaxValue))
                .Take(pageSize)
                .Select(t => new TruckResponseDto(
                    t.Id,
                    t.PlateNumber,
                    t.Model,
                    t.CapacityTons,
                    t.Status.ToString(),
                    t.PhotoUrl))
                .ToListAsync();
            return new PageResult<TruckResponseDto>(items, page, pageSize, count);
        }

        public async Task<Truck?> GetByIdAsync(int id)
        {
            return await db.Trucks.FirstOrDefaultAsync(t => t.Id == id);
        }

        public async Task<bool> PlateNumberExistsAsync(string plateNumber, int exceptTruckId)
        {
            return await db.Trucks.AnyAsync(t => t.PlateNumber == plateNumber && t.Id != exceptTruckId);
        }
        public async Task<bool> HasTripsAsync(int truckId)
        {
            return await db.Trips.AnyAsync(t => t.TruckId == truckId);
        }
        public async Task<Truck> CreateAsync(Truck truck)
        {
            await db.Trucks.AddAsync(truck);
            await db.SaveChangesAsync();
            return truck;
        }
        public async Task UpdateTruckAsync(Truck truck)
        {
            db.Trucks.Update(truck);
            await db.SaveChangesAsync();
        }
        public async Task<bool> DeleteTruckAsync(int id)
        {
            var truck = await db.Trucks.FindAsync(id);
            if (truck is null) return false;

            db.Trucks.Remove(truck);
            await db.SaveChangesAsync();
            return true;
        }
    }
}