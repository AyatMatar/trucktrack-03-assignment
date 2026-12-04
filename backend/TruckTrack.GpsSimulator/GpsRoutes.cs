namespace TruckTrack.GpsSimulator;

public static class GpsRoutes
{
    public static readonly List<GpsPoint> SpeedingRoute =
    [
        new(31.8700, 36.0050, 60),
        new(31.8900, 35.9900, 60),
        new(31.9100, 35.9750, 60),
        new(31.9300, 35.9600, 100),
        new(31.9500, 35.9450, 60)
    ];

    public static readonly List<GpsPoint> RestrictedZoneRoute =
    [
        new(31.9800, 35.9900, 60),
        new(31.9750, 35.9650, 60),
        new(31.9700, 35.9400, 60),
        new(31.9650, 35.9060, 60),
        new(31.9550, 35.9000, 60)
    ];
}