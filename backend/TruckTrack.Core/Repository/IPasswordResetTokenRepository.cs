using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Repository;

public interface IPasswordResetTokenRepository
{
    Task AddAsync(PasswordResetToken token);
    Task<PasswordResetToken?> GetByHashAsync(string tokenHash);
    Task SaveChangesAsync();
}
