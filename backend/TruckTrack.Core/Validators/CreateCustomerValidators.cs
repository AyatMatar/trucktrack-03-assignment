using FluentValidation;
using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.DTOs;
using static TruckTrack.Core.DTOs.CustomerDto;

namespace TruckTrack.Core.Validators
{
    public  class CreateCustomerRequestDtoValidator : AbstractValidator<CreateCustomerRequestDto>
    {
        public CreateCustomerRequestDtoValidator()
        {
            RuleFor(x => x.Name)
            .NotEmpty().WithMessage("Customer name is required.")
            .MaximumLength(150).WithMessage("Customer name must not exceed 150 characters.");

        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Email is required.")
            .EmailAddress().WithMessage("Invalid email format.")
            .MaximumLength(150).WithMessage("Email must not exceed 150 characters.");

        RuleFor(x => x.Phone)
            .NotEmpty().WithMessage("Phone number is required.")
            .MaximumLength(25).WithMessage("Phone number must not exceed 25 characters.");
        }


        
    }
}
