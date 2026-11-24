using System;
using System.Collections.Generic;
using System.Text;

namespace TruckTrack.Core.Entities
{
    public class LocationPing
    {

        public int Id { get; set; }
        public int TripId { get; set; }
        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public double SpeedKmh { get; set; }
        public DateTime RecordedAt { get; set; }= DateTime.UtcNow;


    }
}
