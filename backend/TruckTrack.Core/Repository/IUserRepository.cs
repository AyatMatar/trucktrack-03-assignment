using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Interfaces
{
    public interface IUserRepository
    {
        Task<User?> GetByEmailAsync(string email);
    }
}