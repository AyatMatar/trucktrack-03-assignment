
using System.Net.Http.Headers;
using System.Net.Http.Json;
using TruckTrack.GpsSimulator;

//const string apiUrl = "http://localhost:5279"; uncomment when you use this to test your api
const string apiUrl = "https://localhost:7025";


using var http = new HttpClient
{
    BaseAddress = new Uri(apiUrl)
};

Console.Write("Driver email: ");
var email = Console.ReadLine();

Console.Write("Password: ");
var password = Console.ReadLine();

if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
{
    Console.WriteLine("Email and password are required.");
    return;
}

var loginResponse = await http.PostAsJsonAsync(
    "/api/Auth/login",
    new LoginRequest(email, password));

if (!loginResponse.IsSuccessStatusCode)
{
    Console.WriteLine($"Login failed: {(int)loginResponse.StatusCode}");
    return;
}

var login = await loginResponse.Content.ReadFromJsonAsync<LoginResponse>();

if (login is null || string.IsNullOrWhiteSpace(login.Token))
{
    Console.WriteLine("Could not read login response.");
    return;
}

http.DefaultRequestHeaders.Authorization =
    new AuthenticationHeaderValue("Bearer", login.Token);

var tripsResponse = await http.GetAsync("/api/my-trips?status=InTransit");

if (!tripsResponse.IsSuccessStatusCode)
{
    Console.WriteLine($"Could not load trips: {(int)tripsResponse.StatusCode}");
    return;
}

var trips = await tripsResponse.Content.ReadFromJsonAsync<PageResult<Trip>>();

if (trips?.Items is null || trips.Items.Count == 0)
{
    Console.WriteLine("No InTransit trips found for this driver.");
    return;
}

Console.WriteLine("\nYour InTransit trips:");

foreach (var trip in trips.Items)
{
    Console.WriteLine($"ID: {trip.Id} | Reference: {trip.Reference} | Status: {trip.Status}");
}

Console.Write("\nEnter trip ID: ");
var input = Console.ReadLine();

if (!int.TryParse(input, out var tripId) ||
    !trips.Items.Any(trip => trip.Id == tripId))
{
    Console.WriteLine("Invalid trip ID.");
    return;
}

Console.WriteLine($"Selected trip: {tripId}");

Console.WriteLine("\nChoose GPS route:");
Console.WriteLine("1. Speeding route");
Console.WriteLine("2. Restricted zone route");
Console.Write("Your choice: ");

var routeChoice = Console.ReadLine();

var selectedRoute = routeChoice switch
{
    "1" => GpsRoutes.SpeedingRoute,
    "2" => GpsRoutes.RestrictedZoneRoute,
    _ => null
};

if (selectedRoute is null)
{
    Console.WriteLine("Invalid route choice.");
    return;
}

Console.WriteLine("\nStarting GPS simulation...");

for (var i = 0; i < selectedRoute.Count; i++)
{
    var point = selectedRoute[i];

    Console.WriteLine(
        $"Trip {tripId} | Point {i + 1}/{selectedRoute.Count} | " +
        $"Latitude: {point.Latitude} | Longitude: {point.Longitude} | " +
        $"Speed: {point.SpeedKmh} km/h");

    var pingResponse = await http.PostAsJsonAsync(
        $"/api/trips/{tripId}/pings",
        new PingRequest(point.Latitude, point.Longitude, point.SpeedKmh));

    if (!pingResponse.IsSuccessStatusCode)
    {
        Console.WriteLine($"Ping failed: {(int)pingResponse.StatusCode}. Stopping.");
        return;
    }

    if (i < selectedRoute.Count - 1)
    {
        await Task.Delay(TimeSpan.FromSeconds(2));
    }
}
Console.WriteLine("\nGPS simulation completed.");
record LoginRequest(string Email, string Password);

record LoginResponse(string Token, DateTime ExpiresAt, string Role, bool MustChangePassword);

record PageResult<T>(List<T> Items, int Page, int PageSize, int TotalCount);

record Trip(int Id, string Reference, string Status);
record PingRequest(double Latitude, double Longitude, double SpeedKmh);
