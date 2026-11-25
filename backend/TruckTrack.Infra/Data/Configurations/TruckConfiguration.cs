using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.Entities;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace TruckTrack.Infra.Data.Configurations
{
    public class TruckConfiguration : IEntityTypeConfiguration<Truck>
    {
        public void Configure(EntityTypeBuilder<Truck> builder)
        {
            builder.HasKey(t => t.Id);
            builder.HasIndex(t => t.PlateNumber).IsUnique();
            builder.Property(t => t.Model).HasMaxLength(128).IsRequired();
            builder.Property(t => t.CapacityTons).HasPrecision(10, 2).IsRequired();
            builder.Property(t => t.Status).HasConversion<string>().HasMaxLength(64).IsRequired();
            builder.Property(t => t.PhotoUrl).HasMaxLength(500).IsRequired();


        }
    }
}