
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using System.Text;
using TruckTrack.API.Middleware;
using TruckTrack.Core.DTOs;
using TruckTrack.Core.Interfaces;
using TruckTrack.Core.Repository;
using TruckTrack.Core.Security;
using TruckTrack.Core.Service;
using TruckTrack.Core.Storage;
using TruckTrack.Core.Validators;
using TruckTrack.Infra.Data;
using TruckTrack.Infra.Repository;
using TruckTrack.Infra.Security;
using TruckTrack.Infra.Service;
using TruckTrack.Infra.Storage;
using static TruckTrack.Core.DTOs.CustomerDto;
using static TruckTrack.Core.DTOs.ZoneDto;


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
// Register the IRepos and Services
builder.Services.AddScoped<IUserRepository, UserRepository>();
// HEAD
builder.Services.AddScoped<ICustomerRepository,CostumerRepository>();
builder.Services.AddScoped<ICustomerService, CustomersService>();
builder.Services.AddScoped<IZonesRepository, ZonesRepository>();
builder.Services.AddScoped<IZonesService, ZonesService>();

builder.Services.AddScoped<ITruckRepository, TruckRepository>();
// main
builder.Services.AddSingleton<IPasswordHasher, BcryptPasswordHasher>();
builder.Services.AddSingleton<ITokenService, JwtTokenService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IProfileService, ProfileService>();
builder.Services.AddScoped<ITruckService, TruckService>();
builder.Services.AddScoped<IProfileImageService, LocalProfileImageService>();
builder.Services.AddSingleton<ITruckImageService, LocalTruckImageService>();
builder.Services.AddScoped<IValidator<CreateAccountRequestDto>, CreateAccountRequestDtoValidator>();
builder.Services.AddScoped<IValidator<ChangePasswordRequestDto>, ChangePasswordRequestDtoValidator>();
builder.Services.AddScoped<IValidator<UpdateProfileRequestDto>, UpdateProfileRequestDtoValidator>();
builder.Services.AddScoped<IValidator<CreateCustomerRequestDto>, CreateCustomerRequestDtoValidator>();
builder.Services.AddScoped<IValidator<UpdateCustomerRequestDto>, UpdateCustomerRequestDtoValidator>();
builder.Services.AddScoped<IValidator<CreateZoneRequestDto>, CreateZoneRequestDtoValidator>();
builder.Services.AddScoped<IValidator<UpdateZoneRequestDto>, UpdateZoneRequestDtoValidator>();
// The TruckDtoValidator..
builder.Services.AddValidatorsFromAssemblyContaining<TruckRequestDtoValidator>();
// registering the db context here..
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));
// register the exception handler..
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();
// Jwt Configs..
var jwt = builder.Configuration.GetSection("jwt").Get<JwtSetting>();
builder.Services.Configure<JwtSetting>(builder.Configuration.GetSection("jwt"));
// Activate the authintication // the jwtbearer add the jwt
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
{
    // check the parameters of the token..
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true, // the siginature
        ValidIssuer = jwt.Issuer,
        ValidAudience = jwt.Audience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)), // convert from string to byte
        ClockSkew = TimeSpan.FromMinutes(1) // to workout the difference in server time from one machine to another (alowing the token to pass)
    };
});
builder.Services.AddAuthorization();
// End of Jwt configs..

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
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
