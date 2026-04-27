namespace VehiclePartsSystem.Core.Entities;

public class PurchaseInvoice
{
    public int InvoiceId { get; set; }
    public int VendorId { get; set; }
    public Vendor? Vendor { get; set; }
    public DateTime Date { get; set; }
    public decimal TotalAmount { get; set; }
    public ICollection<PurchaseInvoiceItem> Items { get; set; } = new List<PurchaseInvoiceItem>();
}
