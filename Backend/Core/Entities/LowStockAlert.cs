namespace VehiclePartsSystem.Core.Entities;

public class LowStockAlert
{
    public int LowStockAlertId { get; set; }
    public int PartId { get; set; }
    public Part? Part { get; set; }
    public int QuantityInStock { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
}
