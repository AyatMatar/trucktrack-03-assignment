using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using System;
using System.Collections.Generic;
using System.Text;
using TruckTrack.Core.Entities;

namespace TruckTrack.Infra.Data.Configurations
{
    public  class AlertConfiguration: IEntityTypeConfiguration<Alert>
    {
        public void Configure(EntityTypeBuilder<Alert> builder)
        {
            builder.HasKey(a => a.Id);
           builder.Property(a=>a.TripId).IsRequired();
           builder.Property(a=>a.Type).HasConversion<string>().HasMaxLength(64).IsRequired();
            builder.Property(a => a.Message).HasMaxLength(200);
            builder.Property(a=>a.Latitude).IsRequired();
            builder.Property(a=>a.Longitude).IsRequired();
            builder.Property(a=>a.Status).HasConversion<string>().HasMaxLength(64).IsRequired();
            builder.Property(a=>a.CreatedAt).IsRequired();
            builder.HasOne<User>().WithMany().HasForeignKey(a => a.HandledById).OnDelete(DeleteBehavior.Restrict);
            builder.HasOne<Trip>().WithMany().HasForeignKey(a => a.TripId).OnDelete(DeleteBehavior.Restrict);
            builder.Property(a => a.ResolutionNote).HasMaxLength(500);

               
        }
    }
}
