using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = $"{RoleNames.Admin},{RoleNames.Dispatcher}")]
    public class DriversController(IUserService userService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<List<DriverResponseDto>>> GetDrivers()
        {
            return Ok(await userService.GetDriversAsync());
        }
    }
}