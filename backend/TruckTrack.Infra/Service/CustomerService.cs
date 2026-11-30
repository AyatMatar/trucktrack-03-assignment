using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Repository;
using static TruckTrack.Core.DTOs.CustomerDto;

namespace TruckTrack.Infra.Service
{
    public  class CustomerService(ICustomersRepository customersRepository) : ICustomerService
    {
        public async Task<List<CustomerResponseDto>> GetAllCustomersAsync()
        {
            var list = await customersRepository.GetAllCustomersAsync();
            return
                list.Select(c => new CustomerResponseDto(c.Id, c.Name, c.Email, c.Phone, c.IsActive)).ToList();

        }



        public async Task<CustomerResponseDto?> GetByidAsync(int id)
        {
            var customer = await customersRepository.GetByIdAsync(id) ??
            throw new NotFoundException($" this customer not exist ");
            return new CustomerResponseDto(customer.Id,customer.Name,customer.Email,customer.Phone,customer.IsActive);
        }

        public async Task<CustomerResponseDto> CreateAsync(CreateCustomerRequestDto dto)
        {

        }


    }
}