using VehiclePartsSystem.Core.Entities;

namespace VehiclePartsSystem.Api.DTOs;

public class LoyaltyAccountDto
{
    public int LoyaltyAccountId { get; set; }
    public decimal TotalPoints { get; set; }
    public string CurrentTier { get; set; } = string.Empty;
    public decimal PointsToNextTier { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
}

public class LoyaltyTransactionDto
{
    public int LoyaltyTransactionId { get; set; }
    public int? SalesInvoiceId { get; set; }
    public decimal PointsEarned { get; set; }
    public decimal PointsRedeemed { get; set; }
    public string Description { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; }
}

public class LoyaltyInfoDto
{
    public string TierName { get; set; } = string.Empty;
    public decimal TotalPoints { get; set; }
    public decimal PointsToNextTier { get; set; }
    public decimal DiscountPercentage { get; set; }
    public string TierBenefits { get; set; } = string.Empty;
}
