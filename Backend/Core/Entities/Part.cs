namespace VehiclePartsSystem.Core.Entities;

public class Part
{
    public int PartId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int QuantityInStock { get; set; }
    public decimal SellingPrice { get; set; }
    public decimal CostPrice { get; set; }

    public int VendorId { get; set; }
    public Vendor? Vendor { get; set; }
}
