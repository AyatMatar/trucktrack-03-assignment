using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Repository
{
    public interface ITruckRepository
    {
        Task<PageResult<TruckResponseDto>> GetAllAsync(
            int page, int pageSize, string? searchTerm, TruckStatus? status, string? sortBy, bool sortDescending);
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