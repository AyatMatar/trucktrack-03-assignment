using TruckTrack.Core.DTOs;

namespace TruckTrack.Core.Service;

public interface ITripReportService
{
    Task<ReportFileDto> ExportTripsAsync(TripReportRequestDto request, CancellationToken cancellationToken);
}
