using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Service;

public interface ITrackingService
{
    Task<PublicTrackingDto> GetByTokenAsync(string trackingToken);
}
