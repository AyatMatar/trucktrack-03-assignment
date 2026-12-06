using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Helpers;
using TruckTrack.Core.Mappings;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service;

public class AlertService(
    IAlertRepository alertRepository,
    IZonesRepository zonesRepository) : IAlertService
{
    private const double SpeedLimitKmh = 90;
    private static readonly TimeSpan DuplicateWindow = TimeSpan.FromMinutes(5);
    private const int MessageMaxLength = 200;

    public async Task<List<LiveAlertDto>> CheckPingAsync(LocationPingDto ping)
    {
        var newAlerts = new List<Alert>();
        var since = ping.RecordedAt - DuplicateWindow;

        if (ping.SpeedKmh > SpeedLimitKmh && !await alertRepository.HasRecentOpenAlertAsync(ping.TripId, AlertType.Speeding, since))
        {
            newAlerts.Add(CreateAlert(ping, AlertType.Speeding, $"Truck {ping.TruckPlate} is driving at {ping.SpeedKmh:0} km/h (limit {SpeedLimitKmh:0} km/h)."));
        }

        var restrictedZones = await zonesRepository.GetByTypeAsync(ZoneType.Restricted);
        var enteredZone = restrictedZones.FirstOrDefault(zone =>
            GeoDistance.DistanceInMeters(ping.Latitude, ping.Longitude, zone.Latitude, zone.Longitude)
            <= zone.RadiusMeters);

        if (enteredZone is not null && !await alertRepository.HasRecentOpenAlertAsync(ping.TripId, AlertType.RestrictedZone, since))
        {
            newAlerts.Add(CreateAlert(ping, AlertType.RestrictedZone, $"Truck {ping.TruckPlate} entered the restricted zone '{enteredZone.Name}'."));
        }

        if (newAlerts.Count > 0)
            await alertRepository.AddRangeAsync(newAlerts);

        return newAlerts.Select(alert => alert.ToLiveDto(ping.TruckId, ping.TruckPlate)).ToList();
    }

    private static Alert CreateAlert(LocationPingDto ping, AlertType type, string message) => new()
    {
        TripId = ping.TripId,
        Type = type,
        Message = message.Length > MessageMaxLength ? message[..MessageMaxLength] : message,
        Latitude = ping.Latitude,
        Longitude = ping.Longitude,
        Status = AlertStatus.Open,
        CreatedAt = ping.RecordedAt
    };
}
