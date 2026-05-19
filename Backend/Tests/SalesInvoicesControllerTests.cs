using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Api.Controllers;
using VehiclePartsSystem.Api.DTOs;
using VehiclePartsSystem.Api.Services;
using VehiclePartsSystem.Core.Entities;
using VehiclePartsSystem.Infrastructure.Data;
using Xunit;

namespace VehiclePartsSystem.Api.Tests;

public class SalesInvoicesControllerTests
{
    [Fact]
    public async Task Create_ShouldDecreaseStock_AndApplyLoyaltyDiscount_WhenSubtotalExceeds5000()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(databaseName: $"sales_invoice_test_{Guid.NewGuid()}")
            .Options;

        await using var context = new AppDbContext(options);

        var customer = new User
        {
            Name = "Customer A",
            Email = "customer-a@example.com",
            PasswordHash = "hash",
            Role = "Customer",
            IsActive = true
        };

        var staff = new User
        {
            Name = "Staff A",
            Email = "staff-a@example.com",
            PasswordHash = "hash",
            Role = "Staff",
            IsActive = true
        };

        var vendor = new Vendor
        {
            Name = "Vendor A",
            Contact = "111",
            Email = "vendor-a@example.com",
            Address = "HQ"
        };

        var part = new Part
        {
            Name = "Turbo Kit",
            Category = "Engine",
            Description = "Performance kit",
            QuantityInStock = 20,
            SellingPrice = 1200m,
            CostPrice = 900m,
            Vendor = vendor
        };

        context.Users.AddRange(customer, staff);
        context.Parts.Add(part);
        await context.SaveChangesAsync();

        var controller = new SalesInvoicesController(context, new NoOpLowStockNotificationService())
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext
                {
                    User = new ClaimsPrincipal(new ClaimsIdentity(new[]
                    {
                        new Claim("id", staff.Id.ToString()),
                        new Claim(ClaimTypes.Role, "Staff")
                    }, "TestAuth"))
                }
            }
        };

        var dto = new CreateSalesInvoiceDto
        {
            CustomerId = customer.Id,
            IsPaid = true,
            Date = new DateTime(2026, 4, 27, 0, 0, 0, DateTimeKind.Utc),
            Items = new List<CreateSalesInvoiceItemDto>
            {
                new()
                {
                    PartId = part.PartId,
                    Quantity = 5,
                    UnitPrice = 1200m
                }
            }
        };

        var result = await controller.Create(dto);

        var okResult = Assert.IsType<OkObjectResult>(result);
        Assert.NotNull(okResult.Value);

        var updatedPart = await context.Parts.SingleAsync(p => p.PartId == part.PartId);
        Assert.Equal(15, updatedPart.QuantityInStock);

        var savedInvoice = await context.SalesInvoices
            .Include(invoice => invoice.Items)
            .SingleAsync();

        Assert.Equal(customer.Id, savedInvoice.CustomerProfileId);
        Assert.Equal(staff.Id, savedInvoice.StaffId);
        Assert.Equal(5400m, savedInvoice.FinalAmount);
        Assert.Equal("Paid", savedInvoice.PaymentStatus);
        Assert.Single(savedInvoice.Items);

        var item = savedInvoice.Items.Single();
        Assert.Equal(part.PartId, item.PartId);
        Assert.Equal(5, item.Quantity);
        Assert.Equal(1200m, item.UnitPrice);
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
