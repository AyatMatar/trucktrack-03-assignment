# TruckTrack

TruckTrack is a web app for managing trucks, trips and drivers. This version adds the complete login and register feature: register, login, forgot password, a protected "My trips" page and logout.

## Technologies

- Frontend: Angular 22, TypeScript
- Backend: ASP.NET Core Web API (.NET 10), Entity Framework Core 10
- Database: PostgreSQL
- Security: JWT for signing in, BCrypt for hashing passwords
- Email: MailKit, with smtp4dev as a local test inbox

## Requirements

- .NET 10 SDK
- Node.js and npm
- PostgreSQL
- EF Core tool: `dotnet tool install -g dotnet-ef`
- smtp4dev: `dotnet tool install -g Rnwood.Smtp4dev`

## Required settings

The secret values are not in the repository. Each developer saves them with .NET user secrets.

| Name | What it is | Secret |
| --- | --- | --- |
| `ConnectionStrings:DefaultConnection` | PostgreSQL connection string | Yes |
| `Jwt:Key` | Key that signs the tokens, at least 32 characters | Yes |
| `Email:Username` | SMTP user name, empty for smtp4dev | Yes |
| `Email:Password` | SMTP password, empty for smtp4dev | Yes |
| `Email:Host` | SMTP server | No |
| `Email:Port` | SMTP port | No |
| `Email:FrontendBaseUrl` | Frontend address used in the reset link | No |

The settings that are not secret already have local values in `backend/TruckTrack.API/appsettings.json`.

## How to run

### 1. Save the secrets

```bash
cd backend/TruckTrack.API
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=localhost;Port=5432;Database=YOUR_DB_NAME;Username=YOUR_DB_USER;Password=YOUR_DB_PASSWORD"
dotnet user-secrets set "Jwt:Key" "YOUR_JWT_SECRET_AT_LEAST_32_CHARACTERS"
```

### 2. Create the database

```bash
cd backend
dotnet ef database update --project TruckTrack.Infra --startup-project TruckTrack.API
```

### 3. Start the test inbox

```bash
smtp4dev
```

Open http://localhost:5000 to read the reset password emails.

### 4. Start the backend

```bash
cd backend/TruckTrack.API
dotnet run --launch-profile http
```

The API runs on http://localhost:5279.

### 5. Start the frontend

```bash
cd frontend
npm install
npx ng serve
```

Open http://localhost:4200/register and create an account.
