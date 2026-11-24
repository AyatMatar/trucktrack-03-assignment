using System;
using System.Collections.Generic;
using System.Text;

namespace TruckTrack.Core.Entities
{
    // new entity forming junction table between zone and trip
    public class TripStop
    {
        public int TripId { get; set; }
        public int ZoneId { get; set; } // this and above prop forming the key for from the pdf 
        public int Sequence { get; set; }          // the order of the stop in the trip
        public DateTime? ArrivedAt { get; set; }   // when the driver in the the radius
        public string? ReceiverName { get; set; }  // The POD
        public string? PodPhotoUrl { get; set; }   
    }
}
