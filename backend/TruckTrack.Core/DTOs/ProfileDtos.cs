namespace TruckTrack.Core.DTOs
{
    public record ProfileResponseDto(
        int Id,
        string FullName,
        string Email,
        string PhoneNumber,
        string? PhotoUrl,
        string Role,
        string? LicenceNumber,
        DateTime? LicenceExpiry
    );

    public record UpdateProfileRequestDto(
        string FullName,
        string Email,
        string PhoneNumber,
        string? LicenceNumber,
        DateTime? LicenceExpiry
    );
}