using FluentValidation;
using System.Security.Cryptography;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Helpers;
using TruckTrack.Core.Mappings;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service;

public class TripService(
    ITripRepository tripRepository,
    ICustomerRepository customerRepository,
    ITruckRepository truckRepository,
    IZonesRepository zonesRepository,
    IUserRepository userRepository,
    INotificationService notificationService,
    IEmailService emailService,
    IValidator<AssignTripRequestDto> assignValidator,
    IValidator<CreateTripRequestDto> createValidator,
    IValidator<CreateLocationPingRequestDto> locationPingValidator,
    IValidator<CancelTripRequestDto> cancelValidator) : ITripService
{
    public async Task<PageResult<TripListResponseDto>> GetAllAsync(
        int page, int pageSize, string? searchTerm, TripStatus? status,
        int? customerId, int? driverId, int? truckId, DateOnly? fromDate,
        DateOnly? toDate, string? sortBy, bool sortDescending, CancellationToken cancellationToken)
    {
        return await tripRepository.GetAllAsync(
            page, pageSize, searchTerm, status, customerId, driverId, truckId,
            fromDate, toDate, sortBy, sortDescending, cancellationToken);
    }

    public async Task<TripResponseDto> CreateAsync(CreateTripRequestDto dto)
    {
        await createValidator.ValidateAndThrowAsync(dto);

        var reference = dto.Reference.Trim();
        if (await tripRepository.ReferenceExistsAsync(reference))
            throw new ConflictException($"A trip with reference '{reference}' already exists.");

        var customer = await customerRepository.GetByIdAsync(dto.CustomerId)
            ?? throw new NotFoundException($"Customer with id {dto.CustomerId} was not found.");

        if (!customer.IsActive)
            throw new BusinessRuleException("An inactive customer cannot be chosen for a new trip.");

        var zones = await zonesRepository.GetByIdsAsync(dto.ZoneIds);
        var missingIds = dto.ZoneIds.Except(zones.Select(z => z.Id)).ToList();
        if (missingIds.Count > 0)
            throw new NotFoundException($"Zone(s) not found: {string.Join(", ", missingIds)}.");

        ValidateStops(zones, customer.Id);

        
        var trip = new Trip
        {
            Reference = reference,
            CustomerId = customer.Id,
            CustomerName = PickValue(dto.CustomerName, customer.Name),
            CustomerPhone = PickValue(dto.CustomerPhone, customer.Phone),
            CustomerEmail = PickValue(dto.CustomerEmail, customer.Email),
            PlannedStart = ToUtc(dto.PlannedStart),
            ExpectedArrival = ToUtc(dto.ExpectedArrival),
            Status = TripStatus.Planned,
            TrackingToken = GenerateTrackingToken()
        };

        var stops = dto.ZoneIds.Select((zoneId, index) => new TripStop { ZoneId = zoneId, Sequence = index + 1 }).ToList();

        await tripRepository.CreateWithStopsAsync(trip, stops);

        var zoneById = zones.ToDictionary(z => z.Id);
        return trip.ToDto(stops.Select(s => (s, zoneById[s.ZoneId])).ToList());
    }

    public async Task<TripResponseDto> UpdateAsync(int id, CreateTripRequestDto dto)
    {
        await createValidator.ValidateAndThrowAsync(dto);

        var trip = await tripRepository.GetByIdForUpdateAsync(id)
            ?? throw new NotFoundException($"Trip with id {id} was not found.");

        if (trip.Status != TripStatus.Planned && trip.Status != TripStatus.Dispatched)
            throw new BusinessRuleException("Only planned or dispatched trips can be edited.");

        var reference = dto.Reference.Trim();
        if (reference != trip.Reference && await tripRepository.ReferenceExistsAsync(reference))
            throw new ConflictException($"A trip with reference '{reference}' already exists.");

        var customer = await customerRepository.GetByIdAsync(dto.CustomerId)
            ?? throw new NotFoundException($"Customer with id {dto.CustomerId} was not found.");

        if (customer.Id != trip.CustomerId && !customer.IsActive)
            throw new BusinessRuleException("An inactive customer cannot be chosen for a trip.");

        var zones = await zonesRepository.GetByIdsAsync(dto.ZoneIds);
        var missingIds = dto.ZoneIds.Except(zones.Select(z => z.Id)).ToList();
        if (missingIds.Count > 0)
            throw new NotFoundException($"Zone(s) not found: {string.Join(", ", missingIds)}.");

        ValidateStops(zones, customer.Id);

        trip.Reference = reference;
        trip.CustomerId = customer.Id;
        trip.CustomerName = PickValue(dto.CustomerName, customer.Name);
        trip.CustomerPhone = PickValue(dto.CustomerPhone, customer.Phone);
        trip.CustomerEmail = PickValue(dto.CustomerEmail, customer.Email);
        trip.PlannedStart = ToUtc(dto.PlannedStart);
        trip.ExpectedArrival = ToUtc(dto.ExpectedArrival);

        var stops = dto.ZoneIds.Select((zoneId, index) => new TripStop { ZoneId = zoneId, Sequence = index + 1 }).ToList();

        Notification? notification = null;
        if (trip.DriverId.HasValue)
        {
            notification = new Notification
            {
                UserId = trip.DriverId.Value,
                Title = "Trip updated",
                Message = $"Trip {trip.Reference} has been updated.",
                Link = $"/trips/{trip.Id}",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            };
        }

        await tripRepository.UpdateWithStopsAsync(trip, stops, notification);

        var zoneById = zones.ToDictionary(z => z.Id);
        return trip.ToDto(stops.Select(s => (s, zoneById[s.ZoneId])).ToList());
    }

    public async Task<TripResponseDto> GetByIdAsync(int id)
    {
        var trip = await tripRepository.GetByIdAsync(id)
            ?? throw new NotFoundException($"Trip with id {id} was not found.");

        var stops = await tripRepository.GetStopsWithZonesAsync(id);
        return trip.ToDto(stops);
    }


    private static void ValidateStops(List<Zone> zones, int customerId)
    {
        var restricted = zones.Where(z => z.Type == ZoneType.Restricted).ToList();
        if (restricted.Count > 0)
            throw new BusinessRuleException($"Restricted zones cannot be stops: {string.Join(", ", restricted.Select(z => z.Name))}.");

        var otherCustomer = zones.Where(z => z.Type == ZoneType.Delivery && z.CustomerId != customerId).ToList();
        if (otherCustomer.Count > 0)
            throw new BusinessRuleException($"Delivery stops must belong to the trip's customer: {string.Join(", ", otherCustomer.Select(z => z.Name))}.");

        if (!zones.Any(z => z.Type == ZoneType.Delivery))
            throw new BusinessRuleException("The trip needs at least one Delivery stop.");
    }

    private static string PickValue(string? tripValue, string customerValue) =>
        string.IsNullOrWhiteSpace(tripValue) ? customerValue : tripValue.Trim();

    private static DateTime ToUtc(DateTime value) => value.Kind switch
    {
        DateTimeKind.Utc => value,
        DateTimeKind.Local => value.ToUniversalTime(),
        _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
    };

    private static string GenerateTrackingToken() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();

   
    public async Task<TripResponseDto> DispatchAsync(int id)
    {
        var trip = await tripRepository.GetByIdForUpdateAsync(id)
            ?? throw new NotFoundException($"Trip with id {id} was not found.");

        if (trip.Status != TripStatus.Planned)
            throw new BusinessRuleException("Only planned trips can be dispatched.");

        if (!trip.TruckId.HasValue || !trip.DriverId.HasValue)
            throw new BusinessRuleException("A truck and a driver must be assigned before dispatching.");

        if (await tripRepository.TruckHasActiveTripAsync(trip.TruckId.Value))
            throw new ConflictException("This truck is already on a dispatched or in-transit trip.");

        if (await tripRepository.DriverHasActiveTripAsync(trip.DriverId.Value))
            throw new ConflictException("This driver is already on a dispatched or in-transit trip.");

        trip.Status = TripStatus.Dispatched;

        var notification = new Notification
        {
            UserId = trip.DriverId.Value,
            Title = "Trip dispatched",
            Message = $"Trip {trip.Reference} has been dispatched.",
            Link = $"/trips/{trip.Id}",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        };

        await tripRepository.SaveDispatchAsync(notification);

        var stops = await tripRepository.GetStopsWithZonesAsync(id);
        return trip.ToDto(stops);
    }

    // assign a trip..
    public async Task AssignAsync(int id, AssignTripRequestDto dto)
    {
        await assignValidator.ValidateAndThrowAsync(dto);

        var trip = await tripRepository.GetByIdAsync(id)
            ?? throw new NotFoundException($"Trip with id {id} was not found.");

        if (trip.Status != TripStatus.Planned)
            throw new BusinessRuleException("Only a Planned trip can be assigned a truck and a driver.");

        var truck = await truckRepository.GetByIdAsync(dto.TruckId)
            ?? throw new NotFoundException($"Truck with id {dto.TruckId} was not found.");

        if (truck.Status != TruckStatus.Available)
            throw new BusinessRuleException("Only an Available truck can be assigned to a trip.");

        var driver = await userRepository.GetByIdAsync(dto.DriverId)
            ?? throw new NotFoundException($"Driver with id {dto.DriverId} was not found.");

        if (driver.Role.Name != RoleNames.Driver)
            throw new BusinessRuleException("The selected user is not a driver.");

        if (!driver.IsActive)
            throw new BusinessRuleException("An inactive driver cannot be assigned to a trip.");

        if (await tripRepository.TruckHasActiveTripAsync(dto.TruckId))
            throw new ConflictException("This truck is already on a dispatched or in-transit trip.");

        if (await tripRepository.DriverHasActiveTripAsync(dto.DriverId))
            throw new ConflictException("This driver is already on a dispatched or in-transit trip.");

        var previousDriverId = trip.DriverId;
        trip.TruckId = dto.TruckId;
        trip.DriverId = dto.DriverId;

        // tell the drivers when the trip changes hands. Keeping the same driver sends nothing.
        var notifications = new List<Notification>();
        if (previousDriverId != dto.DriverId)
        {
            notifications.Add(new Notification
            {
                UserId = dto.DriverId,
                Title = "Trip assigned",
                Message = $"Trip {trip.Reference} has been assigned to you.",
                Link = $"/trips/{trip.Id}",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            });

            // the driver who had the trip before is told it is no longer theirs
            if (previousDriverId.HasValue)
            {
                notifications.Add(new Notification
                {
                    UserId = previousDriverId.Value,
                    Title = "Trip unassigned",
                    Message = $"Trip {trip.Reference} is no longer assigned to you.",
                    Link = null,
                    IsRead = false,
                    CreatedAt = DateTime.UtcNow
                });
            }
        }

        await tripRepository.SaveAssignAsync(trip, notifications);
    }

    public async Task<TripDetailsResponseDto> GetDetailsByIdAsync(int id)
    {
        var trip = await tripRepository.GetByIdAsync(id)
            ?? throw new NotFoundException($"Trip with id {id} was not found.");

        var stops = await tripRepository.GetStopsWithZonesAsync(id);
        var alerts = await tripRepository.GetAlertsByTripIdAsync(id);
        var routePings = await tripRepository.GetLocationPingsByTripIdAsync(id);

        return trip.ToDetailsDto(stops, alerts, routePings);
    }

    public async Task<List<RoutePointDto>> GetReplayAsync(int id)
{
    var trip = await tripRepository.GetByIdAsync(id)
        ?? throw new NotFoundException($"Trip with id {id} was not found.");

    if (trip.Status != TripStatus.Completed)
        throw new BusinessRuleException(
            "Trip replay is only available for completed trips.");

    var pings = await tripRepository.GetLocationPingsByTripIdAsync(id);

    var replayPoints = new List<RoutePointDto>();

    foreach (var ping in pings.OrderBy(p => p.RecordedAt).ThenBy(p => p.Id))
    {
        if (replayPoints.Count == 0 ||
            (ping.RecordedAt - replayPoints[^1].RecordedAt).TotalSeconds >= 10)
        {
            replayPoints.Add(ping.ToDto());
        }
    }

    return replayPoints;
}

    public async Task<PageResult<TripListResponseDto>> GetMyTripsAsync(int driverId, int page, int pageSize, TripStatus? status, CancellationToken cancellationToken)
    {
        return await tripRepository.GetAllAsync(
            page, pageSize, searchTerm: null, status, customerId: null, driverId, truckId: null,
            fromDate: null, toDate: null, sortBy: "plannedstart", sortDescending: true, cancellationToken);
    }

    public async Task<TripResponseDto> GetMyTripByIdAsync(int driverId, int tripId)
    {
        var trip = await tripRepository.GetByIdAsync(tripId);

        if (trip is null || trip.DriverId != driverId)
            throw new NotFoundException($"Trip with id {tripId} was not found.");

        var stops = await tripRepository.GetStopsWithZonesAsync(tripId);
        return trip.ToDto(stops);
    }

    public async Task<TripResponseDto> StartAsync(int driverId, int tripId)
    {
        var trip = await tripRepository.GetByIdForUpdateAsync(tripId);
        if (trip is null || trip.DriverId != driverId)
            throw new NotFoundException($"Trip with id {tripId} was not found.");

        if (trip.Status != TripStatus.Dispatched)
            throw new BusinessRuleException($"Only a Dispatched trip can be started. This trip is {trip.Status}.");

        if (!trip.TruckId.HasValue)
            throw new BusinessRuleException("This trip has no truck assigned.");

        var startedAt = DateTime.UtcNow;
        var started = await tripRepository.TryStartTripAsync(tripId, driverId, trip.TruckId.Value, startedAt);

        if (!started)
            throw new BusinessRuleException("This trip has already been started.");

        await notificationService.NotifyDispatchersAsync(
            "Trip started",
            $"Trip {trip.Reference} has started.",
            $"/trips/{trip.Id}");

        await emailService.SendTripStartedAsync(trip);

        trip.Status = TripStatus.InTransit;
        trip.StartedAt = startedAt;

        var stops = await tripRepository.GetStopsWithZonesAsync(tripId);
        return trip.ToDto(stops);
    }

    public async Task<LocationPingDto> RecordPingAsync(
        int driverId, int tripId, CreateLocationPingRequestDto request, CancellationToken cancellationToken)
    {
        await locationPingValidator.ValidateAndThrowAsync(request, cancellationToken);

        var trip = await tripRepository.GetByIdAsync(tripId);
        if (trip is null || trip.DriverId != driverId)
            throw new NotFoundException($"Trip with id {tripId} was not found.");

        if (trip.Status != TripStatus.InTransit)
            throw new BusinessRuleException("Location pings can only be recorded for an in-transit trip.");

        var truckId = trip.TruckId
            ?? throw new BusinessRuleException("This trip has no truck assigned.");
        var driver = await userRepository.GetByIdAsync(driverId)
            ?? throw new NotFoundException($"Driver with id {driverId} was not found.");
        var truck = await truckRepository.GetByIdAsync(truckId)
            ?? throw new NotFoundException($"Truck with id {truckId} was not found.");

        var ping = await tripRepository.AddLocationPingAsync(new LocationPing
        {
            TripId = tripId,
            Latitude = request.Latitude,
            Longitude = request.Longitude,
            SpeedKmh = request.SpeedKmh,
            RecordedAt = DateTime.UtcNow
        }, cancellationToken);

        var arrivedStops = (await tripRepository.GetStopsWithZonesAsync(tripId))
        .Where(s => s.Stop.ArrivedAt is null &&
        GeoDistance.DistanceInMeters(
            ping.Latitude, ping.Longitude, s.Zone.Latitude, s.Zone.Longitude) <= s.Zone.RadiusMeters)
        .ToList();

        await tripRepository.MarkStopsArrivedAsync(
            tripId, arrivedStops.Select(s => s.Stop.ZoneId).ToList(), ping.RecordedAt, cancellationToken);
        // for every stop -- send one notification.
        foreach (var arrived in arrivedStops)
            await notificationService.NotifyDispatchersAsync(
                "Stop arrived",
                $"Trip {trip.Reference}: truck arrived at {arrived.Zone.Name}.",
                $"/trips/{tripId}");

        return new LocationPingDto(
            ping.Id,
            ping.TripId,
            truck.Id,
            truck.PlateNumber,
            driver.FullName,
            ping.Latitude,
            ping.Longitude,
            ping.SpeedKmh,
            ping.RecordedAt);
    }
    public async Task<TripResponseDto> RecordProofOfDeliveryAsync(
     int driverId, int tripId, int zoneId, RecordProofOfDeliveryRequestDto request)
    {
        if (string.IsNullOrWhiteSpace(request.ReceiverName))
            throw new BusinessRuleException("Receiver name is required.");

        if (string.IsNullOrWhiteSpace(request.PodPhotoUrl))
            throw new BusinessRuleException("Proof of delivery photo URL is required.");

        var trip = await tripRepository.GetByIdForUpdateAsync(tripId);
        if (trip is null || trip.DriverId != driverId)
            throw new NotFoundException($"Trip with id {tripId} was not found.");

        if (trip.Status != TripStatus.InTransit)
            throw new BusinessRuleException("Proof of delivery can only be recorded for an in-transit trip.");

        var stopsWithZones = await tripRepository.GetStopsWithZonesAsync(tripId);
        var targetItem = stopsWithZones.FirstOrDefault(s => s.Stop.ZoneId == zoneId);

        if (targetItem.Stop is null)
            throw new NotFoundException($"Stop for zone {zoneId} was not found in trip {tripId}.");

        if (targetItem.Zone.Type != ZoneType.Delivery)
            throw new BusinessRuleException("Proof of delivery can only be recorded for Delivery stops.");

        var stop = await tripRepository.GetStopAsync(tripId, zoneId)
            ?? throw new NotFoundException($"Stop for zone {zoneId} was not found in trip {tripId}.");

        stop.ReceiverName = request.ReceiverName.Trim();
        stop.PodPhotoUrl = request.PodPhotoUrl.Trim();

        var updatedDeliveryStops = stopsWithZones
            .Where(s => s.Zone.Type == ZoneType.Delivery)
            .Select(s => s.Stop.ZoneId == zoneId ? stop : s.Stop)
            .ToList();

        var allDeliveriesHavePod = updatedDeliveryStops.Count > 0 &&
            updatedDeliveryStops.All(s =>
                !string.IsNullOrWhiteSpace(s.ReceiverName) &&
                !string.IsNullOrWhiteSpace(s.PodPhotoUrl));

        Trip? tripToUpdate = null;
        if (allDeliveriesHavePod)
        {
            trip.Status = TripStatus.Delivered;
            trip.DeliveredAt = DateTime.UtcNow;
            tripToUpdate = trip;
        }

        await tripRepository.SaveProofOfDeliveryAsync(stop, tripToUpdate);
        if (tripToUpdate is not null)
        {
            await notificationService.NotifyDispatchersAsync(
                "Trip delivered",
                $"Trip {trip.Reference} has been delivered.",
                $"/trips/{trip.Id}");

            // after sending the notification // send email it's now delivered
            await emailService.SendTripDeliveredAsync(trip);
        }

        var updatedStops = await tripRepository.GetStopsWithZonesAsync(tripId);
        return trip.ToDto(updatedStops);
    }
    // close trip
    public async Task CloseAsync(int id)
    {
        var trip = await tripRepository.GetByIdForUpdateAsync(id)
            ?? throw new NotFoundException($"Trip with id {id} was not found.");

        if (trip.Status != TripStatus.Delivered)
            throw new BusinessRuleException("Only delivered trips can be closed.");

        trip.Status = TripStatus.Completed;
        trip.CompletedAt = DateTime.UtcNow;

        if (trip.TruckId.HasValue)
        {
            var truck = await truckRepository.GetByIdAsync(trip.TruckId.Value);
            if (truck is not null && truck.Status == TruckStatus.OnTrip)
                truck.Status = TruckStatus.Available;
        }

        await tripRepository.SaveCloseAsync();
    }
    // cancel trip
    public async Task CancelAsync(int id, CancelTripRequestDto dto)
    {
        await cancelValidator.ValidateAndThrowAsync(dto);

        var trip = await tripRepository.GetByIdForUpdateAsync(id)
            ?? throw new NotFoundException($"Trip with id {id} was not found.");

        if (trip.Status != TripStatus.Planned && trip.Status != TripStatus.Dispatched)
            throw new BusinessRuleException("Only planned or dispatched trips can be cancelled.");

        trip.Status = TripStatus.Cancelled;
        trip.CancelReason = dto.Reason.Trim();

        Notification? notification = null;
        if (trip.DriverId.HasValue)
        {
            notification = new Notification
            {
                UserId = trip.DriverId.Value,
                Title = "Trip cancelled",
                Message = $"Trip {trip.Reference} has been cancelled.",
                Link = $"/trips/{trip.Id}",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            };
        }
        await tripRepository.SaveCancelAsync(notification);
    }
    public async Task<IReadOnlyList<LiveMapTruckDto>> GetInTransitLiveMapAsync(CancellationToken cancellationToken)
    {
        return await tripRepository.GetInTransitLiveMapAsync(cancellationToken);
    }

}
