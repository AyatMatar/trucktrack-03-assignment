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
    public class ZonesController(IZonesService zonesService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<PageResult<ZoneResponseDto>>> GetAll(
            [FromQuery] int page = 1,
            [FromQuery] int pagesize = 10,
            [FromQuery] string? searchTerm = null,
            [FromQuery] ZoneType? type = null,
            [FromQuery] int? customerId = null,
            [FromQuery] string? sortBy = null,
            [FromQuery] bool sortDescending = false)
        {
            page = Math.Max(page, 1);
            pagesize = Math.Clamp(pagesize, 1, 50);
            var zones = await zonesService.GetAllZonesAsync(
                page, pagesize, searchTerm, type, customerId, sortBy, sortDescending);
            return Ok(zones);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<ZoneResponseDto>> GetById(int id)
        {
            var zone = await zonesService.GetByIdAsync(id);
            return Ok(zone);
        }

        [HttpGet("customer/{customerId:int}")]
        public async Task<ActionResult<PageResult<ZoneResponseDto>>> GetByCustomerId(
            int customerId,
            [FromQuery] int page = 1,
            [FromQuery] int pagesize = 10,
            [FromQuery] string? searchTerm = null,
            [FromQuery] ZoneType? type = null,
            [FromQuery] string? sortBy = null,
            [FromQuery] bool sortDescending = false)
        {
            page = Math.Max(page, 1);
            pagesize = Math.Clamp(pagesize, 1, 50);
            var zones = await zonesService.GetByCustomerIdAsync(
                customerId, page, pagesize, searchTerm, type, sortBy, sortDescending);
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