using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Api.Controllers;
using VehiclePartsSystem.Api.DTOs;
using VehiclePartsSystem.Api.Services;
using VehiclePartsSystem.Core.Entities;
using VehiclePartsSystem.Infrastructure.Data;
using Xunit;

namespace VehiclePartsSystem.Api.Tests;

public class PurchaseInvoicesControllerTests
{
    [Fact]
    public async Task Create_ShouldIncreaseStock_AndPersistInvoice()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(databaseName: $"purchase_invoice_test_{Guid.NewGuid()}")
            .Options;

        await using var context = new AppDbContext(options);

        var vendor = new Vendor
        {
            Name = "Vendor One",
            Contact = "555-1111",
            Email = "vendor1@example.com",
            Address = "Main St"
        };

        var part = new Part
        {
            Name = "Brake Pad",
            Category = "Brakes",
            Description = "Ceramic pad",
            QuantityInStock = 5,
            SellingPrice = 75m,
            CostPrice = 40m,
            Vendor = vendor
        };

        context.Vendors.Add(vendor);
        context.Parts.Add(part);
        await context.SaveChangesAsync();

        var controller = new PurchaseInvoicesController(context, new NoOpLowStockNotificationService());

        var dto = new CreatePurchaseInvoiceDto
        {
            VendorId = vendor.VendorId,
            Date = new DateTime(2026, 4, 27, 0, 0, 0, DateTimeKind.Utc),
            Items = new List<CreatePurchaseInvoiceItemDto>
            {
                new()
                {
                    PartId = part.PartId,
                    Quantity = 3,
                    UnitCost = 45m
                }
            }
        };

        var result = await controller.Create(dto);

        var okResult = Assert.IsType<OkObjectResult>(result);
        Assert.NotNull(okResult.Value);

        var updatedPart = await context.Parts.SingleAsync(p => p.PartId == part.PartId);
        Assert.Equal(8, updatedPart.QuantityInStock);
        Assert.Equal(45m, updatedPart.CostPrice);

        var savedInvoice = await context.PurchaseInvoices
            .Include(invoice => invoice.Items)
            .SingleAsync();

        Assert.Equal(vendor.VendorId, savedInvoice.VendorId);
        Assert.Equal(new DateTime(2026, 4, 27, 0, 0, 0, DateTimeKind.Utc), savedInvoice.Date);
        Assert.Equal(135m, savedInvoice.TotalAmount);
        Assert.Single(savedInvoice.Items);

        var item = savedInvoice.Items.Single();
        Assert.Equal(part.PartId, item.PartId);
        Assert.Equal(3, item.Quantity);
        Assert.Equal(45m, item.UnitCost);
    }

    private sealed class NoOpLowStockNotificationService : ILowStockNotificationService
    {
        public Task RefreshAlertsForPartsAsync(IEnumerable<int> partIds)
        {
            return Task.CompletedTask;
        }

        public Task RemoveAlertsForPartAsync(int partId)
        {
            return Task.CompletedTask;
        }
    }
}
