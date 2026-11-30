namespace TruckTrack.Core.Storage
{
    public interface ITruckImageService
    {
        Task<string> SaveTruckImageAsync(Stream content, string fileName, long length);
        
    }
}