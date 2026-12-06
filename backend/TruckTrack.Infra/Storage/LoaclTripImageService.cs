using System;
using System.Collections.Generic;
using System.Runtime.CompilerServices;
using System.Text;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Storage;

namespace TruckTrack.Infra.Storage
{
    public class LoaclTripImageService:ITirpImageService1
    {

        private readonly string _folder = Path.Combine(Directory.GetCurrentDirectory(), "wwwroot", "images", "trips");
        private static readonly string[] Allowed=[".jpg", ".jpeg", ".png", ".webp"];

       public async Task<string> SaveTripImageAsync(Stream content, string fileName, long length)
        {

            if (length == 0 || length > 2 * 1024 * 1024)
                throw new BusinessRuleException("Image must be less than 2 MB.");
            var ext = Path.GetExtension(fileName).ToLowerInvariant();

            if (!Allowed.Contains(ext))
                throw new BusinessRuleException("Only JPG, JPEG, PNG and WEBP images are allowed.");
            Directory.CreateDirectory(_folder);

            var Name = $"{Guid.NewGuid()}{ext}";

            await using var file = File.Create(Path.Combine(_folder, Name));

            await content.CopyToAsync(file);
            return "/images/trips/" + Name;
        }
        public void DeleteTripImage(string? PodPhotoUrl)
        {
            if (string.IsNullOrEmpty(PodPhotoUrl))
                 {
                return; 
            }
              
            
            else
            {
                var path = Path.Combine(_folder, Path.GetFileName(PodPhotoUrl));
                if (File.Exists(path))
                    File.Delete(path);
            }
            
        }

    }
}
