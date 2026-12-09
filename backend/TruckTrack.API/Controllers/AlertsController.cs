using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.API.Extensions;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = $"{RoleNames.Admin},{RoleNames.Dispatcher}")]
    public class AlertsController(IAlertService alertService) : ControllerBase
    {
        [HttpPost("{id:int}/acknowledge")]
        public async Task<ActionResult> Acknowledge(int id)
        {
            await alertService.AcknowledgeAsync(id, User.GetUserId());
            return NoContent();
        }

        [HttpPost("{id:int}/resolve")]
        public async Task<ActionResult> Resolve(
            int id, ResolveAlertRequestDto dto)
        {
            await alertService.ResolveAsync(id, dto.ResolutionNote);
            return NoContent();
        }
        [HttpGet]
        public async Task<ActionResult<PageResult<AlertResponseDto>>> GetAll(
    [FromQuery] AlertStatus? status,
    [FromQuery] AlertType? type,
    [FromQuery] int? tripId,
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 20,
    CancellationToken cancellationToken = default)
        {
            var result = await alertService.GetAllAsync(page, pageSize, status, type, tripId, cancellationToken);
            return Ok(result);
        }
    }

}