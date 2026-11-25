
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Enums;

namespace TruckTrack.Infra.Data.Configurations;

public class TripConfiguration : IEntityTypeConfiguration<Trip>
{
    public void Configure(EntityTypeBuilder<Trip> builder)
    {
        builder.HasKey(t => t.Id);

        builder.Property(t => t.Reference)
            .HasMaxLength(50)
            .IsRequired();

        builder.HasIndex(t => t.Reference).IsUnique();

        builder.Property(t => t.CustomerName)
            .HasMaxLength(150)
            .IsRequired();

        builder.Property(t => t.CustomerPhone)
            .HasMaxLength(30)
            .IsRequired();

        builder.Property(t => t.CustomerEmail)
            .HasMaxLength(256)
            .IsRequired();

        builder.Property(t => t.Status)
            .HasConversion<string>()
            .HasMaxLength(64)
            .HasDefaultValue(TripStatus.Planned)
            .IsRequired();

        builder.Property(t => t.TrackingToken)
            .HasMaxLength(100)
            .IsRequired();

        builder.HasIndex(t => t.TrackingToken).IsUnique();

        builder.Property(t => t.CancelReason)
            .HasMaxLength(500);

        builder.HasOne<Customer>()
            .WithMany()
            .HasForeignKey(t => t.CustomerId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<Truck>()
            .WithMany()
            .HasForeignKey(t => t.TruckId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne<User>()
            .WithMany()
            .HasForeignKey(t => t.DriverId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
