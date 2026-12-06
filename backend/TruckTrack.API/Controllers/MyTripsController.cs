using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using TruckTrack.API.Extensions;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Service;
using TruckTrack.Core.Storage;

namespace TruckTrack.API.Controllers
{
    [Route("api/my-trips")]
    [ApiController]
    [Authorize(Roles = RoleNames.Driver)]
    public class MyTripsController(ITripService tripService ,ITirpImageService1 images) : ControllerBase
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


        [HttpPost("{tripId:int}/stops/{zoneId:int}/pod")]
        public async Task<ActionResult<TripResponseDto>> RecordProofOfDelivery(int tripId, int zoneId, [FromBody] RecordProofOfDeliveryRequestDto request)

        {
            var driverIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? User.FindFirstValue("sub");

            if (!int.TryParse(driverIdClaim, out var driverId))
                return Unauthorized();

            var result = await tripService.RecordProofOfDeliveryAsync(driverId, tripId, zoneId, request);
            return Ok(result);
        }
        [HttpPost("pod-photo")]
        public async Task<ActionResult> UploadImages(IFormFile file)
        {

            await using var stream = file.OpenReadStream();
            var url = await images.SaveTripImageAsync(stream, file.FileName, file.Length);
            return Ok(new{ PodPhotoUrl = url});
        }
    }



}
