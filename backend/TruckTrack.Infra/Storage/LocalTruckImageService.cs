using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Storage;

namespace TruckTrack.Infra.Storage
{
    public class LocalTruckImageService : ITruckImageService
    {
        // path combine attaches the remaining path to wwwroot and images
        private readonly string _folder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "images", "trucks");
        private static readonly string[] Allowed = [".jpg", ".png", ".jpeg", ".webp"];
        public async Task<string> SaveTruckImageAsync(Stream content, string fileName, long length)
        {
            if (length == 0 || length > 2 * 1024 * 1024) // empty or bigger than 2 MB
                throw new InvalidFileException("Image must be less than 2 MB");

            // check the extension
            var ext = Path.GetExtension(fileName).ToLower();
            if (!Allowed.Contains(ext))
                throw new InvalidFileException("Only .jpg .png .jpeg .webp extensions are allowed");

            Directory.CreateDirectory(_folder); // create the folder if it's not there

            // never use the name the user sends, make our own
            var name = $"{Guid.NewGuid()}{ext}";
            await using var file = File.Create(Path.Combine(_folder, name)); // the using closes the file when we're done
            await content.CopyToAsync(file); // copy the photo we got

            return "images/trucks/" + name;
        }
    }
}