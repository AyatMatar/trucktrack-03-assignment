
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Mappings
{
    public static class TripMapper
    {
        public static TripResponseDto ToDto(this Trip trip, List<(TripStop Stop, Zone Zone)> stops)
        {
            return new TripResponseDto
            (
                trip.Id,
                trip.Reference,
                trip.CustomerId,
                trip.CustomerName,
                trip.CustomerPhone,
                trip.CustomerEmail,
                trip.PlannedStart,
                trip.ExpectedArrival,
                trip.Status,
                stops.Select(s => s.ToDto()).ToList()
            );
        }

        public static TripStopResponseDto ToDto(this (TripStop Stop, Zone Zone) item)
        {
            return new TripStopResponseDto
            (
                item.Zone.Id,
                item.Zone.Name,
                item.Zone.Type,
                item.Stop.Sequence,
                item.Stop.ArrivedAt,
                item.Stop.ReceiverName,
                item.Stop.PodPhotoUrl
            );
        }

        public static TripDetailsResponseDto ToDetailsDto(
        this Trip trip,
        List<(TripStop Stop, Zone Zone)> stops,
        List<Alert> alerts,
        List<LocationPing> routePings)
        {
            return new TripDetailsResponseDto
            (
                trip.Id,
                trip.Reference,
                trip.CustomerId,
                trip.CustomerName,
                trip.CustomerPhone,
                trip.CustomerEmail,
                trip.PlannedStart,
                trip.ExpectedArrival,
                trip.StartedAt,
                trip.DeliveredAt,
                trip.CompletedAt,
                trip.Status,
                trip.TrackingToken,
                trip.CancelReason,
                trip.TruckId,
                trip.DriverId,
                stops.Select(s => s.ToDetailDto()).ToList(),
                alerts.Select(a => a.ToDto()).ToList(),
                routePings.Select(p => p.ToDto()).ToList()
            );
        }

        public static TripStopDetailDto ToDetailDto(this (TripStop Stop, Zone Zone) item)
        {
            return new TripStopDetailDto
            (
                item.Zone.Id,
                item.Zone.Name,
                item.Zone.Type,
                item.Stop.Sequence,
                item.Stop.ArrivedAt,
                item.Stop.ReceiverName,
                item.Stop.PodPhotoUrl,
                item.Zone.Latitude,
                item.Zone.Longitude
            );
        }
        public static TripAlertDto ToDto(this Alert alert)
        {
            return new TripAlertDto
            (
                alert.Id,
                alert.Type,
                alert.Message,
                alert.Latitude,
                alert.Longitude,
                alert.Status,
                alert.CreatedAt
            );
        }
        public static RoutePointDto ToDto(this LocationPing ping)
        {
            return new RoutePointDto
            (
                ping.Latitude,
                ping.Longitude,
                ping.SpeedKmh,
                ping.RecordedAt
            );
        }

    }


}
