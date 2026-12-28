using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;
using System.Text;
using TruckTrack.Core.Entities;
using TruckTrack.Core.Security;

namespace TruckTrack.Infra.Security
{
    public class JwtTokenService(IOptions<JwtSetting> options) : ITokenService
    {
        public (string Token, DateTime ExpiresAt) CreateToken(User user)
        {
            // read the settings issuer jwt etc..
            var jwt = options.Value; // brings back all the jwt setting with the key from user secrets too.
            var expiresAt = DateTime.UtcNow.AddHours(jwt.ExpiresInHours);
            var descriptor = new SecurityTokenDescriptor
            {
                Issuer = jwt.Issuer,
                Audience = jwt.Audience,
                Expires = expiresAt,
                Subject = new ClaimsIdentity(
                [
                    new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                    new Claim(ClaimTypes.Name, user.FullName),
                    new Claim(ClaimTypes.Email, user.Email),
                    new Claim(ClaimTypes.Role, user.Role.Name)
                ]),
                // the signature
                SigningCredentials = new SigningCredentials(
                    new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
                    SecurityAlgorithms.HmacSha256Signature)
            };
            return (new JsonWebTokenHandler().CreateToken(descriptor), expiresAt);
        }
    }
}
