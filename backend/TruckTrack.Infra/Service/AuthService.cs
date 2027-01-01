using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Security;
using TruckTrack.Core.Service;
using FluentValidation;
using System.Security.Cryptography;
using System.Text;

namespace TruckTrack.Infra.Service
{
    // injecting the three steps, users repo, hasher and the tokens
    public class AuthService(
        IUserRepository users,
        IPasswordResetTokenRepository resetTokens,
        IEmailService emailService,
        IPasswordHasher hasher,
        ITokenService tokens,
        IValidator<LoginRequestDto> loginValidator,
        IValidator<RegisterRequestDto> registerValidator,
        IValidator<ForgotPasswordRequestDto> forgotPasswordValidator,
        IValidator<ResetPasswordRequestDto> resetPasswordValidator,
        IValidator<CreateAccountRequestDto> createAccountValidator,
        IValidator<ChangePasswordRequestDto> changePasswordValidator) : IAuthService
    {
        public async Task<LoginResponseDto> LoginAsync(LoginRequestDto dto)
        {
            // empty or wrong format fields return 400 with the error of each field
            await loginValidator.ValidateAndThrowAsync(dto);

            var email = dto.Email.Trim();
            var user = await users.GetByEmailAsync(email);

            if (user is null || !user.IsActive || !hasher.Verify(dto.Password, user.PasswordHash))
                throw new UnauthorizedException("Invalid email or password.");

            var (token, expiresAt) = tokens.CreateToken(user);

            return new LoginResponseDto(token, expiresAt, user.Role.Name, user.MustChangePassword);
        }

        public async Task<RegisterResponseDto> RegisterAsync(RegisterRequestDto dto)
        {
            // 1) check the fields, if something is wrong the API returns 400 with the error of each field
            await registerValidator.ValidateAndThrowAsync(dto);

            // 2) the email must not be used before
            var email = dto.Email.Trim().ToLowerInvariant();
            if (await users.GetByEmailAsync(email) is not null)
                throw new ConflictException("An account with this email already exists.");

            // 3) the server decides the role, the user cannot choose it
            var role = await users.GetRoleByNameAsync(RoleNames.Driver)
                ?? throw new NotFoundException("Driver role not found.");

            // 4) save the user with the hashed password, not the real one
            var user = new User
            {
                RoleId = role.Id,
                Role = role,
                FullName = dto.FullName.Trim(),
                Email = email,
                PhoneNumber = string.Empty, 
                PasswordHash = hasher.Hash(dto.Password),
                IsActive = true,
                MustChangePassword = false 
            };

            await users.AddAsync(user);
            await users.SaveChangesAsync();

            return new RegisterResponseDto(user.Id, user.FullName, user.Email, role.Name);
        }

        public async Task<CreateAccountResponseDto> CreateAccountAsync(CreateAccountRequestDto dto)
        {
            await createAccountValidator.ValidateAndThrowAsync(dto);

            var fullName = dto.FullName.Trim();
            var email = dto.Email.Trim().ToLowerInvariant();
            var phoneNumber = dto.PhoneNumber.Trim();

            if (await users.GetByEmailAsync(email) is not null)
                throw new ConflictException("A user with this email already exists.");

            var roleName = dto.Role.Trim();
            var role = await users.GetRoleByNameAsync(roleName);
            if (role is null)
                throw new BusinessRuleException("Invalid role.");

            var user = new User
            {
                RoleId = role.Id,
                Role = role,
                FullName = fullName,
                Email = email,
                PhoneNumber = phoneNumber,
                PasswordHash = hasher.Hash(dto.TemporaryPassword),
                IsActive = true,
                MustChangePassword = true
            };

            await users.AddAsync(user);
            await users.SaveChangesAsync();

            return new CreateAccountResponseDto(
                user.Id,
                user.FullName,
                user.Email,
                user.PhoneNumber,
                role.Name,
                user.MustChangePassword);
        }

        // the user forgot the password and asks for a reset link
        public async Task ForgotPasswordAsync(ForgotPasswordRequestDto dto)
        {
            await forgotPasswordValidator.ValidateAndThrowAsync(dto);

            // no account with this email
            var user = await users.GetByEmailAsync(dto.Email);
            if (user is null || !user.IsActive) return;

            // a long random text that nobody can guess
            var token = RandomNumberGenerator.GetHexString(64);

            await resetTokens.AddAsync(new PasswordResetToken
            {
                UserId = user.Id,
                TokenHash = HashToken(token),
                ExpiresAt = DateTime.UtcNow.AddMinutes(15)
            });
            await resetTokens.SaveChangesAsync();

            _ = emailService.SendPasswordResetAsync(user.Email, user.FullName, token);
        }

        // the user opened the link and chose a new password
        public async Task ResetPasswordAsync(ResetPasswordRequestDto dto)
        {
            await resetPasswordValidator.ValidateAndThrowAsync(dto);

            // hash the token from the link and look for the same hash in the database
            var resetToken = await resetTokens.GetByHashAsync(HashToken(dto.Token));

            // not found, already used, or older than 15 minutes
            if (resetToken is null || resetToken.UsedAt is not null || resetToken.ExpiresAt <= DateTime.UtcNow)
                throw new BusinessRuleException("This reset link is invalid or has expired.");

            resetToken.User.PasswordHash = hasher.Hash(dto.Password);
            resetToken.User.MustChangePassword = false;
            resetToken.UsedAt = DateTime.UtcNow; // the link cannot be used again
            await resetTokens.SaveChangesAsync(); 
        }

        // SHA-256 always gives the same hash for the same token, so we can search by it
        private static string HashToken(string token)
            => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

        public async Task ChangePasswordAsync(int userId, ChangePasswordRequestDto dto)
        {
            await changePasswordValidator.ValidateAndThrowAsync(dto);

            var user = await users.GetByIdAsync(userId)
                ?? throw new NotFoundException("User not found.");

            if (!hasher.Verify(dto.CurrentPassword, user.PasswordHash))
                throw new BusinessRuleException("The current password is incorrect.");

            user.PasswordHash = hasher.Hash(dto.NewPassword);
            user.MustChangePassword = false;
            await users.SaveChangesAsync();
        }
    }
}