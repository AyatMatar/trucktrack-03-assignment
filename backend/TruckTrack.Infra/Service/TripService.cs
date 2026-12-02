using FluentValidation;
using System.Security.Cryptography;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;
using TruckTrack.Core.Exceptions;
using TruckTrack.Core.Mappings;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service;

public class TripService(
    ITripRepository tripRepository,
    ICustomerRepository customerRepository,
    IZonesRepository zonesRepository,
    IValidator<CreateTripRequestDto> createValidator) : ITripService
{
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
}
