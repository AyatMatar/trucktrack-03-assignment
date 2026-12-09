namespace TruckTrack.Infra.Email;

public class EmailSettings
{
    public string Host { get; set; } = string.Empty;
    public int Port { get; set; }
    public string? Username { get; set; }
    public string? Password { get; set; }
    public string FromAddress { get; set; } = string.Empty;
    public string FromName { get; set; } = "TruckTrack";
    public string FrontendBaseUrl { get; set; } = "http://localhost:4200";
}