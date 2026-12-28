using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service;

public class AuditLogService(IAuditLogRepository auditLogRepository) : IAuditLogService
{
    public async Task RecordAsync(CreateAuditLogDto dto, CancellationToken cancellationToken = default)
    {
        var log = new AuditLog
        {
            UserId = dto.UserId,
            UserName = Truncate(string.IsNullOrWhiteSpace(dto.UserName) ? "Unknown" : dto.UserName, 150),
            UserRole = Truncate(dto.UserRole, 32),
            Action = Truncate(dto.Action, 150),
            HttpMethod = Truncate(dto.HttpMethod, 16),
            Path = Truncate(dto.Path, 500),
            EntityName = TruncateNullable(dto.EntityName, 100),
            EntityId = TruncateNullable(dto.EntityId, 100),
            Details = TruncateNullable(dto.Details, 1000),
            StatusCode = dto.StatusCode,
            IpAddress = TruncateNullable(dto.IpAddress, 64),
            Timestamp = DateTime.UtcNow
        };

        await auditLogRepository.AddAsync(log, cancellationToken);
    }

    public Task<PageResult<AuditLogResponseDto>> GetPagedAsync(
        int page,
        int pageSize,
        int? userId,
        string? action,
        DateOnly? from,
        DateOnly? to,
        string? search,
        CancellationToken cancellationToken = default)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 100);

        return auditLogRepository.GetPagedAsync(
            page,
            pageSize,
            userId,
            action,
            from,
            to,
            search,
            cancellationToken);
    }

    private static string Truncate(string value, int maxLength)
    {
        var trimmed = value.Trim();
        return trimmed.Length <= maxLength ? trimmed : trimmed[..maxLength];
    }

    private static string? TruncateNullable(string? value, int maxLength)
        => string.IsNullOrWhiteSpace(value) ? null : Truncate(value, maxLength);
}
