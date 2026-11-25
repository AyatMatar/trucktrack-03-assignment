using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.Entities;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
namespace TruckTrack.Infra.Data.Configurations
{
    public class ZoneConfiguration : IEntityTypeConfiguration<Zone>
    {
        public void Configure(EntityTypeBuilder<Zone> builder)
        {
            builder.HasKey(z => z.Id);
            builder.Property(z => z.Type).HasConversion<string>().HasMaxLength(64).IsRequired();
            builder.Property(z => z.Name).HasMaxLength(120).IsRequired();
            builder.Property(z => z.Latitude).IsRequired();
            builder.Property(z => z.Longitude).IsRequired();
            builder.Property(z => z.RadiusMeters).IsRequired();
            builder.
                HasOne<Customer>()
                .WithMany()
                .HasForeignKey(z => z.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.ToTable("Zones", t =>
            {
                t.HasCheckConstraint(
                    "CK_Zone_CustomerId_By_Type",
                    "(\"Type\" = 'Delivery' AND \"CustomerId\" IS NOT NULL) OR (\"Type\" <> 'Delivery' AND \"CustomerId\" IS NULL)"
                );
            });
            }
    }
}


    