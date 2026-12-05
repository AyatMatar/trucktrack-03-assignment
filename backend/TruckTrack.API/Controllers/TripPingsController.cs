using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using TruckTrack.API.Extensions;
using TruckTrack.API.Hubs;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Controllers
{
    [Route("api/trips/{tripId:int}/pings")]
    [ApiController]
    [Authorize(Roles = RoleNames.Driver)]
    public class TripPingsController(
        ITripService tripService,
        IHubContext<LocationHub> locationHub) : ControllerBase
    {
        [HttpPost]
        public async Task<ActionResult<LocationPingDto>> Create(
            int tripId,
            CreateLocationPingRequestDto request,
            CancellationToken cancellationToken)
        {
            var ping = await tripService.RecordPingAsync(
                User.GetUserId(), tripId, request, cancellationToken);

            await locationHub.Clients
                .Group(LocationHub.DispatchersGroup)
                .SendAsync(LocationHub.LocationPingReceivedEvent, ping, cancellationToken);

            return Ok(ping);
        }
    }
}
