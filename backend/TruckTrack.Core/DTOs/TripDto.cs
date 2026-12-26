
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
    int Sequence,
    DateTime? ArrivedAt,
    string? ReceiverName,
    string? PodPhotoUrl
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

public record TripListResponseDto(
    int Id,
    string Reference,
    int CustomerId,
    string CustomerName,
    int? DriverId,
    string? DriverName,
    int? TruckId,
    string? TruckPlateNumber,
    DateTime PlannedStart,
    DateTime ExpectedArrival,
    TripStatus Status
);

// assign a trip..
public record AssignTripRequestDto(int TruckId, int DriverId);
public record CancelTripRequestDto(string Reason);


public record TripStopDetailDto(
    int ZoneId,
    string ZoneName,
    ZoneType ZoneType,
    int Sequence,
    DateTime? ArrivedAt,
    string? ReceiverName,
    string? PodPhotoUrl,
    double Latitude,
    double Longitude

);

public record TripAlertDto(
       int Id,
    AlertType Type,
    string Message,
    double Latitude,
    double Longitude,
    AlertStatus Status,
    DateTime CreatedAt
    );


public record RoutePointDto(

 double Latitude,
    double Longitude,
    double SpeedKmh,
    DateTime RecordedAt
);

public record CreateLocationPingRequestDto(
    double Latitude,
    double Longitude,
    double SpeedKmh
);

public record LocationPingDto(
    int Id,
    int TripId,
    int TruckId,
    string TruckPlate,
    string DriverName,
    double Latitude,
    double Longitude,
    double SpeedKmh,
    DateTime RecordedAt
);



public record TripDetailsResponseDto(
    int Id,
    string Reference,
    int CustomerId,
    string CustomerName,
    string CustomerPhone,
    string CustomerEmail,
    DateTime PlannedStart,
    DateTime ExpectedArrival,
    DateTime? StartedAt,
    DateTime? DeliveredAt,
    DateTime? CompletedAt,
    TripStatus Status,
    string TrackingToken,
    string? CancelReason,
    int? TruckId,
    int? DriverId,
    List<TripStopDetailDto> Stops,
    List<TripAlertDto> Alerts,
    List<RoutePointDto> RouteTravelled
    );
public record RecordProofOfDeliveryRequestDto(
    string ReceiverName,
    string? PodPhotoUrl
   );



public record LiveMapTruckDto(
    int TripId,
    string TripReference,
    int? TruckId,
    string? TruckPlate,
    int? DriverId,
    string? DriverName,
    double? Latitude,
    double? Longitude,
    double? SpeedKmh,
    DateTime? LastUpdatedAt
);