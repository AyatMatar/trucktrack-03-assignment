using FluentValidation;
using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Validators;

public class TripReportRequestDtoValidator : AbstractValidator<TripReportRequestDto>
{
    public TripReportRequestDtoValidator()
    {
        RuleFor(dto => dto.From)
            .NotNull().WithMessage("From date is required.");

        RuleFor(dto => dto.To)
            .NotNull().WithMessage("To date is required.")
            .LessThan(DateOnly.MaxValue).WithMessage("To date is not valid.");

        RuleFor(dto => dto)
            .Must(dto => dto.From <= dto.To)
            .When(dto => dto.From.HasValue && dto.To.HasValue)
            .WithMessage("From date must be on or before To date.");

        RuleFor(dto => dto.Format)
            .NotNull().WithMessage("Format is required (Excel or Pdf).");
    }
}
