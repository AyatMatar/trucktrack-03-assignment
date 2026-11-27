namespace TruckTrack.Core.Security
{
    public interface IPasswordHasher
    {
        string Hash(string password);
        bool Verify(string password, string passwordHash); // to check the passwords are the same
    }
}