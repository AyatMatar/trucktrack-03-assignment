using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Mappings
{
    public static class TruckMappings
    {
        public static TruckResponseDto ToDto(this Truck truck)
        {
            return new TruckResponseDto(
                truck.Id,
                truck.PlateNumber,
                truck.Model,
                truck.CapacityTons,
                truck.Status.ToString(),
                truck.PhotoUrl);
        }
        public static Truck ToEntity(this TruckRequestDto dto)
        {
            return new Truck
            {
                PlateNumber = dto.PlateNumber.Trim(),
                Model = dto.Model.Trim(),
                CapacityTons = dto.CapacityTons,
                Status = Enum.Parse<TruckStatus>(dto.Status, true),
                PhotoUrl = dto.PhotoUrl ?? string.Empty
            };
        }
    }

}