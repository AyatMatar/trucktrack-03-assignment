using FluentValidation;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Validators;

public class TruckRequestDtoValidator : AbstractValidator<TruckRequestDto>
{
    public TruckRequestDtoValidator()
    {
        RuleFor(dto => dto.PlateNumber)
            .NotEmpty().WithMessage("Plate number is required.")
            .MaximumLength(20).WithMessage("Plate number cannot exceed 20 characters.");

        RuleFor(dto => dto.Model)
            .NotEmpty().WithMessage("Model is required.")
            .MaximumLength(100).WithMessage("Model cannot exceed 100 characters.");

        RuleFor(dto => dto.CapacityTons)
            .GreaterThan(0).WithMessage("Capacity must be greater than 0.");

        RuleFor(dto => dto.Status)
            .Must(status => Enum.GetNames<TruckStatus>() // check the status from the enums and check the if letters small or capital
                .Contains(status, StringComparer.OrdinalIgnoreCase))
            .WithMessage("Status must be Available, OnTrip or Maintenance.");
        RuleFor(dto => dto.PhotoUrl)
            .MaximumLength(500).WithMessage("Photo URL cannot exceed 500 characters.");
    }
}