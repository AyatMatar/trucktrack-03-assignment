using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Helpers;
using TruckTrack.Core.Mappings;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;
using TruckTrack.Core.Exceptions;

namespace TruckTrack.Infra.Service;

public class AlertService(
    IAlertRepository alertRepository,
    IZonesRepository zonesRepository, INotificationService notificationService) : IAlertService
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

        foreach (var alert in newAlerts)
            await notificationService.NotifyDispatchersAsync(
                $"New alert: {alert.Type}",
                alert.Message,
                "/alerts");

        return newAlerts.Select(alert => alert.ToLiveDto(ping.TruckId, ping.TruckPlate)).ToList();
    }

    public async Task AcknowledgeAsync(int id, int userId)
    {
        var alert = await alertRepository.GetByIdAsync(id)
            ?? throw new NotFoundException("Alert not found.");

        if (alert.Status != AlertStatus.Open)
            throw new BusinessRuleException(
                "Only open alerts can be acknowledged.");

        alert.Status = AlertStatus.Acknowledged;
        alert.HandledById = userId;

        await alertRepository.SaveChangesAsync();
    }

    public async Task ResolveAsync(int id, string? resolutionNote)
    {
        var alert = await alertRepository.GetByIdAsync(id)
            ?? throw new NotFoundException("Alert not found.");

        if (alert.Status != AlertStatus.Acknowledged)
            throw new BusinessRuleException(
                "Only acknowledged alerts can be resolved.");

        if (string.IsNullOrWhiteSpace(resolutionNote))
            throw new BusinessRuleException(
                "Resolution note is required.");

        if (resolutionNote.Length > 500)
            throw new BusinessRuleException(
                "Resolution note cannot exceed 500 characters.");

        alert.Status = AlertStatus.Resolved;
        alert.ResolutionNote = resolutionNote.Trim();

        await alertRepository.SaveChangesAsync();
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
    public Task<PageResult<AlertResponseDto>> GetAllAsync(
    int page, int pageSize, AlertStatus? status, AlertType? type, int? tripId,
    CancellationToken cancellationToken)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 100);
        return alertRepository.GetPagedAsync(page, pageSize, status, type, tripId, cancellationToken);
    }

    public Task<List<LiveAlertDto>> GetOpenAlertsAsync(CancellationToken cancellationToken)
        => alertRepository.GetOpenAsync(cancellationToken);
}
