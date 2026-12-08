using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Mappings;

public static class TrackingMapper
{
    public static PublicTrackingStopDto ToPublicStopDto(this TripStop stop, Zone zone) =>
        new(stop.Sequence, zone.Name, zone.Latitude, zone.Longitude, stop.ArrivedAt);

    public static LastPositionDto ToLastPositionDto(this LocationPing ping) =>
        new(ping.Latitude, ping.Longitude, ping.RecordedAt);
}
