namespace VehiclePartsSystem.Core.Entities;

public class SalesInvoice
{
    public int InvoiceId { get; set; }
    public int CustomerId { get; set; }
    public User? Customer { get; set; }
    public int StaffId { get; set; }
    public User? Staff { get; set; }
    public DateTime Date { get; set; }
    public decimal TotalAmount { get; set; }
    public bool IsPaid { get; set; }
    public ICollection<SalesInvoiceItem> Items { get; set; } = new List<SalesInvoiceItem>();
}
