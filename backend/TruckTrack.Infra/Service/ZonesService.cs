using FluentValidation;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Mappings;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;
using static TruckTrack.Core.DTOs.ZoneDto;

namespace TruckTrack.Infra.Service
{
    public class ZonesService(
        IZonesRepository zonesRepository,
        ICustomerRepository customersRepository,
        IValidator<CreateZoneRequestDto> createValidator,
        IValidator<UpdateZoneRequestDto> updateValidator) : IZonesService
    {
        public async Task<List<ZoneResponseDto>> GetAllZonesAsync()
        {
            var list = await zonesRepository.GetAllZonesAsync();
            return list.Select(z => z.ToDto()).ToList();
        }

        public async Task<ZoneResponseDto> GetByIdAsync(int id)
        {
            var zone = await zonesRepository.GetByIdAsync(id)
                ?? throw new NotFoundException($"Zone with id {id} was not found.");

            return zone.ToDto();
        }

        public async Task<List<ZoneResponseDto>> GetByTypeAsync(ZoneType type)
        {
            var list = await zonesRepository.GetByTypeAsync(type);
            return list.Select(z => z.ToDto()).ToList();
        }

        public async Task<List<ZoneResponseDto>> GetByCustomerIdAsync(int customerId)
        {
            var customer = await customersRepository.GetByIdAsync(customerId)
                ?? throw new NotFoundException($"Customer with id {customerId} was not found.");

            var list = await zonesRepository.GetByCustomerIdAsync(customer.Id);
            return list.Select(z => z.ToDto()).ToList();
        }

        public async Task<ZoneResponseDto> CreateAsync(CreateZoneRequestDto dto)
        {
            await createValidator.ValidateAndThrowAsync(dto);

            int? customerId = null;
            if (dto.Type == ZoneType.Delivery)
            {
                var customer = await customersRepository.GetByIdAsync(dto.CustomerId!.Value)
                    ?? throw new NotFoundException($"Customer with id {dto.CustomerId} was not found.");
                customerId = customer.Id;
            }

            var zone = dto.ToEntity();
            zone.CustomerId = customerId;

            await zonesRepository.CreateAsync(zone);
            return zone.ToDto();
        }

        public async Task UpdateAsync(int id, UpdateZoneRequestDto dto)
        {
            await updateValidator.ValidateAndThrowAsync(dto);

            var zone = await zonesRepository.GetByIdAsync(id)
                ?? throw new NotFoundException($"Zone with id {id} was not found.");

            int? customerId = null;
            if (dto.Type == ZoneType.Delivery)
            {
                var customer = await customersRepository.GetByIdAsync(dto.CustomerId!.Value)
                    ?? throw new NotFoundException($"Customer with id {dto.CustomerId} was not found.");
                customerId = customer.Id;
            }

            zone.Name = dto.Name;
            zone.Type = dto.Type;
            zone.Latitude = dto.Latitude;
            zone.Longitude = dto.Longitude;
            zone.RadiusMeters = dto.RadiusMeters;
            zone.CustomerId = customerId;

            await zonesRepository.UpdateAsync(zone);
            await zonesRepository.SaveChangesAsync();
        }
        public async Task DeleteAsync(int id)
        {
            var deleted = await zonesRepository.DeleteAsync(id);
            if (!deleted)
                throw new NotFoundException($"Zone with id {id} was not found.");
        }
    }
}