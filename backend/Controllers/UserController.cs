using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using BomManagement.Data;
using BomManagement.Models;
using BomManagement.Services;

namespace BomManagement.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UserController : ControllerBase
{
    private readonly BomDbContext _db;
    private readonly PermissionService _perm;

    public UserController(BomDbContext db, PermissionService perm) { _db = db; _perm = perm; }

    [HttpGet]
    public async Task<ActionResult<List<UserDto>>> GetAll()
    {
        if (!await _perm.HasPermission(User, "user:view")) return Forbid();
        var users = await _db.Users.AsNoTracking()
            .Select(u => new UserDto { Id = u.Id, Username = u.Username, DisplayName = u.DisplayName, Role = u.Role, Status = u.Status })
            .ToListAsync();
        return Ok(users);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<UserDto>> Get(int id)
    {
        if (!await _perm.HasPermission(User, "user:view")) return Forbid();
        var u = await _db.Users.FindAsync(id);
        if (u == null) return NotFound();
        return Ok(new UserDto { Id = u.Id, Username = u.Username, DisplayName = u.DisplayName, Role = u.Role, Status = u.Status });
    }

    [HttpPost]
    public async Task<ActionResult<UserDto>> Create([FromBody] CreateUserRequest req)
    {
        if (!await _perm.HasPermission(User, "user:add")) return Forbid();
        if (string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.Password))
            return BadRequest("用户名和密码必填");
        if (await _db.Users.AnyAsync(u => u.Username == req.Username))
            return BadRequest("用户名已存在");

        var user = new User
        {
            Username = req.Username.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password),
            DisplayName = req.DisplayName?.Trim() ?? req.Username.Trim(),
            Role = req.Role ?? "user",
            Status = "active"
        };
        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        return Ok(new UserDto { Id = user.Id, Username = user.Username, DisplayName = user.DisplayName, Role = user.Role, Status = user.Status });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateUserRequest req)
    {
        if (!await _perm.HasPermission(User, "user:edit")) return Forbid();
        var user = await _db.Users.FindAsync(id);
        if (user == null) return NotFound();
        if (!string.IsNullOrWhiteSpace(req.DisplayName)) user.DisplayName = req.DisplayName.Trim();
        if (!string.IsNullOrWhiteSpace(req.Role)) user.Role = req.Role;
        if (!string.IsNullOrWhiteSpace(req.Status)) user.Status = req.Status;
        if (!string.IsNullOrWhiteSpace(req.Password)) user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password);
        await _db.SaveChangesAsync();
        return Ok(new UserDto { Id = user.Id, Username = user.Username, DisplayName = user.DisplayName, Role = user.Role, Status = user.Status });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        if (!await _perm.HasPermission(User, "user:delete")) return Forbid();
        var user = await _db.Users.FindAsync(id);
        if (user == null) return NotFound();
        if (user.Username == "admin") return BadRequest("不能删除管理员账号");
        _db.Users.Remove(user);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public class UserDto { public int Id { get; set; } public string Username { get; set; } = ""; public string DisplayName { get; set; } = ""; public string Role { get; set; } = ""; public string Status { get; set; } = "active"; }
public class CreateUserRequest { public string Username { get; set; } = ""; public string Password { get; set; } = ""; public string? DisplayName { get; set; } public string? Role { get; set; } }
public class UpdateUserRequest { public string? DisplayName { get; set; } public string? Role { get; set; } public string? Status { get; set; } public string? Password { get; set; } }
