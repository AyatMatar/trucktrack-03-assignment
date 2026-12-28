using Microsoft.EntityFrameworkCore;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;

namespace TruckTrack.Infra.Data;

public static class DatabaseSeeder
{
    private const string DemoPassword = "Demo123!";

    public static void Seed(DbContext context)
    {
        if (!context.Set<Role>().Any())
        {
            context.Set<Role>().AddRange(
                new Role { Name = RoleNames.Admin },
                new Role { Name = RoleNames.Dispatcher },
                new Role { Name = RoleNames.Driver }
            );
            context.SaveChanges();
        }

        if (context.Set<User>().Any())
        {
            SeedAuditLogs(context);
            return;
        }

        var adminRoleId = context.Set<Role>().First(role => role.Name == RoleNames.Admin).Id;
        var dispatcherRoleId = context.Set<Role>().First(role => role.Name == RoleNames.Dispatcher).Id;
        var driverRoleId = context.Set<Role>().First(role => role.Name == RoleNames.Driver).Id;
        var passwordHash = BCrypt.Net.BCrypt.HashPassword(DemoPassword);

        var users = CreateUsers(adminRoleId, dispatcherRoleId, driverRoleId, passwordHash);
        var customers = CreateCustomers();
        var trucks = CreateTrucks();

        context.Set<User>().AddRange(users);
        context.Set<Customer>().AddRange(customers);
        context.Set<Truck>().AddRange(trucks);
        context.SaveChanges();

        var zones = CreateZones(customers);
        context.Set<Zone>().AddRange(zones);
        context.SaveChanges();

        var trips = CreateTrips(users, customers, trucks);
        context.Set<Trip>().AddRange(trips);
        context.SaveChanges();

        var stops = CreateTripStops(trips, zones);
        var pings = CreateLocationPings(trips, zones);
        var alerts = CreateAlerts(trips, zones, users);
        context.Set<TripStop>().AddRange(stops);
        context.Set<LocationPing>().AddRange(pings);
        context.Set<Alert>().AddRange(alerts);
        context.SaveChanges();

        context.Set<Notification>().AddRange(CreateNotifications(alerts, users));
        context.SaveChanges();

        SeedAuditLogs(context);
    }

