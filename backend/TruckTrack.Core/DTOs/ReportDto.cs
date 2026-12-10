using TruckTrack.Core.Enums;

namespace TruckTrack.Core.DTOs;

public record TripReportRequestDto(
    DateOnly? From,
    DateOnly? To,
    ReportFormat? Format
);

public record TripReportRowDto(
    string Reference,
    string Customer,
    string? Truck,
    string? Driver,
    DateTime PlannedStart,
    DateTime ExpectedArrival,
    DateTime? StartedAt,
    DateTime? DeliveredAt,
    double DistanceKm,
    int AlertCount,
    TripStatus Status
);

public record ReportFileDto(
    byte[] Content,
    string ContentType,
    string FileName
);
