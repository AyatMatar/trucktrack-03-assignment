using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Service;

public interface IAlertService
{
    Task<List<LiveAlertDto>> CheckPingAsync(LocationPingDto ping);
}
