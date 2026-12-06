using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using TruckTrack.Core.Entities;

namespace TruckTrack.API.Hubs
{
    [Authorize(Roles = $"{RoleNames.Admin},{RoleNames.Dispatcher}")]
    public class LocationHub : Hub
    {
        public const string DispatchersGroup = "dispatchers";
        public const string LocationPingReceivedEvent = "LocationPingReceived";
        public const string AlertCreatedEvent = "AlertCreated";

        public override async Task OnConnectedAsync()
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, DispatchersGroup);
            await base.OnConnectedAsync();
        }
    }
}
