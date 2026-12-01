using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Service;
using TruckTrack.Core.Storage;

namespace TruckTrack.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = $"{RoleNames.Dispatcher},{RoleNames.Admin}")] // only dispatchers and admins manage trucks
    public class TrucksController(ITruckService truckService, ITruckImageService images) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<PageResult<TruckResponseDto>>> GetAll(
            [FromQuery] int page = 1,
            [FromQuery] int pagesize = 10,
            [FromQuery] string? searchTerm = null,
            [FromQuery] TruckStatus? status = null,
            [FromQuery] string? sortBy = null,
            [FromQuery] bool sortDescending = false)
        {
            page = Math.Max(page, 1);
            pagesize = Math.Clamp(pagesize, 1, 50);
            return Ok(await truckService.GetAllAsync(page, pagesize, searchTerm, status, sortBy, sortDescending));
        }
        [HttpGet]
        [Route("{id:int}")]
        public async Task<ActionResult<TruckResponseDto>> GetById(int id)
        {
            return Ok(await truckService.GetByIdAsync(id));
        }
        [HttpPost]
        public async Task<ActionResult<TruckResponseDto>> Create(TruckRequestDto dto)
        {
            var createdTruck = await truckService.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = createdTruck.Id }, createdTruck);
        }
        [HttpPut]
        [Route("{id:int}")]
        public async Task<ActionResult> UpdateTruck(int id, TruckRequestDto dto)
        {
            await truckService.UpdateTruckAsync(id, dto);
            return NoContent();
        }
        [HttpDelete]
        [Route("{id:int}")]
        public async Task<ActionResult> DeleteTruck(int id)
        {
            await truckService.DeleteTruckAsync(id);
            return NoContent();
        }
        [HttpPost]
        [Route("upload-image")]
        public async Task<ActionResult> UploadImage(IFormFile file)
        {
            await using var stream = file.OpenReadStream(); // open the file
            var url = await images.SaveTruckImageAsync(stream, file.FileName, file.Length);
            return Ok(new { imageUrl = url });
        }
    }
}