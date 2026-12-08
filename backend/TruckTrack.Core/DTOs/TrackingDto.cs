using TruckTrack.Core.Enums;

namespace TruckTrack.Core.DTOs;

public record PublicTrackingDto(
    TripStatus Status,
    DateTime ExpectedArrival,
    List<PublicTrackingStopDto> Stops,
    LastPositionDto? LastPosition
);

public record PublicTrackingStopDto(
    int Sequence,
    string Name,
    double Latitude,
    double Longitude,
    DateTime? ArrivedAt
);

public record LastPositionDto(
    double Latitude,
    double Longitude,
    DateTime RecordedAt
);
