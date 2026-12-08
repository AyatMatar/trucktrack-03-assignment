using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Mappings;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service;

public class TrackingService(ITripRepository tripRepository) : ITrackingService
{
    private static readonly TimeSpan LinkLifetimeAfterCompleted = TimeSpan.FromHours(24);
    private const string NotFoundMessage = "Tracking link not found or expired.";

    public async Task<PublicTrackingDto> GetByTokenAsync(string trackingToken)
    {
        var trip = await tripRepository.GetByTrackingTokenAsync(trackingToken) ?? throw new NotFoundException(NotFoundMessage);

        if (trip.Status == TripStatus.Completed && trip.CompletedAt is { } completedAt && DateTime.UtcNow >= completedAt + LinkLifetimeAfterCompleted)
        {
            throw new NotFoundException(NotFoundMessage);
        }

        var stops = await tripRepository.GetStopsWithZonesAsync(trip.Id);
        var lastPing = await tripRepository.GetLastPingAsync(trip.Id);

        return new PublicTrackingDto(trip.Status, trip.ExpectedArrival, stops.Select(s => s.Stop.ToPublicStopDto(s.Zone)).ToList(), lastPing?.ToLastPositionDto());
    }
}
