using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TruckTrack.Core.Entities;

namespace TruckTrack.Infra.Data.Configurations;

public class TripStopConfiguration : IEntityTypeConfiguration<TripStop>
{
    public void Configure(EntityTypeBuilder<TripStop> builder)
    {
        builder.HasKey(ts => new { ts.TripId, ts.ZoneId });

        builder.Property(ts => ts.Sequence)
            .IsRequired();

        builder.Property(ts => ts.ReceiverName)
            .HasMaxLength(150);

        builder.Property(ts => ts.PodPhotoUrl)
            .HasMaxLength(500);

        builder.HasOne<Trip>()
            .WithMany()
            .HasForeignKey(ts => ts.TripId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne<Zone>()
            .WithMany()
            .HasForeignKey(ts => ts.ZoneId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
