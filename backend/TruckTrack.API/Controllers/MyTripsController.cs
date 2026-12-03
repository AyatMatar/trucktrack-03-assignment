using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.API.Extensions;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Controllers
{
    [Route("api/my-trips")]
    [ApiController]
    [Authorize(Roles = RoleNames.Driver)]
    public class MyTripsController(ITripService tripService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<PageResult<TripListResponseDto>>> GetMyTrips(
            [FromQuery] int page = 1,
            [FromQuery] int pagesize = 10,
            [FromQuery] TripStatus? status = null,
            CancellationToken cancellationToken = default)
        {
            page = Math.Max(page, 1);
            pagesize = Math.Clamp(pagesize, 1, 50);

            var trips = await tripService.GetMyTripsAsync(User.GetUserId(), page, pagesize, status, cancellationToken);
            return Ok(trips);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<TripResponseDto>> GetMyTrip(int id)
        {
            var trip = await tripService.GetMyTripByIdAsync(User.GetUserId(), id);
            return Ok(trip);
        }

        [HttpPost("{id:int}/start")]
        public async Task<ActionResult<TripResponseDto>> Start(int id)
        {
            var started = await tripService.StartAsync(User.GetUserId(), id);
            return Ok(started);
        }
    }
}
