using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VehiclePartsSystem.Api.DTOs;
using VehiclePartsSystem.Api.Services;
using VehiclePartsSystem.Core.Entities;

namespace VehiclePartsSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Customer")]
public class LoyaltyController : ControllerBase
{
    private readonly ILoyaltyService _loyaltyService;

    public LoyaltyController(ILoyaltyService loyaltyService)
    {
        _loyaltyService = loyaltyService;
    }

    [HttpGet("account")]
    public async Task<IActionResult> GetMyLoyaltyAccount()
    {
        var customerId = GetCurrentCustomerId();
        if (customerId == null)
        {
            return Unauthorized("Invalid customer identity.");
        }

        var loyaltyAccount = await _loyaltyService.GetLoyaltyAccountAsync(customerId.Value);

        var pointsToNextTier = GetPointsToNextTier(loyaltyAccount.CurrentTier, loyaltyAccount.TotalPoints);

        var dto = new LoyaltyAccountDto
        {
            LoyaltyAccountId = loyaltyAccount.LoyaltyAccountId,
            TotalPoints = loyaltyAccount.TotalPoints,
            CurrentTier = loyaltyAccount.CurrentTier.ToString(),
            PointsToNextTier = pointsToNextTier,
            CreatedAtUtc = loyaltyAccount.CreatedAtUtc,
            UpdatedAtUtc = loyaltyAccount.UpdatedAtUtc
        };

        return Ok(dto);
    }

    [HttpGet("info")]
    public async Task<IActionResult> GetLoyaltyInfo()
    {
        var customerId = GetCurrentCustomerId();
        if (customerId == null)
        {
            return Unauthorized("Invalid customer identity.");
        }

        var tier = await _loyaltyService.GetCustomerTierAsync(customerId.Value);
        var loyaltyAccount = await _loyaltyService.GetLoyaltyAccountAsync(customerId.Value);

        var tierBenefits = GetTierBenefits(tier);
        var pointsToNextTier = GetPointsToNextTier(tier, loyaltyAccount.TotalPoints);

        var dto = new LoyaltyInfoDto
        {
            TierName = tier.ToString(),
            TotalPoints = loyaltyAccount.TotalPoints,
            PointsToNextTier = pointsToNextTier,
            DiscountPercentage = tier switch
            {
                LoyaltyTier.Bronze => 10m,  // Base discount for purchases > 5000
                LoyaltyTier.Silver => 12m,  // 12% discount for Silver tier
                LoyaltyTier.Gold => 15m,    // 15% discount for Gold tier
                _ => 10m
            },
            TierBenefits = tierBenefits
        };

        return Ok(dto);
    }

    [HttpGet("transactions")]
    public async Task<IActionResult> GetTransactionHistory()
    {
        var customerId = GetCurrentCustomerId();
        if (customerId == null)
        {
            return Unauthorized("Invalid customer identity.");
        }

        var loyaltyAccount = await _loyaltyService.GetLoyaltyAccountAsync(customerId.Value);

        var transactions = loyaltyAccount.Transactions
            .OrderByDescending(t => t.CreatedAtUtc)
            .Select(t => new LoyaltyTransactionDto
            {
                LoyaltyTransactionId = t.LoyaltyTransactionId,
                SalesInvoiceId = t.SalesInvoiceId,
                PointsEarned = t.PointsEarned,
                PointsRedeemed = t.PointsRedeemed,
                Description = t.Description,
                CreatedAtUtc = t.CreatedAtUtc
            })
            .ToList();

        return Ok(transactions);
    }

    [HttpGet("tier-benefits")]
    public IActionResult GetTierBenefits()
    {
        return Ok(new
        {
            bronze = new
            {
                tier = "Bronze",
                minPoints = 0,
                maxPoints = 4999,
                discountPercentage = 10,
                benefits = new[] { "10% discount on purchases over Rs 5000" }
            },
            silver = new
            {
                tier = "Silver",
                minPoints = 5000,
                maxPoints = 14999,
                discountPercentage = 12,
                benefits = new[] { "12% discount on purchases over Rs 5000", "Free delivery on orders over Rs 2000" }
            },
            gold = new
            {
                tier = "Gold",
                minPoints = 15000,
                maxPoints = -1,
                discountPercentage = 15,
                benefits = new[] { "15% discount on purchases over Rs 5000", "Free delivery on all orders", "Priority customer support", "Exclusive early access to new parts" }
            }
        });
    }

    private int? GetCurrentCustomerId()
    {
        var idClaim = User.FindFirst("id")?.Value ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.TryParse(idClaim, out var id) ? id : null;
    }

    private decimal GetPointsToNextTier(LoyaltyTier currentTier, decimal currentPoints)
    {
        return currentTier switch
        {
            LoyaltyTier.Bronze => Math.Max(0, 5000m - currentPoints),
            LoyaltyTier.Silver => Math.Max(0, 15000m - currentPoints),
            LoyaltyTier.Gold => 0,  // Gold is the highest tier
            _ => 5000m
        };
    }

    private string GetTierBenefits(LoyaltyTier tier)
    {
        return tier switch
        {
            LoyaltyTier.Bronze => "10% discount on purchases over Rs 5000",
            LoyaltyTier.Silver => "12% discount on purchases over Rs 5000, Free delivery on orders over Rs 2000",
            LoyaltyTier.Gold => "15% discount on purchases over Rs 5000, Free delivery on all orders, Priority support, Early access to new parts",
            _ => "Standard benefits"
        };
    }
}
