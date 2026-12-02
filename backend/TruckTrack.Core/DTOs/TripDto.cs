
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.DTOs;

public record CreateTripRequestDto(
    string Reference,
    int CustomerId,
    string? CustomerName,
    string? CustomerPhone,
    string? CustomerEmail,
    DateTime PlannedStart,
    DateTime ExpectedArrival,
    List<int> ZoneIds
);

public record TripStopResponseDto(
    int ZoneId,
    string ZoneName,
    ZoneType ZoneType,
    int Sequence
);

public record TripResponseDto(
    int Id,
    string Reference,
    int CustomerId,
    string CustomerName,
    string CustomerPhone,
    string CustomerEmail,
    DateTime PlannedStart,
    DateTime ExpectedArrival,
    TripStatus Status,
    List<TripStopResponseDto> Stops
);
// assign a trip..
public record AssignTripRequestDto(int TruckId, int DriverId);
