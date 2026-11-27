namespace TruckTrack.Core.DTOs
{
    public record LoginRequestDto(string Email, string Password);

    public record LoginResponseDto(string Token, DateTime ExpiresAt, string Role, bool MustChangePassword);
}