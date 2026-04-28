namespace VehiclePartsSystem.Core.Entities;

public enum LoyaltyTier
{
    Bronze = 0,      // 0 - 4999 points
    Silver = 1,      // 5000 - 14999 points
    Gold = 2         // 15000+ points
}

public class LoyaltyAccount
{
    public int LoyaltyAccountId { get; set; }
    public int CustomerId { get; set; }
    public User? Customer { get; set; }
    public decimal TotalPoints { get; set; } = 0m;
    public LoyaltyTier CurrentTier { get; set; } = LoyaltyTier.Bronze;
    public DateTime CreatedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    public ICollection<LoyaltyTransaction> Transactions { get; set; } = new List<LoyaltyTransaction>();
}
