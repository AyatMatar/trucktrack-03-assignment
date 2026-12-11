using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Controllers
{
    [Route("api/reports")]
    [ApiController]
    [Authorize(Roles = $"{RoleNames.Admin},{RoleNames.Dispatcher}")]
    public class ReportsController(ITripReportService reportService) : ControllerBase
    {
        [HttpGet("trips")]
        public async Task<IActionResult> ExportTrips(
            [FromQuery] TripReportRequestDto request,
            CancellationToken cancellationToken)
        {
            var file = await reportService.ExportTripsAsync(request, cancellationToken);
            return File(file.Content, file.ContentType, file.FileName);
        }
    }
}
