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
public class RoleController : ControllerBase
{
    private readonly BomDbContext _db;
    private readonly PermissionService _perm;

    public RoleController(BomDbContext db, PermissionService perm) { _db = db; _perm = perm; }

    [HttpGet]
    public async Task<ActionResult<List<RoleDto>>> GetAll()
    {
        if (!await _perm.HasPermission(User, "role:view")) return Forbid();
        var roles = await _db.Roles.AsNoTracking().ToListAsync();
        var userCounts = await _db.Users.GroupBy(u => u.Role).Select(g => new { Role = g.Key, Count = g.Count() }).ToListAsync();
        return Ok(roles.Select(r => new RoleDto { Id = r.Id, Code = r.Code, Name = r.Name, Description = r.Description, Permissions = r.Permissions, UserCount = userCounts.FirstOrDefault(c => c.Role == r.Code)?.Count ?? 0 }));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<RoleDto>> Get(int id)
    {
        if (!await _perm.HasPermission(User, "role:view")) return Forbid();
        var r = await _db.Roles.FindAsync(id);
        if (r == null) return NotFound();
        var cnt = await _db.Users.CountAsync(u => u.Role == r.Code);
        return Ok(new RoleDto { Id = r.Id, Code = r.Code, Name = r.Name, Description = r.Description, Permissions = r.Permissions, UserCount = cnt });
    }

    [HttpPost]
    public async Task<ActionResult<RoleDto>> Create([FromBody] RoleRequest req)
    {
        if (!await _perm.HasPermission(User, "role:add")) return Forbid();
        if (string.IsNullOrWhiteSpace(req.Code) || string.IsNullOrWhiteSpace(req.Name)) return BadRequest("角色标识和名称必填");
        if (await _db.Roles.AnyAsync(r => r.Code == req.Code)) return BadRequest("角色标识已存在");
        var role = new Role { Code = req.Code.Trim(), Name = req.Name.Trim(), Description = req.Description?.Trim() ?? "", Permissions = req.Permissions ?? "" };
        _db.Roles.Add(role);
        await _db.SaveChangesAsync();
        return Ok(new RoleDto { Id = role.Id, Code = role.Code, Name = role.Name, Description = role.Description, Permissions = role.Permissions, UserCount = 0 });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] RoleRequest req)
    {
        if (!await _perm.HasPermission(User, "role:edit")) return Forbid();
        var role = await _db.Roles.FindAsync(id);
        if (role == null) return NotFound();
        if (!string.IsNullOrWhiteSpace(req.Name)) role.Name = req.Name.Trim();
        if (req.Description != null) role.Description = req.Description.Trim();
        if (req.Permissions != null) role.Permissions = req.Permissions;
        await _db.SaveChangesAsync();
        return Ok(new RoleDto { Id = role.Id, Code = role.Code, Name = role.Name, Description = role.Description, Permissions = role.Permissions });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        if (!await _perm.HasPermission(User, "role:delete")) return Forbid();
        var role = await _db.Roles.FindAsync(id);
        if (role == null) return NotFound();
        if (role.Code == "admin") return BadRequest("不能删除管理员角色");
        var usersWithRole = await _db.Users.CountAsync(u => u.Role == role.Code);
        if (usersWithRole > 0) return BadRequest($"该角色下还有 {usersWithRole} 个用户，请先移除");
        _db.Roles.Remove(role);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public class RoleDto { public int Id { get; set; } public string Code { get; set; } = ""; public string Name { get; set; } = ""; public string Description { get; set; } = ""; public string Permissions { get; set; } = ""; public int UserCount { get; set; } }
public class RoleRequest { public string Code { get; set; } = ""; public string Name { get; set; } = ""; public string? Description { get; set; } public string? Permissions { get; set; } }