    private static void SeedAuditLogs(DbContext context)
    {
        if (context.Set<AuditLog>().Any())
        {
            return;
        }

        var users = context.Set<User>()
            .Include(u => u.Role)
            .OrderBy(u => u.Id)
            .ToList();

        var admin = users.FirstOrDefault(u => u.Role.Name == RoleNames.Admin);
        var dispatchers = users.Where(u => u.Role.Name == RoleNames.Dispatcher).ToList();
        var drivers = users.Where(u => u.Role.Name == RoleNames.Driver).ToList();

        if (admin is null || dispatchers.Count == 0)
        {
            return;
        }

        var dispatcher = dispatchers[0];
        var secondDispatcher = dispatchers.Count > 1 ? dispatchers[1] : dispatcher;
        var trips = context.Set<Trip>().OrderBy(t => t.Id).ToList();
        var alerts = context.Set<Alert>().OrderBy(a => a.Id).ToList();
        var customers = context.Set<Customer>().OrderBy(c => c.Id).ToList();
        var zones = context.Set<Zone>().OrderBy(z => z.Id).ToList();

        var logs = new List<AuditLog>();
        var now = DateTime.UtcNow;
        var sequence = 0;

        void AddLog(
            User actor,
            string action,
            string method,
            string path,
            string entityName,
            string? entityId,
            int statusCode)
        {
            logs.Add(new AuditLog
            {
                UserId = actor.Id,
                UserName = actor.FullName,
                UserRole = actor.Role.Name,
                Action = action,
                HttpMethod = method,
                Path = path,
                EntityName = entityName,
                EntityId = entityId,
                Details = BuildAuditDetails(action, entityId),
                StatusCode = statusCode,
                IpAddress = "127.0.0.1",
                Timestamp = now.AddMinutes(-12 * ++sequence)
            });
        }

        // 4 x trip created
        for (var i = 0; i < 4 && trips.Count > 0; i++)
        {
            var trip = trips[i % trips.Count];

            AddLog(
                i % 2 == 0 ? dispatcher : secondDispatcher,
                "Trips.Create",
                "POST",
                "/api/Trips",
                "Trips",
                trip.Id.ToString(),
                201);
        }

        // 3 x trip assigned
        for (var i = 0; i < 3 && trips.Count > 0; i++)
        {
            var trip = trips[(4 + i) % trips.Count];

            AddLog(
                i % 2 == 0 ? dispatcher : secondDispatcher,
                "Trips.Assign",
                "PATCH",
                $"/api/Trips/{trip.Id}/assign",
                "Trips",
                trip.Id.ToString(),
                204);
        }

        // 2 x trip cancelled
        var cancelledTrips = trips
            .Where(t => t.Status == TripStatus.Cancelled)
            .Take(2)
            .ToList();

        if (cancelledTrips.Count < 2)
        {
            cancelledTrips = trips.Skip(5).Take(2).ToList();
        }

        for (var i = 0; i < cancelledTrips.Count; i++)
        {
            var trip = cancelledTrips[i];

            AddLog(
                i % 2 == 0 ? dispatcher : secondDispatcher,
                "Trips.Cancel",
                "POST",
                $"/api/Trips/{trip.Id}/cancel",
                "Trips",
                trip.Id.ToString(),
                204);
        }

        // 2 x alert resolved
        for (var i = 0; i < 2 && i < alerts.Count; i++)
        {
            var alert = alerts[i];

            AddLog(
                i % 2 == 0 ? dispatcher : secondDispatcher,
                "Alerts.Resolve",
                "POST",
                $"/api/Alerts/{alert.Id}/resolve",
                "Alerts",
                alert.Id.ToString(),
                204);
        }

        // 2 x customer or zone changed
        if (customers.Count > 0)
        {
            var customer = customers[0];

            AddLog(
                admin,
                "Customers.Update",
                "PUT",
                $"/api/Customers/{customer.Id}",
                "Customers",
                customer.Id.ToString(),
                200);
        }

        if (zones.Count > 0)
        {
            var zone = zones[0];

            AddLog(
                admin,
                "Zones.Update",
                "PUT",
                $"/api/Zones/{zone.Id}",
                "Zones",
                zone.Id.ToString(),
                200);
        }

        // 1 x role changed
        if (drivers.Count > 0)
        {
            var driver = drivers[0];

            AddLog(
                admin,
                "Users.ChangeRole",
                "PUT",
                $"/api/Users/{driver.Id}/role",
                "Users",
                driver.Id.ToString(),
                200);
        }

        // 1 x account deactivated
        if (drivers.Count > 0)
        {
            var driver = drivers.Count > 1 ? drivers[1] : drivers[0];

            AddLog(
                admin,
                "Users.Deactivate",
                "PUT",
                $"/api/Users/{driver.Id}/status",
                "Users",
                driver.Id.ToString(),
                200);
        }

        context.Set<AuditLog>().AddRange(logs);
        context.SaveChanges();
    }

    private static string? BuildAuditDetails(string action, string? entityId)
    {
        var description = action switch
        {
            "Trips.Create" => "Created trip",
            "Trips.Assign" => "Assigned trip",
            "Trips.Cancel" => "Cancelled trip",
            "Alerts.Resolve" => "Resolved alert",
            "Users.ChangeRole" => "Changed user role",
            "Users.Deactivate" => "Deactivated user",
            "Customers.Create" => "Created customer",
            "Customers.Update" => "Updated customer",
            "Customers.Delete" => "Deleted customer",
            "Zones.Create" => "Created zone",
            "Zones.Update" => "Updated zone",
            "Zones.Delete" => "Deleted zone",
            _ => null
        };

        if (description is null)
            return null;

        return string.IsNullOrWhiteSpace(entityId)
            ? description
            : $"{description} #{entityId}";
    }

