using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TruckTrack.API.Extensions;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Service;

namespace TruckTrack.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize] // all user with token can see the notifications they get.
    public class NotificationsController(INotificationService notificationService) : ControllerBase
    {
        [HttpGet]
        public async Task<ActionResult<List<NotificationResponseDto>>> GetMine(
            [FromQuery] bool unreadOnly = false, [FromQuery] int take = 20)
        {
            return Ok(await notificationService.GetMineAsync(User.GetUserId(), unreadOnly, take));
        }
        [HttpGet("unread-count")]
        public async Task<ActionResult<int>> GetUnreadCount()
        {
            return Ok(await notificationService.GetUnreadCountAsync(User.GetUserId()));
        }
        [HttpPost("{id:int}/read")]
        public async Task<ActionResult> MarkAsRead(int id)
        {
            await notificationService.MarkAsReadAsync(id, User.GetUserId());
            return NoContent();
        }
    }
}