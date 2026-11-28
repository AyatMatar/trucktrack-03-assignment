using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Interfaces
{
    public interface IUserRepository
    {
        Task<User?> GetByEmailAsync(string email);
        Task<User?> GetByIdAsync(int id);
        Task<Role?> GetRoleByNameAsync(string roleName);
        Task AddAsync(User user);
        Task SaveChangesAsync();
    }
}