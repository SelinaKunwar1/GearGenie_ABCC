namespace VehiclePartsSystem.Core.Entities;

public class PurchaseInvoiceItem
{
    public int PurchaseInvoiceItemId { get; set; }
    public int InvoiceId { get; set; }
    public PurchaseInvoice? Invoice { get; set; }
    public int PartId { get; set; }
    public Part? Part { get; set; }
    public int Quantity { get; set; }
    public decimal UnitCost { get; set; }
}
