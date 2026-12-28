using Microsoft.EntityFrameworkCore;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Repository;
using TruckTrack.Infra.Data;

namespace TruckTrack.Infra.Repository;

public class AuditLogRepository(AppDbContext db) : IAuditLogRepository
{
    public async Task AddAsync(AuditLog auditLog, CancellationToken cancellationToken = default)
    {
        await db.AuditLogs.AddAsync(auditLog, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
    }

    public async Task<PageResult<AuditLogResponseDto>> GetPagedAsync(
        int page,
        int pageSize,
        int? userId,
        string? action,
        DateOnly? from,
        DateOnly? to,
        string? search,
        CancellationToken cancellationToken = default)
    {
        var query = db.AuditLogs.AsNoTracking().AsQueryable();

        if (userId.HasValue)
            query = query.Where(a => a.UserId == userId.Value);

        if (!string.IsNullOrWhiteSpace(action))
        {
            var actionTerm = action.Trim().ToLower();
            query = query.Where(a => a.Action.ToLower().Contains(actionTerm));
        }

        if (from.HasValue)
        {
            var fromUtc = from.Value.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            query = query.Where(a => a.Timestamp >= fromUtc);
        }

        if (to.HasValue)
        {
            var toExclusive = to.Value.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            query = query.Where(a => a.Timestamp < toExclusive);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var searchTerm = search.Trim().ToLower();
            query = query.Where(a =>
                a.UserName.ToLower().Contains(searchTerm) ||
                a.UserRole.ToLower().Contains(searchTerm) ||
                a.Action.ToLower().Contains(searchTerm) ||
                a.Path.ToLower().Contains(searchTerm) ||
                (a.EntityName != null && a.EntityName.ToLower().Contains(searchTerm)) ||
                (a.EntityId != null && a.EntityId.ToLower().Contains(searchTerm)) ||
                (a.Details != null && a.Details.ToLower().Contains(searchTerm)));
        }

        var count = await query.CountAsync(cancellationToken);

        var items = await query
            .OrderByDescending(a => a.Timestamp)
            .ThenByDescending(a => a.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(a => new AuditLogResponseDto(
                a.Id,
                a.UserId,
                a.UserName,
                a.UserRole,
                a.Action,
                a.HttpMethod,
                a.Path,
                a.EntityName,
                a.EntityId,
                a.Details,
                a.StatusCode,
                a.IpAddress,
                a.Timestamp))
            .ToListAsync(cancellationToken);

        return new PageResult<AuditLogResponseDto>(items, page, pageSize, count);
    }
}
