namespace VehiclePartsSystem.Core.Entities;

public class SalesInvoice
{
    public int SalesInvoiceId { get; set; }
    public int CustomerProfileId { get; set; }
    public User? Customer { get; set; }
    public int StaffId { get; set; }
    public User? Staff { get; set; }
    public DateTime InvoiceDate { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal DiscountApplied { get; set; }
    public decimal FinalAmount { get; set; }
    public string PaymentStatus { get; set; } = "Unpaid";
    public ICollection<SalesInvoiceItem> Items { get; set; } = new List<SalesInvoiceItem>();
}
