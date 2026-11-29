namespace TruckTrack.Core.Storage
{
    public interface IProfileImageService
    {
        Task<string> SaveProfilePhotoAsync(Stream content,string fileName,long length);
    }
}