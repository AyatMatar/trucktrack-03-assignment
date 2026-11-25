using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TruckTrack.Core.Entities;

namespace TruckTrack.Infra.Data.Configurations;

public class LocationPingConfiguration : IEntityTypeConfiguration<LocationPing>
{
    public void Configure(EntityTypeBuilder<LocationPing> builder)
    {
        builder.HasKey(lp => lp.Id);

        builder.Property(lp => lp.Latitude)
            .IsRequired();

        builder.Property(lp => lp.Longitude)
            .IsRequired();

        builder.Property(lp => lp.SpeedKmh)
            .IsRequired();

        builder.Property(lp => lp.RecordedAt)
            .IsRequired();

        builder.HasIndex(lp => new { lp.TripId, lp.RecordedAt });

        builder.HasOne<Trip>()
            .WithMany()
            .HasForeignKey(lp => lp.TripId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
