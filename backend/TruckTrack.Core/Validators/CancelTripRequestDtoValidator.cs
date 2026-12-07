using FluentValidation;
using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Validators;

public class CancelTripRequestDtoValidator : AbstractValidator<CancelTripRequestDto>
{
    public CancelTripRequestDtoValidator()
    {
        RuleFor(dto => dto.Reason).NotEmpty().MaximumLength(500);
    }
}