namespace BomManagement.Models;

public class BomItemDto
{
    public int Id { get; set; }
    public string Level { get; set; } = "";
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public string? Spec { get; set; }
    public decimal? Quantity { get; set; }
    public string? Unit { get; set; }
    public int? ParentId { get; set; }
    public string? ParentCode { get; set; }
}
