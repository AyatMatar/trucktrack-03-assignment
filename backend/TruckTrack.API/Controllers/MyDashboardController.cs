using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.API.Extensions;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Service;
using TruckTrack.Infra.Service;

namespace TruckTrack.API.Controllers
{
    [Route("api/my/dashboard")]
    [ApiController]
    [Authorize(Roles = RoleNames.Driver)]

    public class MyDashboardController(IDashboardService dashboardService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<DriverDashboardResponseDto>> Get()
        {
            var result = await dashboardService.GetDriverDashboardAsync(User.GetUserId());
            return Ok(result);
        }
    }
}
    