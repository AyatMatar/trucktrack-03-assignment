using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using static TruckTrack.Core.DTOs.ZoneDto;

namespace TruckTrack.Core.Mappings
{
    public static class ZoneMapper
    {
        public static ZoneResponseDto ToDto(this Zone zone)
        {
            return new ZoneResponseDto
            (
                zone.Id,
                zone.Name,
                zone.Type,
                zone.Latitude,
                zone.Longitude,
                zone.RadiusMeters,
                zone.Type == ZoneType.Delivery ? zone.CustomerId : null
            );
        }

        public static Zone ToEntity(this CreateZoneRequestDto dto)
        {
            return new Zone
            {
                Name = dto.Name,
                Type = dto.Type,
                Latitude = dto.Latitude,
                Longitude = dto.Longitude,
                RadiusMeters = dto.RadiusMeters,
                CustomerId = dto.Type == ZoneType.Delivery ? dto.CustomerId : null
            };
        }
    }
}