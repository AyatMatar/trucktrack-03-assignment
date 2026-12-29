using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = $"{RoleNames.Admin},{RoleNames.Dispatcher}")]
    public class TripsController(ITripService tripService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<PageResult<TripListResponseDto>>> GetAll(
            [FromQuery] int page = 1,
            [FromQuery] int pagesize = 10,
            [FromQuery] string? searchTerm = null,
            [FromQuery] TripStatus? status = null,
            [FromQuery] int? customerId = null,
            [FromQuery] int? driverId = null,
            [FromQuery] int? truckId = null,
            [FromQuery] DateOnly? fromDate = null,
            [FromQuery] DateOnly? toDate = null,
            [FromQuery] string? sortBy = null,
            [FromQuery] bool sortDescending = false,
            CancellationToken cancellationToken = default)
        {
            page = Math.Max(page, 1);
            pagesize = Math.Clamp(pagesize, 1, 50);
            return Ok(await tripService.GetAllAsync(
                page, pagesize, searchTerm, status, customerId, driverId, truckId,
                fromDate, toDate, sortBy, sortDescending, cancellationToken));
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<TripResponseDto>> GetById(int id)
        {
            var trip = await tripService.GetByIdAsync(id);
            return Ok(trip);
        }

        [HttpPost]
        public async Task<ActionResult<TripResponseDto>> Create(CreateTripRequestDto dto)
        {
            var created = await tripService.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpPut("{id:int}")]
        public async Task<ActionResult<TripResponseDto>> Update(int id, CreateTripRequestDto dto)
        {
            var updated = await tripService.UpdateAsync(id, dto);
            return Ok(updated);
        }

        [HttpPost("{id:int}/dispatch")]
      
        public async Task<ActionResult<TripResponseDto>> Dispatch(int id)
        {
            var dispatched = await tripService.DispatchAsync(id);
            return Ok(dispatched);
        }
        // I used patch because I'm not creating new trip only affecting truck id and driver id
        [HttpPatch]
        [Route("{id:int}/assign")]
        public async Task<ActionResult> AssignTrip(int id, AssignTripRequestDto dto)
        {
            await tripService.AssignAsync(id, dto);
            return NoContent();
        }

        [HttpGet("{id:int}/details")]
        public async Task<ActionResult<TripDetailsResponseDto>> GetDetails(int id)
        {
            var details = await tripService.GetDetailsByIdAsync(id);
            return Ok(details);
        }
        [HttpGet("{id:int}/replay")]
        public async Task<ActionResult<List<RoutePointDto>>> GetReplay(int id)
        {
            var points = await tripService.GetReplayAsync(id);
            return Ok(points);
        }
        [HttpPost]
        [Route("{id:int}/close")]
        public async Task<ActionResult> CloseTrip(int id)
        {
            await tripService.CloseAsync(id);
            return NoContent();
        }
        [HttpPost]
        [Route("{id:int}/cancel")]
        public async Task<ActionResult> CancelTrip(int id, CancelTripRequestDto dto)
        {
            await tripService.CancelAsync(id, dto);
            return NoContent();
        }
    }

}
