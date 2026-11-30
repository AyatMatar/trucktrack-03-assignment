using FluentValidation;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Text;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Mappings;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;
using static TruckTrack.Core.DTOs.CustomerDto;

namespace TruckTrack.Infra.Service
{
    public class CustomersService(
    ICustomerRepository customersRepository,
    IValidator<CreateCustomerRequestDto> createValidator,
    IValidator<UpdateCustomerRequestDto> updateValidator) : ICustomerService
    {
        public async Task<List<CustomerResponseDto>> GetAllCustomersAsync()
        {
            var list = await customersRepository.GetAllCustomersAsync();
            return list.Select(c => c.ToDto()).ToList();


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

        }
        public async Task DeactivateCustomerAsync(int id)
        {
            var customer = await customersRepository.GetByIdAsync(id)
                ?? throw new NotFoundException($"Customer with id {id} was not found.");

            if (await customersRepository.HasTripsAsync(id))
                throw new ConflictException("A customer that has trips cannot be deleted.");

            customer.IsActive = false;
            await customersRepository.SaveChangesAsync();
        }
    }
}