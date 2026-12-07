using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.API.Extensions;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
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
    }
}