using FluentValidation;
using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Validators;

public class AssignTripRequestDtoValidator : AbstractValidator<AssignTripRequestDto>
{
    public AssignTripRequestDtoValidator()
    {
        RuleFor(dto => dto.TruckId)
            .GreaterThan(0).WithMessage("A valid truck is required.");

        RuleFor(dto => dto.DriverId)
            .GreaterThan(0).WithMessage("A valid driver is required.");
    }
}