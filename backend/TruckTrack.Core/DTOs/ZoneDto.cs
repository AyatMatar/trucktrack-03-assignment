using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.DTOs
{
    
        public class ZoneDto
        {
            public record ZoneResponseDto(
                int Id,
                string Name,
                ZoneType Type,
                double Latitude,
                double Longitude,
                double RadiusMeters,
                int? CustomerId
            );

            public record CreateZoneRequestDto(
                string Name,
                ZoneType Type,
                double Latitude,
                double Longitude,
                double RadiusMeters,
                int? CustomerId
            );

            public record UpdateZoneRequestDto(
                string Name,
                ZoneType Type,
                double Latitude,
                double Longitude,
                double RadiusMeters,
                int? CustomerId
            );
        }
    }

