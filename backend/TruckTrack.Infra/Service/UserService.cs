using TruckTrack.Core.DTOs;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service
{
    public class UserService(IUserRepository users) : IUserService
    {
        public async Task<List<UserResponseDto>> GetAllUsersAsync()
        {
            var allUsers = await users.GetAllUsersAsync();

            return allUsers.Select(user => new UserResponseDto(
                user.Id,
                user.FullName,
                user.Email,
                user.PhoneNumber,
                user.Role.Name,
                user.IsActive
            )).ToList();
        }

        public async Task<List<UserResponseDto>> SearchUsersAsync(string searchTerm)
        {
            if (string.IsNullOrWhiteSpace(searchTerm))
                return await GetAllUsersAsync();

            var foundUsers = await users.SearchUsersAsync(searchTerm);

            return foundUsers.Select(user => new UserResponseDto(
                user.Id,
                user.FullName,
                user.Email,
                user.PhoneNumber,
                user.Role.Name,
                user.IsActive
            )).ToList();
        }

        public async Task<UserResponseDto> ChangeUserRoleAsync(int userId, string newRole)
        {
            var user = await users.GetByIdAsync(userId)
                ?? throw new NotFoundException("User not found.");

            if (string.IsNullOrWhiteSpace(newRole))
                throw new BusinessRuleException("Role is required.");

            var role = await users.GetRoleByNameAsync(newRole);

            if (role is null)
                throw new BusinessRuleException("Invalid role.");

            user.RoleId = role.Id;
            user.Role = role;

            await users.SaveChangesAsync();

            return new UserResponseDto(
                user.Id,
                user.FullName,
                user.Email,
                user.PhoneNumber,
                role.Name,
                user.IsActive
            );
        }

        public async Task<UserResponseDto> ChangeUserStatusAsync(int userId, bool isActive)
        {
            var user = await users.GetByIdAsync(userId)
                ?? throw new NotFoundException("User not found.");

            user.IsActive = isActive;

            await users.SaveChangesAsync();

            return new UserResponseDto(
                user.Id,
                user.FullName,
                user.Email,
                user.PhoneNumber,
                user.Role.Name,
                user.IsActive
            );
        }
        public async Task<List<DriverResponseDto>> GetDriversAsync()
        {
           var drivers = await users.GetDriversAsync();

           return drivers.Select(driver => new DriverResponseDto(
              driver.Id,
              driver.FullName,
              driver.IsActive
           )).ToList();
        }
    }
}