using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Service
{
    public  interface ICustomerService
    {
        Task<List<CustomerResponseDto>> GetAllCustomersAsync();
        Task<CustomerResponseDto?> GetByIdAsync(int id);
        Task<CustomerResponseDto> CreateAsync(CreateCustomerRequestDto dto );
        Task UpdateAsync(int id, UpdateCustomerRequestDto dto );
        Task  DeactivateCustomerAsync(int id);
        Task DeleteAsync(int id);
    }
}
