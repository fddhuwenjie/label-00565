namespace BomManagement.Models;

public class BomItem
{
    public int Id { get; set; }
    public string Level { get; set; } = "";  // SCS, CODS, ODS, EBOM, PART
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public string? Spec { get; set; }
    public decimal? Quantity { get; set; }
    public string? Unit { get; set; }
    /// <summary>预留：父级ID，用于层级关联与BOM自动生成</summary>
    public int? ParentId { get; set; }
    /// <summary>预留：上级层级编码</summary>
    public string? ParentCode { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
