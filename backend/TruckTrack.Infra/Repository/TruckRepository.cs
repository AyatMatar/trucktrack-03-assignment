using Microsoft.EntityFrameworkCore;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;

namespace TruckTrack.Infra.Repository
{
    public class TruckRepository(AppDbContext db) : ITruckRepository
    {
        public async Task<List<Truck>> GetAllAsync()
        {
            return await db.Trucks.AsNoTracking().OrderBy(t => t.Id).ToListAsync();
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