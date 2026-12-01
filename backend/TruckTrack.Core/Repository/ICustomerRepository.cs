using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Repository
{
    public interface ICustomerRepository
    {
        // get 
        Task<PageResult<CustomerResponseDto>> GetAllCustomersAsync(
            int page, int pageSize, string? searchTerm, string? sortBy, bool sortDescending);
        Task<Customer?> GetByIdAsync(int id);
        Task<Customer?> GetByNameAsync(string name);
        Task<Customer?> GetByPhoneAsync(string phone);
        Task<Customer?> GetByEmailAsync(string email);


        //if cutomer active or not An inactive customer cannot be chosen for a new trip.
        Task<bool> GetISactiveAsync(int id);
        // post 

        Task  CreateAsync(Customer customer);

        //update
        Task UpdateAsync(Customer customer);


        /// delete: if cutomer has trip cant delete just deactiveted it
        Task<bool> DeleteAsync(int id);
        Task<bool> HasTripsAsync(int id);
        Task DeactivateCustomerAsync(int id);
        Task SaveChangesAsync();

    }
}
