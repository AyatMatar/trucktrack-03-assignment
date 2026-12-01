using FluentValidation;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Mappings;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service
{
    public class TruckService(
        ITruckRepository truckRepository,
        IValidator<TruckRequestDto> validator) : ITruckService
    {
        public async Task<PageResult<TruckResponseDto>> GetAllAsync(
            int page, int pageSize, string? searchTerm, TruckStatus? status, string? sortBy, bool sortDescending)
        {
            return await truckRepository.GetAllAsync(page, pageSize, searchTerm, status, sortBy, sortDescending);
        }
        public async Task<TruckResponseDto> GetByIdAsync(int id)
        {
            var truck = await truckRepository.GetByIdAsync(id)
                ?? throw new NotFoundException($"Truck {id} was not found!");
            return truck.ToDto();
        }
        public async Task<TruckResponseDto> CreateAsync(TruckRequestDto dto)
        {
            // check the dto first, a validation exception is thrown if something is wrong , fail fast principle..
            await validator.ValidateAndThrowAsync(dto);

            var truck = dto.ToEntity();
            // 0 = no truck to exclude because this one is new
            if (await truckRepository.PlateNumberExistsAsync(truck.PlateNumber, 0))
                throw new ConflictException("A truck with this plate number already exists.");

            var created = await truckRepository.CreateAsync(truck);
            return created.ToDto();
        }
        public async Task UpdateTruckAsync(int id, TruckRequestDto dto)
        {
            await validator.ValidateAndThrowAsync(dto);

            var truck = await truckRepository.GetByIdAsync(id)
                ?? throw new NotFoundException($"Truck {id} was not found!");

            var plateNumber = dto.PlateNumber.Trim();
            // exclude this truck itself so it doesn't clash with its own plate
            if (await truckRepository.PlateNumberExistsAsync(plateNumber, id))
                throw new ConflictException("A truck with this plate number already exists.");

            truck.PlateNumber = plateNumber;
            truck.Model = dto.Model.Trim();
            truck.CapacityTons = dto.CapacityTons;
            truck.Status = Enum.Parse<TruckStatus>(dto.Status, true);

            // I want only change the photo when a new one is sent
            if (!string.IsNullOrWhiteSpace(dto.PhotoUrl))
                truck.PhotoUrl = dto.PhotoUrl;

            await truckRepository.UpdateTruckAsync(truck);
        }
        public async Task DeleteTruckAsync(int id)
        {
            // the trips foreign key is Restrict, so a truck with trips cannot be deleted
            if (await truckRepository.HasTripsAsync(id))
                throw new ConflictException("This truck has trips and cannot be deleted.");

            // if it didn't find the truck I wanna delete throw not found
            if (!await truckRepository.DeleteTruckAsync(id))
                throw new NotFoundException($"Truck {id} was not found!");
        }
    }
}