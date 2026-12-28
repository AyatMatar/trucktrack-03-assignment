using System.Security.Claims;
using System.Text;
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

    private static readonly HashSet<string> AuditedActions = new(StringComparer.OrdinalIgnoreCase)
    {
        "Trips.Create", "Trips.Assign", "Trips.Cancel",
        "Alerts.Resolve",
        "Users.ChangeRole", "Users.Deactivate",
        "Customers.Create", "Customers.Update", "Customers.Delete",
        "Zones.Create", "Zones.Update", "Zones.Delete"
    };

    public async Task InvokeAsync(HttpContext context, IAuditLogService auditLogService)
    {
        if (IsUserStatusRequest(context))
            context.Request.EnableBuffering();

        await next(context);

        if (!ShouldAudit(context))
            return;

        try
        {
            var descriptor = context.GetEndpoint()?.Metadata.GetMetadata<ControllerActionDescriptor>();
            if (descriptor is null)
                return;

            var action = await ResolveAuditActionAsync(context, descriptor);

            if (action is null || !AuditedActions.Contains(action))
                return;

            var userIdClaim = context.User.FindFirstValue(ClaimTypes.NameIdentifier);
            var userId = int.TryParse(userIdClaim, out var parsedUserId) ? parsedUserId : (int?)null;

            var userName = context.User.FindFirstValue(ClaimTypes.Name)
                ?? context.User.FindFirstValue(ClaimTypes.Email)
                ?? "Unknown";
            var userRole = context.User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

            var entityId = GetEntityId(context);
            var details = BuildDetails(action, entityId);

            await auditLogService.RecordAsync(new CreateAuditLogDto(
                userId,
                userName,
                userRole,
                action,
                context.Request.Method.ToUpperInvariant(),
                context.Request.Path.Value ?? string.Empty,
                descriptor.ControllerName,
                entityId,
                details,
                context.Response.StatusCode,
                context.Connection.RemoteIpAddress?.ToString()));
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Failed to write audit log for {Method} {Path}.",
                context.Request.Method, context.Request.Path);
        }
    }

    private static async Task<string?> ResolveAuditActionAsync(
        HttpContext context,
        ControllerActionDescriptor descriptor)
    {
        var actionKey = $"{descriptor.ControllerName}.{descriptor.ActionName}";

        var mappedAction = actionKey switch
        {
            "Trips.AssignTrip" => "Trips.Assign",
            "Trips.CancelTrip" => "Trips.Cancel",
            "Users.ChangeUserRole" => "Users.ChangeRole",
            "Users.ChangeUserStatus" => "Users.ChangeUserStatus",
            _ => actionKey
        };

        if (mappedAction == "Users.ChangeUserStatus")
        {
            var isActive = await ReadIsActiveAsync(context);
            return isActive == false ? "Users.Deactivate" : null;
        }

        return mappedAction;
    }

    private static bool IsUserStatusRequest(HttpContext context)
        => HttpMethods.IsPut(context.Request.Method)
           && context.Request.Path.StartsWithSegments("/api/Users")
           && context.Request.Path.Value?.EndsWith("/status", StringComparison.OrdinalIgnoreCase) == true;

    private static async Task<bool?> ReadIsActiveAsync(HttpContext context)
    {
        if (!context.Request.Body.CanSeek)
            return null;

        context.Request.Body.Position = 0;

        using var reader = new StreamReader(
            context.Request.Body,
            Encoding.UTF8,
            detectEncodingFromByteOrderMarks: false,
            leaveOpen: true);

        var body = await reader.ReadToEndAsync();
        context.Request.Body.Position = 0;

        return bool.TryParse(body.Trim(), out var isActive) ? isActive : null;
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

    private static string? BuildDetails(string action, string? entityId)
    {
        var description = action switch
        {
            "Trips.Create" => "Created trip",
            "Trips.Assign" => "Assigned trip",
            "Trips.Cancel" => "Cancelled trip",
            "Alerts.Resolve" => "Resolved alert",
            "Users.ChangeRole" => "Changed user role",
            "Users.Deactivate" => "Deactivated user",
            "Customers.Create" => "Created customer",
            "Customers.Update" => "Updated customer",
            "Customers.Delete" => "Deleted customer",
            "Zones.Create" => "Created zone",
            "Zones.Update" => "Updated zone",
            "Zones.Delete" => "Deleted zone",
            _ => null
        };

        if (description is null)
            return null;

        return string.IsNullOrWhiteSpace(entityId)
            ? description
            : $"{description} #{entityId}";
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
