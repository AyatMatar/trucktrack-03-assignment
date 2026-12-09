using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Service;
using TruckTrack.Infra.Service;

namespace TruckTrack.API.Controllers
{
    [Route("api/live-map")]
    [ApiController]
    [Authorize(Roles = $"{RoleNames.Admin},{RoleNames.Dispatcher}")]

    public class LiveMapController(ITripService tripService, IAlertService alertService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<IReadOnlyList<LiveMapTruckDto>>> GetInTransitTrucks(
            CancellationToken cancellationToken)
        {
            var trucks = await tripService.GetInTransitLiveMapAsync(cancellationToken);
            return Ok(trucks);
        }

        // GET api/live/snapshot
        [HttpGet("/api/live/snapshot")]
        public async Task<ActionResult<LiveSnapshotDto>> GetSnapshot(
            CancellationToken cancellationToken)
        {
            var trucks = await tripService.GetInTransitLiveMapAsync(cancellationToken);
            var openAlerts = await alertService.GetOpenAlertsAsync(cancellationToken);

            return Ok(new LiveSnapshotDto(trucks, openAlerts));
        }
    }




}
