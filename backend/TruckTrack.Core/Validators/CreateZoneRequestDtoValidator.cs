using FluentValidation;
using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;
using static TruckTrack.Core.DTOs.ZoneDto;

namespace TruckTrack.Core.Validators
{
    public class CreateZoneRequestDtoValidator : AbstractValidator<CreateZoneRequestDto>
    {
        public CreateZoneRequestDtoValidator()
        {
            RuleFor(x => x.Name)
                .NotEmpty().WithMessage("Zone name is required.")
                .MaximumLength(150).WithMessage("Zone name must not exceed 150 characters.");

            RuleFor(x => x.Type)
                .IsInEnum().WithMessage("Invalid zone type.");

            RuleFor(x => x.Latitude)
                .InclusiveBetween(-90, 90).WithMessage("Latitude must be between -90 and 90.");

            RuleFor(x => x.Longitude)
                .InclusiveBetween(-180, 180).WithMessage("Longitude must be between -180 and 180.");

            RuleFor(x => x.RadiusMeters)
                .GreaterThan(0).WithMessage("Radius must be greater than 0 meters.");

            When(x => x.Type == ZoneType.Delivery, () =>
            {
                RuleFor(x => x.CustomerId)
                    .NotNull().WithMessage("CustomerId is required for Delivery zones.")
                    .GreaterThan(0).WithMessage("CustomerId must be a valid positive ID.");
            });

            When(x => x.Type != ZoneType.Delivery, () =>
            {
                RuleFor(x => x.CustomerId)
                    .Null().WithMessage("Warehouse and Restricted zones cannot belong to a customer.");
            });
        }
    }
}