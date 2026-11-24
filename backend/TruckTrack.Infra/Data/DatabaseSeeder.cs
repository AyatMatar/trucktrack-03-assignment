using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;

namespace TruckTrack.Infra.Data;

public static class DatabaseSeeder
{
    private const string DemoPassword = "Demo123!";

    public static async Task SeedAsync(AppDbContext dbContext, CancellationToken cancellationToken = default)
    {
        await dbContext.Database.EnsureCreatedAsync(cancellationToken);

        if (await dbContext.Users.AnyAsync(cancellationToken))
        {
            return;
        }

        var users = CreateUsers();
        var customers = CreateCustomers();
        var trucks = CreateTrucks();
        var zones = CreateZones();
        var trips = CreateTrips(users, customers, trucks);
        var stops = CreateTripStops(trips);
        var pings = CreateLocationPings(trips);
        var alerts = CreateAlerts(trips);
        var notifications = CreateNotifications(alerts);

        await using var transaction = await dbContext.Database.BeginTransactionAsync(cancellationToken);

        dbContext.Users.AddRange(users);
        dbContext.Customers.AddRange(customers);
        dbContext.Trucks.AddRange(trucks);
        dbContext.Zones.AddRange(zones);
        dbContext.Trips.AddRange(trips);
        dbContext.TripStops.AddRange(stops);
        dbContext.LocationPings.AddRange(pings);
        dbContext.Alerts.AddRange(alerts);
        dbContext.Notifications.AddRange(notifications);
        await dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    private static List<User> CreateUsers()
    {
        var users = new List<User>
        {
            CreateUser(1, 1, "Avery Admin", "admin@trucktrack.demo", "+1-555-0100"),
            CreateUser(2, 2, "Drew Dispatcher", "dispatcher1@trucktrack.demo", "+1-555-0101"),
            CreateUser(3, 2, "Sam Dispatcher", "dispatcher2@trucktrack.demo", "+1-555-0102")
        };

        for (var driver = 1; driver <= 6; driver++)
        {
            users.Add(CreateUser(
                driver + 3,
                3,
                $"Driver {driver}",
                $"driver{driver}@trucktrack.demo",
                $"+1-555-{1000 + driver}",
                $"DL-DEMO-{driver:000}",
                DateTime.UtcNow.Date.AddYears(2)));
        }

        return users;
    }

    private static User CreateUser(
        int id,
        int roleId,
        string fullName,
        string email,
        string phoneNumber,
        string? licenceNumber = null,
        DateTime? licenceExpiry = null) =>
        new()
        {
            Id = id,
            RoleId = roleId,
            FullName = fullName,
            Email = email,
            PhoneNumber = phoneNumber,
            PasswordHash = HashPassword(DemoPassword),
            LicenceNumber = licenceNumber,
            LicenceExpiry = licenceExpiry,
            IsActive = true,
            MustChangePassword = false
        };

    private static string HashPassword(string password)
    {
        const int iterations = 120_000;
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(
            Encoding.UTF8.GetBytes(password),
            salt,
            iterations,
            HashAlgorithmName.SHA256,
            32);

        return $"PBKDF2-SHA256${iterations}${Convert.ToBase64String(salt)}${Convert.ToBase64String(hash)}";
    }

    private static List<Customer> CreateCustomers() =>
    [
        new() { Id = 1, Name = "Northstar Foods", Phone = "+1-555-0201", Email = "receiving@northstar.demo" },
        new() { Id = 2, Name = "Cedar Supply", Phone = "+1-555-0202", Email = "logistics@cedar.demo" },
        new() { Id = 3, Name = "Metro Medical", Phone = "+1-555-0203", Email = "warehouse@metro.demo" },
        new() { Id = 4, Name = "Summit Retail", Phone = "+1-555-0204", Email = "dispatch@summit.demo" }
    ];

    private static List<Truck> CreateTrucks() =>
    [
        new() { Id = 1, PlateNumber = "DEMO-101", Model = "Volvo FH", CapacityTons = 18, Status = TruckStatus.Available },
        new() { Id = 2, PlateNumber = "DEMO-102", Model = "Mercedes Actros", CapacityTons = 20, Status = TruckStatus.OnTrip },
        new() { Id = 3, PlateNumber = "DEMO-103", Model = "MAN TGX", CapacityTons = 16, Status = TruckStatus.Available },
        new() { Id = 4, PlateNumber = "DEMO-104", Model = "Scania R450", CapacityTons = 22, Status = TruckStatus.OnTrip },
        new() { Id = 5, PlateNumber = "DEMO-105", Model = "DAF XF", CapacityTons = 19, Status = TruckStatus.Maintenance },
        new() { Id = 6, PlateNumber = "DEMO-106", Model = "Iveco S-Way", CapacityTons = 17, Status = TruckStatus.Available }
    ];

    private static List<Zone> CreateZones() =>
    [
        new() { Id = 1, CustomerId = 1, Name = "Northstar Delivery Hub", Type = ZoneType.Delivery, Latitude = 40.7128, Longitude = -74.0060, RadiusMeters = 250 },
        new() { Id = 2, CustomerId = 2, Name = "Cedar Receiving Dock", Type = ZoneType.Delivery, Latitude = 40.7306, Longitude = -73.9352, RadiusMeters = 250 },
        new() { Id = 3, CustomerId = 3, Name = "Metro Medical Depot", Type = ZoneType.Delivery, Latitude = 40.6782, Longitude = -73.9442, RadiusMeters = 200 },
        new() { Id = 4, CustomerId = 4, Name = "Summit Retail Center", Type = ZoneType.Delivery, Latitude = 40.6500, Longitude = -73.9496, RadiusMeters = 250 },
        new() { Id = 5, Name = "Central Distribution Warehouse", Type = ZoneType.Warehouse, Latitude = 40.7580, Longitude = -73.9855, RadiusMeters = 500 },
        new() { Id = 6, Name = "South Freight Warehouse", Type = ZoneType.Warehouse, Latitude = 40.6892, Longitude = -74.0445, RadiusMeters = 450 },
        new() { Id = 7, Name = "Airport Restricted Perimeter", Type = ZoneType.Restricted, Latitude = 40.6413, Longitude = -73.7781, RadiusMeters = 900 },
        new() { Id = 8, Name = "Port Restricted Area", Type = ZoneType.Restricted, Latitude = 40.6895, Longitude = -74.0170, RadiusMeters = 700 },
        new() { Id = 9, Name = "Construction Exclusion Zone", Type = ZoneType.Restricted, Latitude = 40.7210, Longitude = -73.9980, RadiusMeters = 400 },
        new() { Id = 10, Name = "Riverfront Restricted Zone", Type = ZoneType.Restricted, Latitude = 40.7000, Longitude = -73.9900, RadiusMeters = 350 }
    ];

    private static List<Trip> CreateTrips(
        IReadOnlyList<User> users,
        IReadOnlyList<Customer> customers,
        IReadOnlyList<Truck> trucks)
    {
        var now = DateTime.UtcNow;
        var trips = new List<Trip>(60);

        for (var index = 0; index < 60; index++)
        {
            var status = (TripStatus)(index % Enum.GetValues<TripStatus>().Length);
            var plannedStart = now.AddDays(-((index / 2) % 30)).AddHours(-1 - index % 8);
            var hasStarted = status is TripStatus.InTransit or TripStatus.Delivered or TripStatus.Completed;
            var isDelivered = status is TripStatus.Delivered or TripStatus.Completed;
            var customer = customers[index % customers.Count];

            trips.Add(new Trip
            {
                Id = index + 1,
                Reference = $"DEMO-TRIP-{index + 1:000}",
                CustomerId = customer.Id,
                TruckId = index % 13 == 0 ? null : trucks[index % trucks.Count].Id,
                DriverId = index % 11 == 0 ? null : users[3 + index % 6].Id,
                CustomerName = customer.Name,
                CustomerPhone = customer.Phone,
                CustomerEmail = customer.Email,
                PlannedStart = plannedStart,
                ExpectedArrival = plannedStart.AddHours(4),
                StartedAt = hasStarted ? plannedStart.AddMinutes(15) : null,
                DeliveredAt = isDelivered ? plannedStart.AddHours(3) : null,
                Status = status,
                TrackingToken = $"demo-tracking-{index + 1:000}",
                CancelReason = status == TripStatus.Cancelled ? "Demo cancellation" : null
            });
        }

        return trips;
    }

    private static List<TripStop> CreateTripStops(IReadOnlyList<Trip> trips) =>
        trips.Select(trip => new TripStop
        {
            TripId = trip.Id,
            ZoneId = trip.CustomerId,
            Sequence = 1,
            ArrivedAt = trip.DeliveredAt,
            ReceiverName = trip.DeliveredAt.HasValue ? "Demo Receiver" : null,
            PodPhotoUrl = null
        }).ToList();

    private static List<LocationPing> CreateLocationPings(IReadOnlyList<Trip> trips)
    {
        var pings = new List<LocationPing>();
        foreach (var trip in trips.Where(trip => trip.StartedAt.HasValue))
        {
            for (var pingNumber = 0; pingNumber < 3; pingNumber++)
            {
                pings.Add(new LocationPing
                {
                    Id = pings.Count + 1,
                    TripId = trip.Id,
                    Latitude = 40.7128 + trip.Id * 0.0007 + pingNumber * 0.001,
                    Longitude = -74.0060 + trip.Id * 0.0005 + pingNumber * 0.001,
                    SpeedKmh = 35 + (trip.Id + pingNumber) % 45,
                    RecordedAt = trip.StartedAt!.Value.AddMinutes(pingNumber * 30)
                });
            }
        }

        return pings;
    }

    private static List<Alert> CreateAlerts(IReadOnlyList<Trip> trips)
    {
        var alertTrips = trips.Where((_, index) => index % 3 == 0).ToList();
        return alertTrips.Select((trip, index) => new Alert
        {
            Id = index + 1,
            TripId = trip.Id,
            Type = index % 2 == 0 ? AlertType.Speeding : AlertType.RestrictedZone,
            Message = index % 2 == 0 ? "Vehicle exceeded the demo speed threshold." : "Vehicle entered a restricted demo zone.",
            Latitude = 40.7128 + trip.Id * 0.0007,
            Longitude = -74.0060 + trip.Id * 0.0005,
            Status = (AlertStatus)(index % Enum.GetValues<AlertStatus>().Length),
            CreatedAt = trip.PlannedStart.AddHours(1),
            HandledById = index % 3 == 0 ? null : 2 + index % 2,
            ResolutionNote = index % 3 == 2 ? "Reviewed and resolved for demo." : null
        }).ToList();
    }

    private static List<Notification> CreateNotifications(IReadOnlyList<Alert> alerts) =>
        alerts.Select((alert, index) => new Notification
        {
            Id = index + 1,
            UserId = 1 + index % 3,
            Title = alert.Type == AlertType.Speeding ? "Speeding alert" : "Restricted zone alert",
            Message = alert.Message,
            Link = $"/alerts/{alert.Id}",
            IsRead = index % 2 == 0,
            CreatedAt = alert.CreatedAt
        }).ToList();
}
