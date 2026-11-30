using System;
using System.Collections.Generic;
using System.Text;

namespace TruckTrack.Core.DTOs
{
    // will use TruckRequestDto for both create and delete since they share same data.
    public record TruckRequestDto(string PlateNumber,string Model,decimal CapacityTons,string Status, string? PhotoUrl);
    public record TruckResponseDto(int Id,string PlateNumber,string Model,decimal CapacityTons,string Status,
        string PhotoUrl);
}
