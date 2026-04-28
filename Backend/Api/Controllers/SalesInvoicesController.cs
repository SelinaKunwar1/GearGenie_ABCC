using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Api.DTOs;
using VehiclePartsSystem.Api.Services;
using VehiclePartsSystem.Core.Entities;
using VehiclePartsSystem.Infrastructure.Data;

namespace VehiclePartsSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Staff")]
public class SalesInvoicesController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ILowStockNotificationService _lowStockNotificationService;
    private readonly ISalesInvoiceEmailService _salesInvoiceEmailService;
    private readonly ILoyaltyService _loyaltyService;

    public SalesInvoicesController(AppDbContext context, ILowStockNotificationService lowStockNotificationService, ISalesInvoiceEmailService salesInvoiceEmailService, ILoyaltyService loyaltyService)
    {
        _context = context;
        _lowStockNotificationService = lowStockNotificationService;
        _salesInvoiceEmailService = salesInvoiceEmailService;
        _loyaltyService = loyaltyService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var staffId = GetCurrentStaffId();
        if (staffId == null)
        {
            return Unauthorized("Invalid staff identity.");
        }

        var invoices = await _context.SalesInvoices
            .AsNoTracking()
            .Where(invoice => invoice.StaffId == staffId)
            .Include(invoice => invoice.Customer)
            .Include(invoice => invoice.Items)
            .ThenInclude(item => item.Part)
            .OrderByDescending(invoice => invoice.Date)
            .ThenByDescending(invoice => invoice.InvoiceId)
            .Select(invoice => new
            {
                invoice.InvoiceId,
                invoice.CustomerId,
                CustomerName = invoice.Customer != null ? invoice.Customer.Name : string.Empty,
                invoice.StaffId,
                invoice.Date,
                invoice.TotalAmount,
                invoice.IsPaid,
                Items = invoice.Items.Select(item => new
                {
                    item.SalesInvoiceItemId,
                    item.PartId,
                    PartName = item.Part != null ? item.Part.Name : string.Empty,
                    item.Quantity,
                    item.UnitPrice
                })
            })
            .ToListAsync();

        return Ok(invoices);
    }

    [HttpGet("customers")]
    public async Task<IActionResult> GetCustomers()
    {
        var customers = await _context.Users
            .Where(user => user.Role == "Customer" && user.IsActive)
            .OrderBy(user => user.Name)
            .Select(user => new
            {
                user.Id,
                user.Name,
                user.Email
            })
            .ToListAsync();

        return Ok(customers);
    }

    [HttpGet("parts")]
    public async Task<IActionResult> GetParts()
    {
        var parts = await _context.Parts
            .OrderBy(part => part.Name)
            .Select(part => new
            {
                part.PartId,
                part.Name,
                part.QuantityInStock,
                part.SellingPrice
            })
            .ToListAsync();

        return Ok(parts);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateSalesInvoiceDto dto)
    {
        if (dto.Items.Count == 0)
        {
            return BadRequest("At least one sales item is required.");
        }

        var staffId = GetCurrentStaffId();
        if (staffId == null)
        {
            return Unauthorized("Invalid staff identity.");
        }

        var customerExists = await _context.Users.AnyAsync(user => user.Id == dto.CustomerId && user.Role == "Customer");
        if (!customerExists)
        {
            return BadRequest("Customer does not exist.");
        }

        var partIds = dto.Items.Select(item => item.PartId).Distinct().ToList();
        var parts = await _context.Parts
            .Where(part => partIds.Contains(part.PartId))
            .ToListAsync();

        if (parts.Count != partIds.Count)
        {
            return BadRequest("One or more parts do not exist.");
        }

        var partMap = parts.ToDictionary(part => part.PartId);

        foreach (var item in dto.Items)
        {
            var part = partMap[item.PartId];
            if (part.QuantityInStock < item.Quantity)
            {
                return BadRequest($"Insufficient stock for part '{part.Name}'. Available: {part.QuantityInStock}.");
            }
        }

        var subTotal = dto.Items.Sum(item => item.Quantity * item.UnitPrice);
        
        // Calculate discount and points using loyalty service
        var (discountAmount, pointsEarned) = await _loyaltyService.CalculatePurchaseDiscountAndPointsAsync(dto.CustomerId, subTotal);
        var totalAmount = subTotal - discountAmount;

        var invoice = new SalesInvoice
        {
            CustomerId = dto.CustomerId,
            StaffId = staffId.Value,
            Date = dto.Date == default ? DateTime.UtcNow : dto.Date,
            TotalAmount = totalAmount,
            IsPaid = dto.IsPaid,
            Items = dto.Items.Select(item => new SalesInvoiceItem
            {
                PartId = item.PartId,
                Quantity = item.Quantity,
                UnitPrice = item.UnitPrice
            }).ToList()
        };

        _context.SalesInvoices.Add(invoice);

        foreach (var item in dto.Items)
        {
            var part = partMap[item.PartId];
            part.QuantityInStock -= item.Quantity;
        }

        await _context.SaveChangesAsync();
        
        // Record loyalty transaction
        await _loyaltyService.RecordLoyaltyTransactionAsync(dto.CustomerId, invoice.InvoiceId, subTotal, discountAmount);
        
        await _lowStockNotificationService.RefreshAlertsForPartsAsync(partIds);
        
        // Send invoice email to customer
        await _salesInvoiceEmailService.SendInvoiceEmailAsync(invoice);

        return Ok(new
        {
            invoice.InvoiceId,
            invoice.CustomerId,
            invoice.StaffId,
            invoice.Date,
            SubTotal = subTotal,
            DiscountAmount = discountAmount,
            invoice.TotalAmount,
            invoice.IsPaid,
            PointsEarned = pointsEarned,
            Items = invoice.Items.Select(item => new
            {
                item.SalesInvoiceItemId,
                item.PartId,
                item.Quantity,
                item.UnitPrice
            })
        });
    }

    [HttpPost("{id}/resend-email")]
    public async Task<IActionResult> ResendInvoiceEmail(int id)
    {
        var staffId = GetCurrentStaffId();
        if (staffId == null)
        {
            return Unauthorized("Invalid staff identity.");
        }

        var invoice = await _context.SalesInvoices
            .Where(i => i.InvoiceId == id && i.StaffId == staffId.Value)
            .Include(i => i.Customer)
            .Include(i => i.Items)
            .ThenInclude(item => item.Part)
            .FirstOrDefaultAsync();

        if (invoice == null)
        {
            return NotFound("Invoice not found.");
        }

        await _salesInvoiceEmailService.SendInvoiceEmailAsync(invoice);

        return Ok(new { message = "Invoice email sent successfully." });
    }

    private int? GetCurrentStaffId()
    {
        var idClaim = User.FindFirst("id")?.Value ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.TryParse(idClaim, out var id) ? id : null;
    }
}
