using FluentValidation;
using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Validators;

public class CreateTripRequestDtoValidator : AbstractValidator<CreateTripRequestDto>
{
    public CreateTripRequestDtoValidator()
    {
        RuleFor(dto => dto.Reference)
            .NotEmpty().WithMessage("Trip reference is required.")
            .MaximumLength(50).WithMessage("Trip reference cannot exceed 50 characters.");

        RuleFor(dto => dto.CustomerId)
            .GreaterThan(0).WithMessage("A valid customer is required.");

        When(dto => !string.IsNullOrWhiteSpace(dto.CustomerName), () =>
        {
            RuleFor(dto => dto.CustomerName)
                .MaximumLength(150).WithMessage("Customer name cannot exceed 150 characters.");
        });

        When(dto => !string.IsNullOrWhiteSpace(dto.CustomerPhone), () =>
        {
            RuleFor(dto => dto.CustomerPhone)
                .MaximumLength(30).WithMessage("Customer phone cannot exceed 30 characters.");
        });

        When(dto => !string.IsNullOrWhiteSpace(dto.CustomerEmail), () =>
        {
            RuleFor(dto => dto.CustomerEmail)
                .EmailAddress().WithMessage("Customer email is not valid.")
                .MaximumLength(256).WithMessage("Customer email cannot exceed 256 characters.");
        });

        RuleFor(dto => dto.PlannedStart)
            .NotEmpty().WithMessage("Planned start time is required.");

        RuleFor(dto => dto.ExpectedArrival)
            .NotEmpty().WithMessage("Expected arrival time is required.")
            .GreaterThan(dto => dto.PlannedStart).WithMessage("Expected arrival must be after the planned start.");

        RuleFor(dto => dto.ZoneIds)
            .NotEmpty().WithMessage("At least one stop is required.")
            .Must(ids => ids == null || ids.Distinct().Count() == ids.Count).WithMessage("The same zone cannot be added twice.");

        RuleForEach(dto => dto.ZoneIds)
            .GreaterThan(0).WithMessage("Each stop must be a valid zone.");
    }
}
