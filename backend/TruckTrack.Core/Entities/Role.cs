namespace TruckTrack.Core.Entities
{
    public class Role
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
    }
    public static class RoleNames
    {
        public const string Admin = "Admin", Dispatcher = "Dispatcher", Driver = "Driver";
    }
}