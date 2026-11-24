using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Entities
{
    public class Truck
    {

        public int Id { get; set; }
        public int PlateNumber { get; set; }
        public string Model { get; set; }
        public decimal CapacityTons  { get; set; }
        public TruckStatus Status { get; set; }
        public string PhotoUrl { get; set; } = string.Empty;



    }
}
