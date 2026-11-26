
using Microsoft.OpenApi;
using Microsoft.EntityFrameworkCore;
using TruckTrack.Infra.Data;
using TruckTrack.API.Middleware;


var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
// using swagger
builder.Services.AddEndpointsApiExplorer(); // Important for minimal APIs + Swagger (so the system can find all our endpoints)
// below doing the file that describe the API.
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new()
    {
        Title = "Truck Track API",
        Version = "v1",
        Description = "Truck Tracking System API built with ASP.NET Core 10"
    });
    // adding the authorize button for swagger
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme

    {
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        Description = "Paste the token from /api/Auth/login"

    });
    options.AddSecurityRequirement(document => new OpenApiSecurityRequirement

    {

        [new OpenApiSecuritySchemeReference("Bearer", document)] = []

    });
});
// registering the db cotext here..
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));
// register the exception handler..
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();

// we register the services before the builder..
var app = builder.Build();



// this code will show us the swagger UI
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "Truck Track API v1");
        options.RoutePrefix = string.Empty; // Swagger at root
    });
}


// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseExceptionHandler(); 
app.UseHttpsRedirection(); // secure requests http to https
app.UseAuthorization();
app.MapControllers();

app.Run();
