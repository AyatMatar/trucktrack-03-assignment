using FluentValidation;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Mappings;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service
{
    public class ZonesService(
        IZonesRepository zonesRepository,
        ICustomerRepository customersRepository,
        IValidator<CreateZoneRequestDto> createValidator,
        IValidator<UpdateZoneRequestDto> updateValidator) : IZonesService
    {
        public async Task<PageResult<ZoneResponseDto>> GetAllZonesAsync(
            int page, int pageSize, string? searchTerm, ZoneType? type, int? customerId,
            string? sortBy, bool sortDescending)
        {
            return await zonesRepository.GetAllZonesAsync(
                page, pageSize, searchTerm, type, customerId, sortBy, sortDescending);
        }

        public async Task<ZoneResponseDto> GetByIdAsync(int id)
        {
            var zone = await zonesRepository.GetByIdAsync(id)
                ?? throw new NotFoundException($"Zone with id {id} was not found.");

            return zone.ToDto();
        }

        public async Task<PageResult<ZoneResponseDto>> GetByCustomerIdAsync(
            int customerId, int page, int pageSize, string? searchTerm, ZoneType? type,
            string? sortBy, bool sortDescending)
        {
            var customer = await customersRepository.GetByIdAsync(customerId)
                ?? throw new NotFoundException($"Customer with id {customerId} was not found.");

            return await zonesRepository.GetAllZonesAsync(
                page, pageSize, searchTerm, type, customer.Id, sortBy, sortDescending);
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