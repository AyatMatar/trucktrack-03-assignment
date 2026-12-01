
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
                item.Stop.Sequence
            );
        }
    }
}
