using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Service;

public interface IDashboardService
{
    Task<DashboardResponseDto> GetKpisAsync();
    Task<DriverDashboardResponseDto> GetDriverDashboardAsync(int driverId);
}