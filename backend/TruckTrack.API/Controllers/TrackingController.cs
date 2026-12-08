using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Controllers
{
    [Route("api/tracking")]
    [ApiController]
    [AllowAnonymous]
    public class TrackingController(ITrackingService trackingService) : ControllerBase
    {
        [HttpGet("{token}")]
        public async Task<ActionResult<PublicTrackingDto>> GetByToken(string token)
        {
            return Ok(await trackingService.GetByTokenAsync(token));
        }
    }
}
