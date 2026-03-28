using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using BomManagement.Data;

namespace BomManagement.Services;

public class PermissionService
{
    private readonly BomDbContext _db;

    public PermissionService(BomDbContext db) => _db = db;

    public async Task<bool> HasPermission(ClaimsPrincipal user, string permission)
    {
        var roleClaim = user.FindFirst(ClaimTypes.Role)?.Value;
        if (string.IsNullOrEmpty(roleClaim)) return false;
        
        // admin 拥有所有权限
        if (roleClaim == "admin") return true;
        
        var role = await _db.Roles.AsNoTracking().FirstOrDefaultAsync(r => r.Code == roleClaim);
        if (role == null) return false;
        
        var perms = (role.Permissions ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries);
        return perms.Contains(permission);
    }

    public async Task<string[]> GetPermissions(ClaimsPrincipal user)
    {
        var roleClaim = user.FindFirst(ClaimTypes.Role)?.Value;
        if (string.IsNullOrEmpty(roleClaim)) return Array.Empty<string>();
        
        var role = await _db.Roles.AsNoTracking().FirstOrDefaultAsync(r => r.Code == roleClaim);
        if (role == null) return Array.Empty<string>();
        
        return (role.Permissions ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries);
    }
}
