using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController(IAuthService authService) : ControllerBase
    {
        [AllowAnonymous]
        [HttpPost("login")]
        public async Task<ActionResult<LoginResponseDto>> Login(LoginRequestDto dto)
        {
            return Ok(await authService.LoginAsync(dto));
        }

        [Authorize(Roles = "Admin")]
        [HttpPost("accounts")]
        public async Task<ActionResult<CreateAccountResponseDto>> CreateAccount(CreateAccountRequestDto dto)
        {
            var account = await authService.CreateAccountAsync(dto);
            return StatusCode(StatusCodes.Status201Created, account);
        }

        [Authorize]
        [HttpPost("change-password")]
        public async Task<IActionResult> ChangePassword(ChangePasswordRequestDto dto)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdClaim, out var userId))
                throw new UnauthorizedException("Invalid authenticated user.");

            await authService.ChangePasswordAsync(userId, dto);
            return NoContent();
        }
    }
}