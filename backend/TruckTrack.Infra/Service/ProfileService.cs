
using FluentValidation;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service
{
    public class ProfileService(
        IUserRepository users,
        IValidator<UpdateProfileRequestDto> validator) : IProfileService
    {
        public async Task<ProfileResponseDto> GetMyProfileAsync(int userId)
        {
            var user = await users.GetByIdAsync(userId)
                ?? throw new NotFoundException("User not found.");

            return new ProfileResponseDto(
                user.Id,
                user.FullName,
                user.Email,
                user.PhoneNumber,
                user.PhotoUrl,
                user.Role.Name,
                user.LicenceNumber,
                user.LicenceExpiry
            );
        }

        public async Task<ProfileResponseDto> UpdateMyProfileAsync(
            int userId,
            UpdateProfileRequestDto dto)
        {
            // Validate common profile fields
            await validator.ValidateAndThrowAsync(dto);

            var user = await users.GetByIdAsync(userId)
                ?? throw new NotFoundException("User not found.");

            var email = dto.Email.Trim().ToLowerInvariant();

            var existingUser = await users.GetByEmailAsync(email);

            if (existingUser is not null && existingUser.Id != userId)
                throw new ConflictException(
                    "A user with this email already exists.");

            // Driver-specific validation
            if (user.Role.Name == RoleNames.Driver)
            {
                if (string.IsNullOrWhiteSpace(dto.LicenceNumber))
                    throw new BusinessRuleException(
                        "Licence number is required for drivers.");

                if (dto.LicenceExpiry is null)
                    throw new BusinessRuleException(
                        "Licence expiry date is required for drivers.");

                var licenceNumber = dto.LicenceNumber.Trim();
                if (await users.LicenceNumberExistsAsync(licenceNumber, userId))
                    throw new ConflictException("This licence number is already used by another driver.");
                user.LicenceNumber = licenceNumber;

                user.LicenceExpiry = dto.LicenceExpiry.Value.Date;
            }

            user.FullName = dto.FullName.Trim();
            user.Email = email;
            user.PhoneNumber = dto.PhoneNumber.Trim();

            await users.SaveChangesAsync();

            return new ProfileResponseDto(
                user.Id,
                user.FullName,
                user.Email,
                user.PhoneNumber,
                user.PhotoUrl,
                user.Role.Name,
                user.LicenceNumber,
                user.LicenceExpiry
            );
        }

        public async Task UpdateProfilePhotoAsync(int userId, string photoUrl)
        {
            var user = await users.GetByIdAsync(userId)
                ?? throw new NotFoundException("User not found.");

            user.PhotoUrl = photoUrl;

            await users.SaveChangesAsync();
        }
    }
}
