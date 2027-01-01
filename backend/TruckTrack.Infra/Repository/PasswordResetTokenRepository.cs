using Microsoft.EntityFrameworkCore;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;

namespace TruckTrack.Infra.Repository;

public class PasswordResetTokenRepository(AppDbContext db) : IPasswordResetTokenRepository
{
    public async Task AddAsync(PasswordResetToken token)
    {
        await db.PasswordResetTokens.AddAsync(token);
    }

    public async Task<PasswordResetToken?> GetByHashAsync(string tokenHash)
    {
        return await db.PasswordResetTokens
            .Include(token => token.User)
            .FirstOrDefaultAsync(token => token.TokenHash == tokenHash);
    }

    public async Task SaveChangesAsync()
    {
        await db.SaveChangesAsync();
    }
}
