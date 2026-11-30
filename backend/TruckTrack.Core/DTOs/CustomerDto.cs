using System;
using System.Collections.Generic;
using System.Text;

namespace TruckTrack.Core.DTOs
{
    public class CustomerDto
    {
        public record CustomerResponseDto(int Id, string Name, string Email, string Phone, Boolean IsActive);
        public record CreateCustomerRequestDto(string Name, string Email, string Phone, Boolean IsActive);
        public record UpdateCustomerRequestDto(string Name, string Email, string Phone, Boolean IsActive);

    }
}
