namespace VehiclePartsSystem.Core.Entities;

public class SalesInvoiceItem
{
    public int SalesInvoiceItemId { get; set; }
    public int SalesInvoiceId { get; set; }
    public SalesInvoice? SalesInvoice { get; set; }
    public int PartId { get; set; }
    public Part? Part { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
}
