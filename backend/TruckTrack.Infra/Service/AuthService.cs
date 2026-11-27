using TruckTrack.Core.DTOs;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Interfaces;
using TruckTrack.Core.Security;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service
{
    // injecting the three steps, users repo, hasher and the tokens
    public class AuthService(IUserRepository users, IPasswordHasher hasher, ITokenService tokens) : IAuthService
    {
        public async Task<LoginResponseDto> LoginAsync(LoginRequestDto dto)
        {
            var user = await users.GetByEmailAsync(dto.Email);

            if (user is null || !user.IsActive || !hasher.Verify(dto.Password, user.PasswordHash))
                throw new UnauthorizedException("Invalid email or password.");

            var (token, expiresAt) = tokens.CreateToken(user);
            return new LoginResponseDto(token, expiresAt, user.Role.Name, user.MustChangePassword);
        }
    }
}