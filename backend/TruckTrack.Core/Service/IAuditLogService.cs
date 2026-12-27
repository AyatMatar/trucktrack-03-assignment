using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Service;

public interface IAuditLogService
{
    Task RecordAsync(CreateAuditLogDto dto, CancellationToken cancellationToken = default);

    Task<PageResult<AuditLogResponseDto>> GetPagedAsync(
        int page,
        int pageSize,
        int? userId,
        string? action,
        DateOnly? from,
        DateOnly? to,
        string? search,
        CancellationToken cancellationToken = default);
}