    private static List<User> CreateUsers(int adminRoleId, int dispatcherRoleId, int driverRoleId, string passwordHash)
    {
        var users = new List<User>
        {
            CreateUser(adminRoleId, "Khaled Haddad", "admin@trucktrack.demo", "0791000001", passwordHash),
            CreateUser(dispatcherRoleId, "Lina Mansour", "dispatcher1@trucktrack.demo", "0791000002", passwordHash),
            CreateUser(dispatcherRoleId, "Sami Qasem", "dispatcher2@trucktrack.demo", "0791000003", passwordHash)
        };

        string[] driverNames =
        {
            "Omar Nasser", "Ahmad Khalil", "Yousef Odeh",
            "Mahmoud Saleh", "Tariq Haddadin", "Zaid Abu Zaid"
        };

        for (var index = 0; index < driverNames.Length; index++)
        {
            users.Add(CreateUser(
                driverRoleId,
                driverNames[index],
                $"driver{index + 1}@trucktrack.demo",
                $"0791000{101 + index}",
                passwordHash,
                $"DL-DEMO-{index + 1:000}",
                DateTime.UtcNow.Date.AddYears(2)));
        }

        return users;
    }

    private static User CreateUser(
        int roleId,
        string fullName,
        string email,
        string phoneNumber,
        string passwordHash,
        string? licenceNumber = null,
        DateTime? licenceExpiry = null) =>
        new()
        {
            RoleId = roleId,
            FullName = fullName,
            Email = email,
            PhoneNumber = phoneNumber,
            PasswordHash = passwordHash,
            LicenceNumber = licenceNumber,
            LicenceExpiry = licenceExpiry,
            IsActive = true,
            MustChangePassword = false
        };

    private static List<Customer> CreateCustomers() =>
    [
        new() { Name = "Al-Amal Supermarket", Phone = "0791000201", Email = "receiving@alamal.demo", IsActive = true },
        new() { Name = "Amman Fresh Foods", Phone = "0791000202", Email = "logistics@ammanfresh.demo", IsActive = true },
        new() { Name = "Zarqa Building Supplies", Phone = "0791000203", Email = "warehouse@zarqasupplies.demo", IsActive = true },
        new() { Name = "Irbid Pharma Distribution", Phone = "0791000204", Email = "dispatch@irbidpharma.demo", IsActive = true }
    ];

    private static List<Truck> CreateTrucks() =>
    [
        new() { PlateNumber = "22-10101", Model = "Volvo FH", CapacityTons = 18, Status = TruckStatus.Available },
        new() { PlateNumber = "22-10102", Model = "Mercedes Actros", CapacityTons = 20, Status = TruckStatus.OnTrip },
        new() { PlateNumber = "22-10103", Model = "MAN TGX", CapacityTons = 16, Status = TruckStatus.Available },
        new() { PlateNumber = "22-10104", Model = "Scania R450", CapacityTons = 22, Status = TruckStatus.OnTrip },
        new() { PlateNumber = "22-10105", Model = "DAF XF", CapacityTons = 19, Status = TruckStatus.Maintenance },
        new() { PlateNumber = "22-10106", Model = "Iveco S-Way", CapacityTons = 17, Status = TruckStatus.Available }
    ];

    private static List<Zone> CreateZones(List<Customer> customers) =>
    [
        // delivery zones: one per customer
        new() { CustomerId = customers[0].Id, Name = "Al-Amal Supermarket - Abdoun", Type = ZoneType.Delivery, Latitude = 31.9520, Longitude = 35.8800, RadiusMeters = 250 },
        new() { CustomerId = customers[1].Id, Name = "Amman Fresh Foods - Sweileh", Type = ZoneType.Delivery, Latitude = 32.0170, Longitude = 35.8420, RadiusMeters = 250 },
        new() { CustomerId = customers[2].Id, Name = "Zarqa Building Supplies - Zarqa", Type = ZoneType.Delivery, Latitude = 32.0730, Longitude = 36.0880, RadiusMeters = 300 },
        new() { CustomerId = customers[3].Id, Name = "Irbid Pharma Distribution - Irbid", Type = ZoneType.Delivery, Latitude = 32.5556, Longitude = 35.8469, RadiusMeters = 250 },

        // warehouses
        new() { Name = "Sahab Main Warehouse", Type = ZoneType.Warehouse, Latitude = 31.8700, Longitude = 36.0050, RadiusMeters = 500 },
        new() { Name = "Marka Freight Warehouse", Type = ZoneType.Warehouse, Latitude = 31.9800, Longitude = 35.9900, RadiusMeters = 450 },

        // restricted zones
        new() { Name = "Queen Alia Airport Perimeter", Type = ZoneType.Restricted, Latitude = 31.7226, Longitude = 35.9932, RadiusMeters = 900 },
        new() { Name = "Downtown Pedestrian Zone", Type = ZoneType.Restricted, Latitude = 31.9515, Longitude = 35.9380, RadiusMeters = 350 },
        new() { Name = "School Zone - Abdali", Type = ZoneType.Restricted, Latitude = 31.9650, Longitude = 35.9060, RadiusMeters = 300 },
        new() { Name = "Construction Exclusion Zone", Type = ZoneType.Restricted, Latitude = 31.9250, Longitude = 35.9100, RadiusMeters = 400 }
    ];

