using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Core.Entities;
using VehiclePartsSystem.Infrastructure.Data;

namespace VehiclePartsSystem.Api.Services;

public class LoyaltyService : ILoyaltyService
{
    private readonly AppDbContext _context;

    // Loyalty tier thresholds
    private const decimal SilverThreshold = 5000m;
    private const decimal GoldThreshold = 15000m;

    // Points configuration
    private const decimal PointsPerRupee = 1m;  // 1 point per rupee spent
    private const decimal DiscountThreshold = 5000m;
    private const decimal DiscountPercentage = 0.10m;  // 10% discount for purchases > 5000

    public LoyaltyService(AppDbContext context)
    {
        _context = context;
    }

    public async Task<(decimal discountAmount, decimal pointsEarned)> CalculatePurchaseDiscountAndPointsAsync(int customerId, decimal subtotal)
    {
        // Calculate discount (10% if purchase > 5000)
        var discountAmount = subtotal > DiscountThreshold ? subtotal * DiscountPercentage : 0m;

        // Calculate points earned (1 point per rupee spent on pre-discount amount)
        var pointsEarned = subtotal * PointsPerRupee;

        return (discountAmount, pointsEarned);
    }

    public async Task RecordLoyaltyTransactionAsync(int customerId, int salesInvoiceId, decimal subtotal, decimal discountAmount)
    {
        var now = DateTime.UtcNow;

        // Get or create loyalty account
        var loyaltyAccount = await _context.LoyaltyAccounts
            .FirstOrDefaultAsync(la => la.CustomerId == customerId);

        if (loyaltyAccount == null)
        {
            loyaltyAccount = new LoyaltyAccount
            {
                CustomerId = customerId,
                TotalPoints = 0m,
                CurrentTier = LoyaltyTier.Bronze,
                CreatedAtUtc = now,
                UpdatedAtUtc = now
            };
            _context.LoyaltyAccounts.Add(loyaltyAccount);
        }

        // Calculate points earned
        var pointsEarned = subtotal * PointsPerRupee;

        // Create transaction record
        var transaction = new LoyaltyTransaction
        {
            LoyaltyAccountId = loyaltyAccount.LoyaltyAccountId == 0 ? 0 : loyaltyAccount.LoyaltyAccountId,
            SalesInvoiceId = salesInvoiceId,
            PointsEarned = pointsEarned,
            PointsRedeemed = 0m,
            Description = $"Purchase Invoice #{salesInvoiceId} - Subtotal: Rs. {subtotal:F2}, Discount: Rs. {discountAmount:F2}",
            CreatedAtUtc = now
        };

        // Update loyalty account points
        loyaltyAccount.TotalPoints += pointsEarned;
        loyaltyAccount.CurrentTier = DetermineTier(loyaltyAccount.TotalPoints);
        loyaltyAccount.UpdatedAtUtc = now;

        _context.LoyaltyAccounts.Update(loyaltyAccount);
        
        // Add transaction after account is tracked
        if (loyaltyAccount.LoyaltyAccountId != 0)
        {
            transaction.LoyaltyAccountId = loyaltyAccount.LoyaltyAccountId;
        }
        
        _context.LoyaltyTransactions.Add(transaction);

        await _context.SaveChangesAsync();
    }

    public async Task<LoyaltyAccount> GetLoyaltyAccountAsync(int customerId)
    {
        var loyaltyAccount = await _context.LoyaltyAccounts
            .Include(la => la.Transactions)
            .FirstOrDefaultAsync(la => la.CustomerId == customerId);

        if (loyaltyAccount == null)
        {
            // Create new loyalty account if doesn't exist
            var now = DateTime.UtcNow;
            loyaltyAccount = new LoyaltyAccount
            {
                CustomerId = customerId,
                TotalPoints = 0m,
                CurrentTier = LoyaltyTier.Bronze,
                CreatedAtUtc = now,
                UpdatedAtUtc = now
            };
            _context.LoyaltyAccounts.Add(loyaltyAccount);
            await _context.SaveChangesAsync();
        }

        return loyaltyAccount;
    }

    public async Task<LoyaltyTier> GetCustomerTierAsync(int customerId)
    {
        var loyaltyAccount = await GetLoyaltyAccountAsync(customerId);
        return loyaltyAccount.CurrentTier;
    }

    private LoyaltyTier DetermineTier(decimal totalPoints)
    {
        if (totalPoints >= GoldThreshold)
            return LoyaltyTier.Gold;
        else if (totalPoints >= SilverThreshold)
            return LoyaltyTier.Silver;
        else
            return LoyaltyTier.Bronze;
    }
}
