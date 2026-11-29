namespace TruckTrack.Core.DTOs
{
    public record UserResponseDto(
        int Id,
        string FullName,
        string Email,
        string PhoneNumber,
        string Role,
        bool IsActive
    );
}