namespace VehiclePartsSystem.Core.Entities;

public class LoyaltyTransaction
{
    public int LoyaltyTransactionId { get; set; }
    public int LoyaltyAccountId { get; set; }
    public LoyaltyAccount? LoyaltyAccount { get; set; }
    public int? SalesInvoiceId { get; set; }
    public SalesInvoice? SalesInvoice { get; set; }
    public decimal PointsEarned { get; set; }
    public decimal PointsRedeemed { get; set; } = 0m;
    public string Description { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
}
