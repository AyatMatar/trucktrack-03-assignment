namespace TruckTrack.Core.DTOs;

public record CreateAuditLogDto(
    int? UserId,
    string UserName,
    string UserRole,
    string Action,
    string HttpMethod,
    string Path,
    string? EntityName,
    string? EntityId,
    string? Details,
    int StatusCode,
    string? IpAddress
);

public record AuditLogResponseDto(
    int Id,
    int? UserId,
    string UserName,
    string UserRole,
    string Action,
    string HttpMethod,
    string Path,
    string? EntityName,
    string? EntityId,
    string? Details,
    int StatusCode,
    string? IpAddress,
    DateTime Timestamp
);
