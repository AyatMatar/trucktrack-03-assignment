using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Entities
{
    public class Trip
    {
        public int Id { get; set; }
        public string Reference { get; set; } = string.Empty;
        public int CustomerId { get; set; }
        public int? TruckId { get; set; }     // will need this after the truck is created..
        public int? DriverId { get; set; }    // will be needing this if the user was a driver
        public string CustomerName { get; set; } = string.Empty;
        public string CustomerPhone { get; set; } = string.Empty;
        public string CustomerEmail { get; set; } = string.Empty;
        public DateTime PlannedStart { get; set; }
        public DateTime ExpectedArrival { get; set; }
        public DateTime? StartedAt { get; set; }
        public DateTime? DeliveredAt { get; set; }
        public DateTime? CompletedAt { get; set; } // needed for other frs and section 5.1
        public TripStatus Status { get; set; } = TripStatus.Planned;
        public string TrackingToken { get; set; } = string.Empty;
        public string? CancelReason { get; set; }
    }
}