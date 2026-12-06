using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Mappings
{
    public static class AlertMapper
    {
        public static LiveAlertDto ToLiveDto(this Alert alert, int truckId, string truckPlate)
        {
            return new LiveAlertDto
            (
                alert.Id,
                alert.TripId,
                truckId,
                truckPlate,
                alert.Type,
                alert.Message,
                alert.Latitude,
                alert.Longitude,
                alert.Status,
                alert.CreatedAt
            );
        }
    }
}
