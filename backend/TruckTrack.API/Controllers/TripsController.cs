using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = $"{RoleNames.Admin},{RoleNames.Dispatcher}")]
    public class TripsController(ITripService tripService) : ControllerBase
    {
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
    }

}
