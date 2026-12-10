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
    public class DashboardController(IDashboardService dashboardService)
        : ControllerBase
    {
        [HttpGet("kpis")]
        public async Task<ActionResult<DashboardResponseDto>> GetKpis()
        {
            return Ok(await dashboardService.GetKpisAsync());
        }
    }
}