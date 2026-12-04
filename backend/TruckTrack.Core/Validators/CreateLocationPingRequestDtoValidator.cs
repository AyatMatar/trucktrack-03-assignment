using FluentValidation;
using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Validators;

public class CreateLocationPingRequestDtoValidator : AbstractValidator<CreateLocationPingRequestDto>
{
    public CreateLocationPingRequestDtoValidator()
    {
        RuleFor(dto => dto.Latitude)
            .InclusiveBetween(-90, 90);

        RuleFor(dto => dto.Longitude)
            .InclusiveBetween(-180, 180);

        RuleFor(dto => dto.SpeedKmh)
            .GreaterThanOrEqualTo(0);
    }
}
