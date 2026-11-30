using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Service;
using static TruckTrack.Core.DTOs.ZoneDto;

namespace TruckTrack.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = $"{RoleNames.Admin},{RoleNames.Dispatcher}")]// only dispatchers and admins manage trucks
    public class ZonesController(IZonesService zonesService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<List<ZoneResponseDto>>> GetAll([FromQuery] ZoneType? type)
        {
            if (type.HasValue)
            {
                var filtered = await zonesService.GetByTypeAsync(type.Value);
                return Ok(filtered);
            }

            var zones = await zonesService.GetAllZonesAsync();
            return Ok(zones);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<ZoneResponseDto>> GetById(int id)
        {
            var zone = await zonesService.GetByIdAsync(id);
            return Ok(zone);
        }

        [HttpGet("customer/{customerId:int}")]
        public async Task<ActionResult<List<ZoneResponseDto>>> GetByCustomerId(int customerId)
        {
            var zones = await zonesService.GetByCustomerIdAsync(customerId);
            return Ok(zones);
        }

        [HttpPost]
        public async Task<ActionResult<ZoneResponseDto>> Create( CreateZoneRequestDto dto)
        {
            var created = await zonesService.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id,  UpdateZoneRequestDto dto)
        {
            await zonesService.UpdateAsync(id, dto);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id)
        {
            await zonesService.DeleteAsync(id);
            return NoContent();
        }
    }
}