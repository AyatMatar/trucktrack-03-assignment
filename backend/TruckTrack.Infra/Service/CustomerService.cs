using FluentValidation;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Text;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Mappings;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;
namespace TruckTrack.Infra.Service
{
    public class CustomersService(
    ICustomerRepository customersRepository,
    IValidator<CreateCustomerRequestDto> createValidator,
    IValidator<UpdateCustomerRequestDto> updateValidator) : ICustomerService
    {
        public async Task<PageResult<CustomerResponseDto>> GetAllCustomersAsync(
            int page, int pageSize, string? searchTerm, string? sortBy, bool sortDescending)
        {
            return await customersRepository.GetAllCustomersAsync(page, pageSize, searchTerm, sortBy, sortDescending);
        }



        public async Task<CustomerResponseDto?> GetByIdAsync(int id)
        {
            var customer = await customersRepository.GetByIdAsync(id) ??
            throw new NotFoundException($" this customer not exist ");
            return customer.ToDto();
        }
        public async Task<CustomerResponseDto> CreateAsync(CreateCustomerRequestDto dto)
        {
            await createValidator.ValidateAndThrowAsync(dto);
            var customer = dto.ToEntity();
            await customersRepository.CreateAsync(customer);
            await customersRepository.SaveChangesAsync();
            return customer.ToDto();


        }
        public async Task UpdateAsync(int id, UpdateCustomerRequestDto dto)
        {
            await updateValidator.ValidateAndThrowAsync(dto);
            var customer = await customersRepository.GetByIdAsync(id)
         ?? throw new NotFoundException($"Customer with id {id} was not found.");
            customer.Name = dto.Name;
            customer.Email = dto.Email;
            customer.Phone = dto.Phone;
            customer.IsActive = dto.IsActive;
            await customersRepository.UpdateAsync(customer);
            // Persist customer changes to the database.
            await customersRepository.SaveChangesAsync();
        }
        public async Task DeactivateCustomerAsync(int id)
        {
            var customer = await customersRepository.GetByIdAsync(id)
                ?? throw new NotFoundException($"Customer with id {id} was not found.");

            customer.IsActive = false;
            await customersRepository.SaveChangesAsync();
        }

        public async Task DeleteAsync(int id)
        {
            if (await customersRepository.HasTripsAsync(id))
                throw new ConflictException("This customer has trips and cannot be deleted. Deactivate it instead.");

            var deleted = await customersRepository.DeleteAsync(id);
            if (!deleted)
                throw new NotFoundException($"Customer with id {id} was not found.");
        }
    }
}