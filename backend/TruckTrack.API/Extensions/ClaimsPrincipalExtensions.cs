using System.Security.Claims;
using TruckTrack.Core.Exceptions;

namespace TruckTrack.API.Extensions
{
    public static class ClaimsPrincipalExtensions
    {
        // Reads the logged-in user's id from the JWT
        public static int GetUserId(this ClaimsPrincipal user)
        {
            var userIdClaim = user.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (!int.TryParse(userIdClaim, out var userId))
                throw new UnauthorizedException("Invalid authenticated user.");

            return userId;
        }
    }
}