    private static List<Trip> CreateTrips(List<User> users, List<Customer> customers, List<Truck> trucks)
    {
        var now = DateTime.UtcNow;
        var drivers = users.Where(user => user.LicenceNumber != null).ToList();
        var workingTrucks = trucks.Where(truck => truck.Status != TruckStatus.Maintenance).ToList();
        string[] cancelReasons = { "Customer cancelled the order", "No truck available", "Customer not reachable" };
        var trips = new List<Trip>();

        for (var index = 0; index < 60; index++)
        {
            var customer = customers[index % customers.Count];
            TripStatus status;
            DateTime plannedStart;
            int? truckId = null;
            int? driverId = null;

            if (index < 2)
            {
                // active trips: the two OnTrip trucks, two different drivers
                status = TripStatus.InTransit;
                plannedStart = now.AddHours(-3);
                truckId = trucks[index == 0 ? 1 : 3].Id;
                driverId = drivers[index].Id;
            }
            else if (index < 4)
            {
                // dispatched: Available trucks, other drivers
                status = TripStatus.Dispatched;
                plannedStart = now.AddHours(2 + (index - 2) * 2);
                truckId = trucks[index == 2 ? 0 : 2].Id;
                driverId = drivers[index].Id;
            }
            else if (index < 7)
            {
                // planned: nothing assigned yet, starts in the coming days
                status = TripStatus.Planned;
                plannedStart = now.Date.AddDays(index - 3).AddHours(8);
            }
            else
            {
                // history: 30 completed, 15 delivered, 8 cancelled
                var history = index - 7;
                status = history < 30 ? TripStatus.Completed
                    : history < 45 ? TripStatus.Delivered
                    : TripStatus.Cancelled;
                plannedStart = now.Date.AddDays(-(1 + history % 28)).AddHours(7 + history % 8);

                if (status != TripStatus.Cancelled)
                {
                    truckId = workingTrucks[history % workingTrucks.Count].Id;
                    driverId = drivers[history % drivers.Count].Id;
                }
            }

            var hasStarted = status is TripStatus.InTransit or TripStatus.Delivered or TripStatus.Completed;
            var isDelivered = status is TripStatus.Delivered or TripStatus.Completed;

            trips.Add(new Trip
            {
                Reference = $"TRK-{index + 1:000}",
                CustomerId = customer.Id,
                TruckId = truckId,
                DriverId = driverId,
                CustomerName = customer.Name,
                CustomerPhone = customer.Phone,
                CustomerEmail = customer.Email,
                PlannedStart = plannedStart,
                ExpectedArrival = plannedStart.AddHours(4),
                StartedAt = hasStarted ? plannedStart.AddMinutes(15) : null,
                DeliveredAt = isDelivered ? plannedStart.AddHours(3) : null,
                CompletedAt = status == TripStatus.Completed ? plannedStart.AddHours(4) : null,
                Status = status,
                TrackingToken = Guid.NewGuid().ToString("N"),
                CancelReason = status == TripStatus.Cancelled ? cancelReasons[index % cancelReasons.Length] : null
            });
        }

        return trips;
    }

    private static List<TripStop> CreateTripStops(List<Trip> trips, List<Zone> zones)
    {
        var warehouses = zones.Where(zone => zone.Type == ZoneType.Warehouse).ToList();
        var stops = new List<TripStop>();

        for (var index = 0; index < trips.Count; index++)
        {
            var trip = trips[index];
            var warehouse = warehouses[index % warehouses.Count];
            var deliveryZone = zones.First(zone => zone.CustomerId == trip.CustomerId);

            stops.Add(new TripStop
            {
                TripId = trip.Id,
                ZoneId = warehouse.Id,
                Sequence = 1,
                ArrivedAt = trip.StartedAt
            });

            stops.Add(new TripStop
            {
                TripId = trip.Id,
                ZoneId = deliveryZone.Id,
                Sequence = 2,
                ArrivedAt = trip.DeliveredAt,
                ReceiverName = trip.DeliveredAt.HasValue ? "Store Manager" : null,
                PodPhotoUrl = trip.DeliveredAt.HasValue ? "/uploads/pod/demo-pod.jpg" : null
            });
        }

        return stops;
    }

