using TruckTrack.Core.DTOs;
using TruckTrack.Core.Enums;

namespace TruckTrack.Core.Service;

public interface IReportFileGenerator
{
    ReportFormat Format { get; }

    ReportFileDto Generate(List<TripReportRowDto> rows, DateOnly from, DateOnly to);
}
