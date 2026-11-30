using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using static TruckTrack.Core.DTOs.CustomerDto;

namespace TruckTrack.Core.Mappings
{
    public static class CustomerMapper
    {

        public static CustomerResponseDto ToDto(this Customer customer)
        {
            return new CustomerResponseDto
           (
           customer.Id,
           customer.Name,
           customer.Email,
           customer.Phone,
           customer.IsActive
          );

        }
        public static Customer ToEntity(this CreateCustomerRequestDto dto)
        {
            return new Customer
            {
               Name=dto.Name,
               Email=dto.Email,
               Phone=dto.Phone,
                IsActive = dto.IsActive ,
            };
        }
    }
}

