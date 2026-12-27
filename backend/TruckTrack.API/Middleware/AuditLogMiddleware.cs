using System.Security.Claims;
using Microsoft.AspNetCore.Mvc.Controllers;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Middleware;

public class AuditLogMiddleware(RequestDelegate next, ILogger<AuditLogMiddleware> logger)
{
    private static readonly HashSet<string> MutatingMethods = new(StringComparer.OrdinalIgnoreCase)
    {
        HttpMethods.Post,
        HttpMethods.Put,
        HttpMethods.Patch,
        HttpMethods.Delete
    };

    public async Task InvokeAsync(HttpContext context, IAuditLogService auditLogService)
    {
        await next(context);

        if (!ShouldAudit(context))
            return;

        try
        {
            var descriptor = context.GetEndpoint()?.Metadata.GetMetadata<ControllerActionDescriptor>();
            var controllerName = descriptor?.ControllerName ?? "Api";
            var actionName = descriptor?.ActionName ?? context.Request.Method;
            var action = $"{controllerName}.{actionName}";

            var userIdClaim = context.User.FindFirstValue(ClaimTypes.NameIdentifier);
            var userId = int.TryParse(userIdClaim, out var parsedUserId) ? parsedUserId : (int?)null;

            var userName = context.User.FindFirstValue(ClaimTypes.Name)
                ?? context.User.FindFirstValue(ClaimTypes.Email)
                ?? "Unknown";
            var userRole = context.User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

            var entityId = GetEntityId(context);

            await auditLogService.RecordAsync(new CreateAuditLogDto(
                userId,
                userName,
                userRole,
                action,
                context.Request.Method.ToUpperInvariant(),
                context.Request.Path.Value ?? string.Empty,
                controllerName,
                entityId,
                context.Response.StatusCode,
                context.Connection.RemoteIpAddress?.ToString()));
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Failed to write audit log for {Method} {Path}.",
                context.Request.Method, context.Request.Path);
        }
    }

    private static bool ShouldAudit(HttpContext context)
    {
        if (!MutatingMethods.Contains(context.Request.Method))
            return false;

        if (!context.Request.Path.StartsWithSegments("/api"))
            return false;

        if (context.User.Identity?.IsAuthenticated != true)
            return false;

        return context.Response.StatusCode is >= 200 and < 300;
    }

    private static string? GetEntityId(HttpContext context)
    {
        var routeValues = context.Request.RouteValues;

        if (routeValues.TryGetValue("id", out var id) && id is not null)
            return id.ToString();

        foreach (var (key, value) in routeValues)
        {
            if (value is not null && key.EndsWith("id", StringComparison.OrdinalIgnoreCase))
                return value.ToString();
        }

        return null;
    }
}
