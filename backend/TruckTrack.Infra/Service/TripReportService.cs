using FluentValidation;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Helpers;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Service;

namespace TruckTrack.Infra.Service;

public class TripReportService(
    IReportRepository reportRepository,
    IEnumerable<IReportFileGenerator> generators,
    IValidator<TripReportRequestDto> validator) : ITripReportService
{
    public async Task<ReportFileDto> ExportTripsAsync(TripReportRequestDto request, CancellationToken cancellationToken)
    {
        await validator.ValidateAndThrowAsync(request, cancellationToken);

        var from = request.From!.Value;
        var to = request.To!.Value;
        var fromUtc = from.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var toUtcExclusive = to.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

        var trips = await reportRepository.GetTripReportRowsAsync(fromUtc, toUtcExclusive, cancellationToken);
        var pings = await reportRepository.GetPingsByTripIdsAsync(trips.Select(t => t.TripId).ToList(), cancellationToken);
        var pingsByTrip = pings.GroupBy(p => p.TripId).ToDictionary(g => g.Key, g => g.ToList());

        var rows = trips
            .Select(t => t.Row with
            {
                DistanceKm = pingsByTrip.TryGetValue(t.TripId, out var tripPings) ? CalculateDistanceKm(tripPings) : 0
            })
            .ToList();

        var generator = generators.Single(g => g.Format == request.Format!.Value);
        return generator.Generate(rows, from, to);
    }

    private static double CalculateDistanceKm(List<LocationPing> pings)
    {
        double meters = 0;

        for (var i = 1; i < pings.Count; i++)
        {
            meters += GeoDistance.DistanceInMeters(
                pings[i - 1].Latitude, pings[i - 1].Longitude,
                pings[i].Latitude, pings[i].Longitude);
        }

        return Math.Round(meters / 1000, 2);
    }
}
