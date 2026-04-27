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
[Authorize(Roles = "Admin")]
public class PurchaseInvoicesController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ILowStockNotificationService _lowStockNotificationService;
    private readonly IPurchaseInvoiceEmailService _purchaseInvoiceEmailService;

    public PurchaseInvoicesController(AppDbContext context, ILowStockNotificationService lowStockNotificationService, IPurchaseInvoiceEmailService purchaseInvoiceEmailService)
    {
        _context = context;
        _lowStockNotificationService = lowStockNotificationService;
        _purchaseInvoiceEmailService = purchaseInvoiceEmailService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var invoices = await _context.PurchaseInvoices
            .AsNoTracking()
            .Include(invoice => invoice.Vendor)
            .Include(invoice => invoice.Items)
            .ThenInclude(item => item.Part)
            .OrderByDescending(invoice => invoice.Date)
            .ThenByDescending(invoice => invoice.InvoiceId)
            .Select(invoice => new
            {
                invoice.InvoiceId,
                invoice.VendorId,
                VendorName = invoice.Vendor != null ? invoice.Vendor.Name : string.Empty,
                invoice.Date,
                invoice.TotalAmount,
                Items = invoice.Items.Select(item => new
                {
                    item.PurchaseInvoiceItemId,
                    item.PartId,
                    PartName = item.Part != null ? item.Part.Name : string.Empty,
                    item.Quantity,
                    item.UnitCost
                })
            })
            .ToListAsync();

        return Ok(invoices);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreatePurchaseInvoiceDto dto)
    {
        if (dto.Items.Count == 0)
        {
            return BadRequest("At least one invoice item is required.");
        }

        var vendorExists = await _context.Vendors.AnyAsync(v => v.VendorId == dto.VendorId);
        if (!vendorExists)
        {
            return BadRequest("Vendor does not exist.");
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
        var totalAmount = dto.Items.Sum(item => item.Quantity * item.UnitCost);

        var invoice = new PurchaseInvoice
        {
            VendorId = dto.VendorId,
            Date = dto.Date == default ? DateTime.UtcNow : dto.Date,
            TotalAmount = totalAmount,
            Items = dto.Items.Select(item => new PurchaseInvoiceItem
            {
                PartId = item.PartId,
                Quantity = item.Quantity,
                UnitCost = item.UnitCost
            }).ToList()
        };

        _context.PurchaseInvoices.Add(invoice);

        foreach (var item in dto.Items)
        {
            var part = partMap[item.PartId];
            part.QuantityInStock += item.Quantity;
            part.CostPrice = item.UnitCost;
        }

        await _context.SaveChangesAsync();
        await _lowStockNotificationService.RefreshAlertsForPartsAsync(dto.Items.Select(item => item.PartId));

        // Send invoice email to vendor
        await _purchaseInvoiceEmailService.SendInvoiceEmailAsync(invoice);

        return Ok(new
        {
            invoice.InvoiceId,
            invoice.VendorId,
            invoice.Date,
            invoice.TotalAmount,
            Items = invoice.Items.Select(item => new
            {
                item.PurchaseInvoiceItemId,
                item.PartId,
                item.Quantity,
                item.UnitCost
            })
        });
    }

    [HttpPost("{id}/resend-email")]
    public async Task<IActionResult> ResendInvoiceEmail(int id)
    {
        var invoice = await _context.PurchaseInvoices
            .Where(i => i.InvoiceId == id)
            .Include(i => i.Vendor)
            .Include(i => i.Items)
            .ThenInclude(item => item.Part)
            .FirstOrDefaultAsync();

        if (invoice == null)
        {
            return NotFound("Invoice not found.");
        }

        await _purchaseInvoiceEmailService.SendInvoiceEmailAsync(invoice);

        return Ok(new { message = "Invoice email sent successfully." });
    }
}
