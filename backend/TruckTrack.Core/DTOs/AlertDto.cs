using TruckTrack.Core.Enums;

namespace TruckTrack.Core.DTOs;

public record LiveAlertDto(
    int Id,
    int TripId,
    int TruckId,
    string TruckPlate,
    AlertType Type,
    string Message,
    double Latitude,
    double Longitude,
    AlertStatus Status,
    DateTime CreatedAt
);

public record ResolveAlertRequestDto(string? ResolutionNote);
public record LiveSnapshotDto(
    IReadOnlyList<LiveMapTruckDto> Trucks,
    IReadOnlyList<LiveAlertDto> OpenAlerts);

public record AlertResponseDto(
    int Id, int TripId, string TripReference, string? TruckPlate,
    AlertType Type, string Message, double Latitude, double Longitude,
    AlertStatus Status, DateTime CreatedAt,
    string? HandledByName, string? ResolutionNote);