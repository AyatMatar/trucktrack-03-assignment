using TruckTrack.Core.Exceptions;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using FluentValidation;



namespace TruckTrack.API.Middleware
{
    public class GlobalExceptionHandler(
    IProblemDetailsService problemDetails,
    ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
    {
        public async ValueTask<bool> TryHandleAsync(
    HttpContext context, Exception exception, CancellationToken ct)
        {
            var (status, title) = exception switch
            {
                ValidationException => (400, "Validation failed"),
                InvalidFileException => (400, "Operation failed"),
                BusinessRuleException => (400, "Business rule violation"),
                NotFoundException => (404, "Resource not found"),
                ConflictException => (409, "Conflict"),
                //UnauthorizedException => (401, "Unauthorized"), FR 02 later unauthorized exception in CORE (or UnauthorizedException)
                _ => (500, "An unexpected error occurred")
            };
            if (status == 500) logger.LogError(exception, "Unhandled exception");
            context.Response.StatusCode = status;
            var problem = new ProblemDetails
            {
                Status = status,
                Title = title,
                Detail = exception is NotFoundException or ConflictException  or BusinessRuleException or InvalidFileException
                  ? exception.Message : null
            };
            if (exception is ValidationException ve)
                problem.Extensions["errors"] = ve.Errors.GroupBy(e => e.PropertyName)
                .ToDictionary(g => g.Key, g => g.Select(e => e.ErrorMessage).ToArray());
            return await problemDetails.TryWriteAsync(new() { HttpContext = context, ProblemDetails = problem });
        }
    }
}
