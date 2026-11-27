using Microsoft.EntityFrameworkCore;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Interfaces;
using TruckTrack.Infra.Data;

namespace TruckTrack.Infra.Repository
{
    public class UserRepository(AppDbContext db) : IUserRepository
    {
        public async Task<User?> GetByEmailAsync(string email)
        {
            return await db.Users.AsNoTracking().Include(u => u.Role).FirstOrDefaultAsync(u => u.Email == email);
        }
    }
}
