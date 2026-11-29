using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Service
{
    public interface IProfileService
    {
        Task<ProfileResponseDto> GetMyProfileAsync(int userId);

        Task<ProfileResponseDto> UpdateMyProfileAsync(int userId,UpdateProfileRequestDto dto);

        Task UpdateProfilePhotoAsync(int userId, string photoUrl);
    }
}