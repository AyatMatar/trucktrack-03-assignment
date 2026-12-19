using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Service
{
    public interface IUserService
    {
        Task<List<UserResponseDto>> GetAllUsersAsync();

        Task<List<UserResponseDto>> SearchUsersAsync(string searchTerm);

        Task<UserResponseDto> ChangeUserRoleAsync(int userId, string newRole);

        Task<UserResponseDto> ChangeUserStatusAsync(int userId, bool isActive);
        Task<List<DriverResponseDto>> GetDriversAsync();
    }
}