    private static List<LocationPing> CreateLocationPings(List<Trip> trips, List<Zone> zones)
    {
        var warehouses = zones.Where(zone => zone.Type == ZoneType.Warehouse).ToList();
        var pings = new List<LocationPing>();

        for (var index = 0; index < trips.Count; index++)
        {
            var trip = trips[index];
            if (!trip.StartedAt.HasValue)
            {
                continue;
            }

            var from = warehouses[index % warehouses.Count];
            var to = zones.First(zone => zone.CustomerId == trip.CustomerId);
            var pingCount = trip.Status == TripStatus.InTransit ? 4 : 5;

            for (var n = 0; n < pingCount; n++)
            {
                var progress = n * 40 / 165.0;

                pings.Add(new LocationPing
                {
                    TripId = trip.Id,
                    Latitude = from.Latitude + (to.Latitude - from.Latitude) * progress,
                    Longitude = from.Longitude + (to.Longitude - from.Longitude) * progress,
                    SpeedKmh = 30 + (index * 3 + n * 7) % 40,
                    RecordedAt = trip.StartedAt.Value.AddMinutes(n * 40)
                });
            }
        }

        return pings;
    }

    private static List<Alert> CreateAlerts(List<Trip> trips, List<Zone> zones, List<User> users)
    {
        var dispatchers = users.Skip(1).Take(2).ToList();
        var warehouses = zones.Where(zone => zone.Type == ZoneType.Warehouse).ToList();
        var restrictedZones = zones.Where(zone => zone.Type == ZoneType.Restricted).ToList();
        var alerts = new List<Alert>();
        var alertIndex = 0;

        for (var tripIndex = 0; tripIndex < trips.Count; tripIndex++)
        {
            var trip = trips[tripIndex];

            // alerts only on trips that have started
            if (!trip.StartedAt.HasValue || tripIndex % 4 != 0)
            {
                continue;
            }

            var status = (AlertStatus)(alertIndex % 3);
            var isSpeeding = alertIndex % 2 == 0;
            var from = warehouses[tripIndex % warehouses.Count];
            var to = zones.First(zone => zone.CustomerId == trip.CustomerId);
            var restricted = restrictedZones[alertIndex % restrictedZones.Count];

            alerts.Add(new Alert
            {
                TripId = trip.Id,
                Type = isSpeeding ? AlertType.Speeding : AlertType.RestrictedZone,
                Message = isSpeeding
                    ? "Vehicle exceeded the speed limit."
                    : $"Vehicle entered restricted zone: {restricted.Name}.",
                Latitude = isSpeeding ? (from.Latitude + to.Latitude) / 2 : restricted.Latitude,
                Longitude = isSpeeding ? (from.Longitude + to.Longitude) / 2 : restricted.Longitude,
                Status = status,
                CreatedAt = trip.StartedAt.Value.AddMinutes(60),
                HandledById = status == AlertStatus.Open ? null : dispatchers[alertIndex % dispatchers.Count].Id,
                ResolutionNote = status == AlertStatus.Resolved ? "Driver contacted and confirmed." : null
            });

            alertIndex++;
        }

        return alerts;
    }

    private static List<Notification> CreateNotifications(List<Alert> alerts, List<User> users)
    {
        var dispatchers = users.Skip(1).Take(2).ToList();

        return alerts.Select((alert, index) => new Notification
        {
            UserId = dispatchers[index % dispatchers.Count].Id,
            Title = alert.Type == AlertType.Speeding ? "Speeding alert" : "Restricted zone alert",
            Message = alert.Message,
            Link = $"/alerts/{alert.Id}",
            IsRead = alert.Status != AlertStatus.Open,
            CreatedAt = alert.CreatedAt
        }).ToList();
    }
}