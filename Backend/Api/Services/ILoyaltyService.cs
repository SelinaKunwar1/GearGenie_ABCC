using VehiclePartsSystem.Core.Entities;

namespace VehiclePartsSystem.Api.Services;

public interface ILoyaltyService
{
    Task<(decimal discountAmount, decimal pointsEarned)> CalculatePurchaseDiscountAndPointsAsync(int customerId, decimal subtotal);
    Task RecordLoyaltyTransactionAsync(int customerId, int salesInvoiceId, decimal subtotal, decimal discountAmount);
    Task<LoyaltyAccount> GetLoyaltyAccountAsync(int customerId);
    Task<LoyaltyTier> GetCustomerTierAsync(int customerId);
}
