using ClosedXML.Excel;
using BomManagement.Data;
using BomManagement.Models;

namespace BomManagement.Services;

public class ExcelImportService
{
    private readonly BomDbContext _db;

    public ExcelImportService(BomDbContext db) => _db = db;

    public (int Count, List<string> Errors) ImportFromStream(Stream stream, string level)
    {
        var errors = new List<string>();
        var items = new List<BomItem>();
        using var wb = new XLWorkbook(stream);
        var ws = wb.Worksheets.First();
        var lastRow = Math.Min(ws.LastRowUsed()?.RowNumber() ?? 1, 10000);

        // 表头行：Code, Name, Description, Spec, Quantity, Unit, ParentCode
        for (int r = 2; r <= lastRow; r++)
        {
            try
            {
                string GetCell(int c) => ws.Cell(r, c).GetString()?.Trim() ?? "";

                var code = GetCell(1);
                if (string.IsNullOrEmpty(code)) continue;

                var name = GetCell(2);
                var desc = GetCell(3);
                var spec = GetCell(4);
                var qtyStr = GetCell(5);
                decimal? qty = decimal.TryParse(qtyStr, out var v) ? v : null;
                var unit = GetCell(6);
                var parentCode = GetCell(7);

                var item = new BomItem
                {
                    Level = level,
                    Code = code,
                    Name = name,
                    Description = string.IsNullOrEmpty(desc) ? null : desc,
                    Spec = string.IsNullOrEmpty(spec) ? null : spec,
                    Quantity = qty,
                    Unit = string.IsNullOrEmpty(unit) ? null : unit,
                    ParentCode = string.IsNullOrEmpty(parentCode) ? null : parentCode
                };
                items.Add(item);
            }
            catch (Exception ex)
            {
                errors.Add($"Row {r}: {ex.Message}");
            }
        }

        foreach (var item in items)
        {
            var exists = _db.BomItems.Any(x => x.Level == item.Level && x.Code == item.Code);
            if (exists)
            {
                var entity = _db.BomItems.First(x => x.Level == item.Level && x.Code == item.Code);
                entity.Name = item.Name;
                entity.Description = item.Description;
                entity.Spec = item.Spec;
                entity.Quantity = item.Quantity;
                entity.Unit = item.Unit;
                entity.ParentCode = item.ParentCode;
                entity.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                _db.BomItems.Add(item);
            }
        }
        _db.SaveChanges();
        return (items.Count, errors);
    }
}
