using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;

namespace TruckTrack.Core.Repository;

public interface IAuditLogRepository
{
    Task AddAsync(AuditLog auditLog, CancellationToken cancellationToken = default);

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
