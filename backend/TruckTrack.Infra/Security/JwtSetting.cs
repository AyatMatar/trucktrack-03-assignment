namespace TruckTrack.Infra.Security
{
    public class JwtSetting
    {
        public string Key { get; set; } = string.Empty;
        public string Issuer { get; set; } = string.Empty;
        public string Audience { get; set; } = string.Empty;
        public double ExpiresInHours { get; set; }
        // after setting the props here from the appsettings, will do the config in program.cs
    }
}
