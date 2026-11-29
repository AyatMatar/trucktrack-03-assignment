using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = RoleNames.Admin)]
    public class UsersController(IUserService userService) : ControllerBase
    {
        // Get all users
        [HttpGet]
        public async Task<ActionResult<List<UserResponseDto>>> GetAllUsers()
        {
            return Ok(await userService.GetAllUsersAsync());
        }

        // Search users
        [HttpGet("search")]
        public async Task<ActionResult<List<UserResponseDto>>> SearchUsers(
            [FromQuery] string searchTerm)
        {
            return Ok(await userService.SearchUsersAsync(searchTerm));
        }

        // Change user role
        [HttpPut("{userId}/role")]
        public async Task<ActionResult<UserResponseDto>> ChangeUserRole(
            int userId,
            [FromBody] string newRole)
        {
            return Ok(await userService.ChangeUserRoleAsync(userId, newRole));
        }

        // Activate or deactivate user
        [HttpPut("{userId}/status")]
        public async Task<ActionResult<UserResponseDto>> ChangeUserStatus(
            int userId,
            [FromBody] bool isActive)
        {
            return Ok(await userService.ChangeUserStatusAsync(userId, isActive));
        }
    }
}