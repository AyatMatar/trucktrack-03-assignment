namespace TruckTrack.Core.DTOs
{
    public record LoginRequestDto(string Email, string Password);

    public record LoginResponseDto(string Token, DateTime ExpiresAt, string Role, bool MustChangePassword);

    public record RegisterRequestDto(
        string FullName,
        string Email,
        string Password,
        string ConfirmPassword);

    // what we return after registering (never the password)
    public record RegisterResponseDto(int Id, string FullName, string Email, string Role);

    public record CreateAccountRequestDto(
        string FullName,
        string Email,
        string PhoneNumber,
        string Role,
        string TemporaryPassword);

    public record CreateAccountResponseDto(
        int Id,
        string FullName,
        string Email,
        string PhoneNumber,
        string Role,
        bool MustChangePassword);

    public record ForgotPasswordRequestDto(string Email);

    // Token comes from the link in the email
    public record ResetPasswordRequestDto(string Token, string Password, string ConfirmPassword);

    public record ChangePasswordRequestDto(string CurrentPassword, string NewPassword);
}