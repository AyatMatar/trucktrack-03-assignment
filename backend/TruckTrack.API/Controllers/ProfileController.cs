
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Service;
using TruckTrack.Core.Storage;

namespace TruckTrack.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ProfileController(IProfileService profileService,IProfileImageService profileImageService) : ControllerBase
    {
        private int GetCurrentUserId()
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (!int.TryParse(userIdClaim, out var userId))
                throw new UnauthorizedException("Invalid authenticated user.");

            return userId;
        }

        [HttpGet("me")]
        public async Task<ActionResult<ProfileResponseDto>> GetMyProfile()
        {
            var userId = GetCurrentUserId();

            return Ok(await profileService.GetMyProfileAsync(userId));
        }

        [HttpPut("me")]
        public async Task<ActionResult<ProfileResponseDto>> UpdateMyProfile(
            UpdateProfileRequestDto dto)
        {
            var userId = GetCurrentUserId();

            return Ok(await profileService.UpdateMyProfileAsync(userId, dto));
        }

        [HttpPost("me/photo")]
        public async Task<IActionResult> UploadProfilePhoto(IFormFile photo)
        {
            if (photo == null || photo.Length == 0)
                return BadRequest("Please select a photo.");

            var userId = GetCurrentUserId();

            await using var stream = photo.OpenReadStream();

            var photoUrl = await profileImageService.SaveProfilePhotoAsync(stream,photo.FileName,photo.Length);

            await profileService.UpdateProfilePhotoAsync(userId, photoUrl);

            return Ok(new { photoUrl });
        }
    }
}
