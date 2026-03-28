using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using BomManagement.Data;
using BomManagement.Models;

namespace BomManagement.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class AuthController : ControllerBase
{
    private readonly BomDbContext _db;
    private readonly IConfiguration _cfg;

    public AuthController(BomDbContext db, IConfiguration cfg)
    {
        _db = db;
        _cfg = cfg;
    }

    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login([FromBody] LoginRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest("用户名和密码必填");

        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Username == req.Username);
        if (user == null || !BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
            return Unauthorized("用户名或密码错误");
        if (user.Status != "active")
            return Unauthorized("账号已被禁用");

        var role = await _db.Roles.AsNoTracking().FirstOrDefaultAsync(r => r.Code == user.Role);
        var permissions = role?.Permissions ?? "";

        var token = GenerateJwt(user);
        return Ok(new LoginResponse
        {
            Token = token,
            Username = user.Username,
            DisplayName = user.DisplayName,
            Role = user.Role,
            Permissions = permissions
        });
    }

    string GenerateJwt(User user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_cfg["Jwt:Key"] ?? "BomManagementSecretKey2024Minimum32Chars!"));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(ClaimTypes.Role, user.Role)
        };
        var exp = DateTime.UtcNow.AddDays(7);
        var token = new JwtSecurityToken(
            issuer: _cfg["Jwt:Issuer"] ?? "BomManagement",
            audience: _cfg["Jwt:Audience"] ?? "BomManagement",
            claims,
            expires: exp,
            signingCredentials: creds
        );
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
