using Microsoft.EntityFrameworkCore;
using TruckTrack.Core.Entities;
using TruckTrack.Infra.Data.Configurations;

namespace TruckTrack.Infra.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Zone> Zones => Set<Zone>();
    public DbSet<Truck> Trucks => Set<Truck>();
    public DbSet<Trip> Trips => Set<Trip>();
    public DbSet<TripStop> TripStops => Set<TripStop>();
    public DbSet<LocationPing> LocationPings => Set<LocationPing>();
    public DbSet<Alert> Alerts => Set<Alert>();
    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfiguration(new UserConfiguration());

        modelBuilder.Entity<Role>(entity =>
        {
            entity.HasKey(role => role.Id);
            entity.Property(role => role.Name).HasMaxLength(50).IsRequired();
            entity.HasIndex(role => role.Name).IsUnique();
            entity.HasData(
                new Role { Id = 1, Name = RoleNames.Admin },
                new Role { Id = 2, Name = RoleNames.Dispatcher },
                new Role { Id = 3, Name = RoleNames.Driver });
        });

        modelBuilder.Entity<Customer>(entity =>
        {
            entity.HasKey(customer => customer.Id);
            entity.Property(customer => customer.Name).HasMaxLength(150).IsRequired();
            entity.Property(customer => customer.Phone).HasMaxLength(30).IsRequired();
            entity.Property(customer => customer.Email).HasMaxLength(256).IsRequired();
            entity.HasIndex(customer => customer.Email).IsUnique();
        });

        modelBuilder.Entity<Zone>(entity =>
        {
            entity.HasKey(zone => zone.Id);
            entity.Property(zone => zone.Name).HasMaxLength(150).IsRequired();
            entity.Property(zone => zone.Type).HasConversion<string>().HasMaxLength(50);
            entity.HasOne<Customer>().WithMany().HasForeignKey(zone => zone.CustomerId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Truck>(entity =>
        {
            entity.HasKey(truck => truck.Id);
            entity.Property(truck => truck.PlateNumber).HasMaxLength(30).IsRequired();
            entity.Property(truck => truck.Model).HasMaxLength(100).IsRequired();
            entity.Property(truck => truck.CapacityTons).HasPrecision(8, 2);
            entity.Property(truck => truck.PhotoUrl).HasMaxLength(500).IsRequired();
            entity.Property(truck => truck.Status).HasConversion<string>().HasMaxLength(50);
            entity.HasIndex(truck => truck.PlateNumber).IsUnique();
        });

        modelBuilder.Entity<Trip>(entity =>
        {
            entity.HasKey(trip => trip.Id);
            entity.Property(trip => trip.Reference).HasMaxLength(50).IsRequired();
            entity.Property(trip => trip.CustomerName).HasMaxLength(150).IsRequired();
            entity.Property(trip => trip.CustomerPhone).HasMaxLength(30).IsRequired();
            entity.Property(trip => trip.CustomerEmail).HasMaxLength(256).IsRequired();
            entity.Property(trip => trip.TrackingToken).HasMaxLength(100).IsRequired();
            entity.Property(trip => trip.CancelReason).HasMaxLength(500);
            entity.Property(trip => trip.Status).HasConversion<string>().HasMaxLength(50);
            entity.HasIndex(trip => trip.Reference).IsUnique();
            entity.HasIndex(trip => trip.TrackingToken).IsUnique();
            entity.HasOne<Customer>().WithMany().HasForeignKey(trip => trip.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<Truck>().WithMany().HasForeignKey(trip => trip.TruckId)
                .OnDelete(DeleteBehavior.SetNull);
            entity.HasOne<User>().WithMany().HasForeignKey(trip => trip.DriverId)
                .OnDelete(DeleteBehavior.SetNull);
            entity.Property(trip => trip.PlannedStart).HasColumnType("timestamp with time zone");
            entity.Property(trip => trip.ExpectedArrival).HasColumnType("timestamp with time zone");
            entity.Property(trip => trip.StartedAt).HasColumnType("timestamp with time zone");
            entity.Property(trip => trip.DeliveredAt).HasColumnType("timestamp with time zone");
        });

        modelBuilder.Entity<TripStop>(entity =>
        {
            entity.HasKey(stop => new { stop.TripId, stop.ZoneId });
            entity.HasIndex(stop => new { stop.TripId, stop.Sequence }).IsUnique();
            entity.Property(stop => stop.ReceiverName).HasMaxLength(150);
            entity.Property(stop => stop.PodPhotoUrl).HasMaxLength(500);
            entity.Property(stop => stop.ArrivedAt).HasColumnType("timestamp with time zone");
            entity.HasOne<Trip>().WithMany().HasForeignKey(stop => stop.TripId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne<Zone>().WithMany().HasForeignKey(stop => stop.ZoneId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<LocationPing>(entity =>
        {
            entity.HasKey(ping => ping.Id);
            entity.HasIndex(ping => new { ping.TripId, ping.RecordedAt });
            entity.Property(ping => ping.RecordedAt)
                .HasColumnType("timestamp with time zone")
                .HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.HasOne<Trip>().WithMany().HasForeignKey(ping => ping.TripId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Alert>(entity =>
        {
            entity.HasKey(alert => alert.Id);
            entity.Property(alert => alert.Message).HasMaxLength(500).IsRequired();
            entity.Property(alert => alert.ResolutionNote).HasMaxLength(500);
            entity.Property(alert => alert.Type).HasConversion<string>().HasMaxLength(50);
            entity.Property(alert => alert.Status).HasConversion<string>().HasMaxLength(50);
            entity.Property(alert => alert.CreatedAt)
                .HasColumnType("timestamp with time zone")
                .HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.HasIndex(alert => new { alert.Status, alert.CreatedAt });
            entity.HasOne<Trip>().WithMany().HasForeignKey(alert => alert.TripId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne<User>().WithMany().HasForeignKey(alert => alert.HandledById)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.HasKey(notification => notification.Id);
            entity.Property(notification => notification.Title).HasMaxLength(200).IsRequired();
            entity.Property(notification => notification.Message).HasMaxLength(1000).IsRequired();
            entity.Property(notification => notification.Link).HasMaxLength(500);
            entity.Property(notification => notification.CreatedAt)
                .HasColumnType("timestamp with time zone")
                .HasDefaultValueSql("CURRENT_TIMESTAMP");
            entity.HasIndex(notification => new { notification.UserId, notification.IsRead });
            entity.HasOne<User>().WithMany().HasForeignKey(notification => notification.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
