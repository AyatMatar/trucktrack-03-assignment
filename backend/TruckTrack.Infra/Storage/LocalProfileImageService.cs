
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Storage;

namespace TruckTrack.Infra.Storage
{
    public class LocalProfileImageService : IProfileImageService
    {
        private readonly string _folder = Path.Combine(Directory.GetCurrentDirectory(),"wwwroot","uploads","profiles");

        private static readonly string[] Allowed =[".jpg", ".jpeg", ".png", ".webp"];

        public async Task<string> SaveProfilePhotoAsync(Stream content,string fileName,long length)
        {
            if (length == 0 || length > 2 * 1024 * 1024)
                throw new BusinessRuleException("Image must be less than 2 MB.");

            var extension = Path.GetExtension(fileName).ToLowerInvariant();

            if (!Allowed.Contains(extension))
                throw new BusinessRuleException("Only JPG, JPEG, PNG and WEBP images are allowed.");

            Directory.CreateDirectory(_folder);

            var uniqueFileName = $"{Guid.NewGuid()}{extension}";

            var filePath = Path.Combine(_folder, uniqueFileName);

            await using var file = File.Create(filePath);

            await content.CopyToAsync(file);

            return $"/uploads/profiles/{uniqueFileName}";
        }
    }
}
