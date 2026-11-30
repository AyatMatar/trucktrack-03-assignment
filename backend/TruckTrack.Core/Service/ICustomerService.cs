using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.Entities;
using static TruckTrack.Core.DTOs.CustomerDto;

namespace TruckTrack.Core.Service
{
    public  interface ICustomerService
    {
        Task<List<CustomerResponseDto>> GetAllCustomersAsync();
        Task<CustomerResponseDto?> GetByidAsync(int id);
        Task<CustomerResponseDto> CreateAsync(CreateCustomerRequestDto dto );
        Task Update(int id, UpdateCustomerRequestDto dto );
        Task  DeactivateCustomerAsync(int id);

    }
}
