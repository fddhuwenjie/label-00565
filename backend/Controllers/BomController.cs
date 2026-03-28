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
public class BomController : ControllerBase
{
    private readonly BomDbContext _db;
    private readonly ExcelImportService _excel;
    private readonly PermissionService _perm;

    public BomController(BomDbContext db, ExcelImportService excel, PermissionService perm)
    {
        _db = db;
        _excel = excel;
        _perm = perm;
    }

    [HttpGet]
    public async Task<ActionResult<List<BomItemDto>>> Get([FromQuery] string? level, [FromQuery] string? keyword)
    {
        if (!await _perm.HasPermission(User, "bom:view")) return Forbid();
        var q = _db.BomItems.AsNoTracking();
        if (!string.IsNullOrEmpty(level)) q = q.Where(x => x.Level == level);
        if (!string.IsNullOrEmpty(keyword))
        {
            var k = keyword.ToLower();
            q = q.Where(x => x.Code.ToLower().Contains(k) || x.Name.ToLower().Contains(k));
        }
        var list = await q.OrderBy(x => x.Level).ThenBy(x => x.Code)
            .Select(x => new BomItemDto
            {
                Id = x.Id,
                Level = x.Level,
                Code = x.Code,
                Name = x.Name,
                Description = x.Description,
                Spec = x.Spec,
                Quantity = x.Quantity,
                Unit = x.Unit,
                ParentId = x.ParentId,
                ParentCode = x.ParentCode
            }).ToListAsync();
        return Ok(list);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<BomItemDto>> GetById(int id)
    {
        if (!await _perm.HasPermission(User, "bom:view")) return Forbid();
        var item = await _db.BomItems.FindAsync(id);
        if (item == null) return NotFound();
        return Ok(ToDto(item));
    }

    [HttpPost]
    public async Task<ActionResult<BomItemDto>> Create([FromBody] BomItemDto dto)
    {
        if (!await _perm.HasPermission(User, "bom:add")) return Forbid();
        if (string.IsNullOrWhiteSpace(dto.Code)) return BadRequest("Code is required");
        var level = (dto.Level ?? "").ToUpper();
        if (!new[] { "SCS", "CODS", "ODS", "EBOM", "PART" }.Contains(level))
            return BadRequest("Level must be SCS, CODS, ODS, EBOM or PART");

        var exists = await _db.BomItems.AnyAsync(x => x.Level == level && x.Code == dto.Code.Trim());
        if (exists) return Conflict("Code already exists");

        var item = new BomItem
        {
            Level = level,
            Code = dto.Code.Trim(),
            Name = dto.Name ?? "",
            Description = dto.Description,
            Spec = dto.Spec,
            Quantity = dto.Quantity,
            Unit = dto.Unit,
            ParentCode = dto.ParentCode,
            ParentId = dto.ParentId
        };
        _db.BomItems.Add(item);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = item.Id }, ToDto(item));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<BomItemDto>> Update(int id, [FromBody] BomItemDto dto)
    {
        if (!await _perm.HasPermission(User, "bom:edit")) return Forbid();
        var item = await _db.BomItems.FindAsync(id);
        if (item == null) return NotFound();

        item.Name = dto.Name ?? item.Name;
        item.Description = dto.Description;
        item.Spec = dto.Spec;
        item.Quantity = dto.Quantity;
        item.Unit = dto.Unit;
        item.ParentCode = dto.ParentCode;
        item.ParentId = dto.ParentId;
        item.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return Ok(ToDto(item));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        if (!await _perm.HasPermission(User, "bom:delete")) return Forbid();
        var item = await _db.BomItems.FindAsync(id);
        if (item == null) return NotFound();
        _db.BomItems.Remove(item);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("import/{level}")]
    public async Task<ActionResult<object>> Import(string level, IFormFile file)
    {
        if (!await _perm.HasPermission(User, "bom:import")) return Forbid();
        if (file == null) return BadRequest("No file");
        var l = level.ToUpper();
        if (!new[] { "SCS", "CODS", "ODS", "EBOM", "PART" }.Contains(l))
            return BadRequest("Level must be SCS, CODS, ODS, EBOM or PART");

        using var stream = file.OpenReadStream();
        var (count, errors) = _excel.ImportFromStream(stream, l);
        return Ok(new { imported = count, errors });
    }

    [HttpGet("levels")]
    public ActionResult<string[]> GetLevels() =>
        Ok(new[] { "SCS", "CODS", "ODS", "EBOM", "PART" });

    static BomItemDto ToDto(BomItem x) => new()
    {
        Id = x.Id, Level = x.Level, Code = x.Code, Name = x.Name,
        Description = x.Description, Spec = x.Spec, Quantity = x.Quantity, Unit = x.Unit,
        ParentId = x.ParentId, ParentCode = x.ParentCode
    };
}
