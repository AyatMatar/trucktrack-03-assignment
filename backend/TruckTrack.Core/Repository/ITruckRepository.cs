using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Repository
{
    public interface ITruckRepository
    {
        Task<List<Truck>> GetAllAsync();
        Task<Truck?> GetByIdAsync(int id);
        // to see whether another truck already has this plate
        Task<bool> PlateNumberExistsAsync(string plateNumber, int exceptTruckId);
        // to see whether any trip uses this truck
        Task<bool> HasTripsAsync(int truckId);
        Task<Truck> CreateAsync(Truck truck);
        Task UpdateTruckAsync(Truck truck);
        Task<bool> DeleteTruckAsync(int id);
    }
}