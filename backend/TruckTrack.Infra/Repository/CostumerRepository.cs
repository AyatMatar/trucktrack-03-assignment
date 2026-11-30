using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;

namespace TruckTrack.Infra.Repository
{
    public class CostumerRepository(AppDbContext db) : ICustomerRepository
    {
        public async Task<List<Customer>> GetAllCustomersAsync() =>
            await db.Customers.ToListAsync();
        public async Task<Customer?> GetByIdAsync(int Id) => await db.Customers.FindAsync(Id);
        public async Task<Customer?> GetByNameAsync(string name) => await db.Customers.FirstOrDefaultAsync(c => c.Name.ToLower() == name.ToLower());
        public async Task<Customer?> GetByPhoneAsync(string phone) => await db.Customers.FirstOrDefaultAsync(c => c.Phone == phone);
        public async Task<Customer?> GetByEmailAsync(string email) => await db.Customers.FirstOrDefaultAsync(c => c.Email.ToLower() == email.ToLower());
        public async Task<bool> GetISactiveAsync(int id) =>  await db.Customers.Where(c => c.Id == id).Select(c => c.IsActive).FirstOrDefaultAsync();
        public async Task CreateAsync(Customer customer)=> await db.Customers.AddAsync(customer);
       
    public Task UpdateAsync(Customer customer)
        {
            db.Customers.Update(customer);
            return Task.CompletedTask;
        }

     


        public async Task<bool> HasTripsAsync(int id)
        {
            return await db.Trips.AnyAsync(t => t.CustomerId == id);
        }



        public async Task DeactivateCustomerAsync(int id)
        {
            var customer = await db.Customers.FirstOrDefaultAsync(c => c.Id == id);
            if (customer == null)
            {
                throw new NotFoundException
                    ($"Customer with ID {id} was not found.");
            }
                customer.IsActive = false;
                db.Customers.Update(customer);
            
        }


        public async Task<bool> DeleteAsync(int id)
        {
            var customer = await db.Customers.FindAsync(id);
            if (customer is null) return false;

            db.Customers.Remove(customer);
            await db.SaveChangesAsync();
            return true;
        }
        public async Task SaveChangesAsync()
        {
            await db.SaveChangesAsync();
        }

    }
}
