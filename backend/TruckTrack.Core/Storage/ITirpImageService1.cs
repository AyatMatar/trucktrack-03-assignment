using System;
using System.Collections.Generic;
using System.Text;

namespace TruckTrack.Core.Storage
{
    public interface ITirpImageService1
    {
        Task<string> SaveTripImageAsync(Stream content, string fileName, long length);
        void DeleteTripImage( string? PodPhotoUrl);

    }
}
