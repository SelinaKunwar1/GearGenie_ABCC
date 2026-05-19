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

    public SalesInvoicesController(AppDbContext context, ILowStockNotificationService lowStockNotificationService)
    {
        _context = context;
        _lowStockNotificationService = lowStockNotificationService;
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
            .OrderByDescending(invoice => invoice.InvoiceDate)
            .ThenByDescending(invoice => invoice.SalesInvoiceId)
            .Select(invoice => new
            {
                salesInvoiceId = invoice.SalesInvoiceId,
                customerId = invoice.CustomerProfileId,
                customerName = invoice.Customer != null ? invoice.Customer.Name : string.Empty,
                staffId = invoice.StaffId,
                invoiceDate = invoice.InvoiceDate,
                totalAmount = invoice.TotalAmount,
                discountApplied = invoice.DiscountApplied,
                finalAmount = invoice.FinalAmount,
                isPaid = invoice.PaymentStatus == "Paid",
                paymentStatus = invoice.PaymentStatus,
                items = invoice.Items.Select(item => new
                {
                    item.SalesInvoiceItemId,
                    item.PartId,
                    partName = item.Part != null ? item.Part.Name : string.Empty,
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
        var discount = subTotal > 5000m ? subTotal * 0.10m : 0m;
        var finalAmount = subTotal - discount;

        var invoice = new SalesInvoice
        {
            CustomerProfileId = dto.CustomerId,
            StaffId = staffId.Value,
            InvoiceDate = dto.Date == default ? DateTime.UtcNow : dto.Date,
            TotalAmount = subTotal,
            DiscountApplied = discount,
            FinalAmount = finalAmount,
            PaymentStatus = dto.IsPaid ? "Paid" : "Unpaid",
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
        await _lowStockNotificationService.RefreshAlertsForPartsAsync(partIds);

        return Ok(new
        {
            invoiceId = invoice.SalesInvoiceId,
            customerId = invoice.CustomerProfileId,
            staffId = invoice.StaffId,
            date = invoice.InvoiceDate,
            SubTotal = subTotal,
            DiscountAmount = discount,
            totalAmount = invoice.FinalAmount,
            isPaid = invoice.PaymentStatus == "Paid",
            paymentStatus = invoice.PaymentStatus,
            Items = invoice.Items.Select(item => new
            {
                item.SalesInvoiceItemId,
                item.PartId,
                item.Quantity,
                item.UnitPrice
            })
        });
    }

    [HttpPost("{id}/email")]
    public async Task<IActionResult> EmailInvoice(int id)
    {
        var invoice = await _context.SalesInvoices
            .AsNoTracking()
            .Include(si => si.Customer)
            .Include(si => si.Items)
            .ThenInclude(item => item.Part)
            .FirstOrDefaultAsync(si => si.SalesInvoiceId == id);

        if (invoice == null) return NotFound("Invoice not found.");
        if (invoice.Customer == null || string.IsNullOrEmpty(invoice.Customer.Email))
            return BadRequest("Customer email not found.");

        var itemRows = string.Join("\n", invoice.Items.Select(item =>
            $"<tr><td style='padding:8px;border-bottom:1px solid #eee'>{item.Part?.Name ?? "Part"}</td>" +
            $"<td style='padding:8px;border-bottom:1px solid #eee;text-align:center'>{item.Quantity}</td>" +
            $"<td style='padding:8px;border-bottom:1px solid #eee;text-align:right'>${item.UnitPrice:F2}</td>" +
            $"<td style='padding:8px;border-bottom:1px solid #eee;text-align:right'>${(item.Quantity * item.UnitPrice):F2}</td></tr>"));

        var html = $@"
<div style='font-family:Arial,sans-serif;max-width:600px;margin:0 auto'>
    <div style='background:#1e293b;color:#fff;padding:20px;border-radius:8px 8px 0 0'>
        <h2 style='margin:0'>GearGenie Invoice #{invoice.SalesInvoiceId}</h2>
        <p style='margin:4px 0 0;opacity:0.8'>Date: {invoice.InvoiceDate:MMM dd, yyyy}</p>
    </div>
    <div style='padding:20px;border:1px solid #e2e8f0;border-top:none'>
        <p>Dear <strong>{invoice.Customer.Name}</strong>,</p>
        <p>Please find your invoice details below:</p>
        <table style='width:100%;border-collapse:collapse;margin:16px 0'>
            <thead><tr style='background:#f8fafc'>
                <th style='padding:8px;text-align:left'>Part</th>
                <th style='padding:8px;text-align:center'>Qty</th>
                <th style='padding:8px;text-align:right'>Price</th>
                <th style='padding:8px;text-align:right'>Total</th>
            </tr></thead>
            <tbody>{itemRows}</tbody>
        </table>
        <div style='border-top:2px solid #1e293b;padding-top:12px;text-align:right'>
            <p>Subtotal: <strong>${invoice.TotalAmount:F2}</strong></p>
            <p>Discount: <strong>-${invoice.DiscountApplied:F2}</strong></p>
            <p style='font-size:18px;color:#1e293b'>Total: <strong>${invoice.FinalAmount:F2}</strong></p>
            <p>Status: <strong>{invoice.PaymentStatus}</strong></p>
        </div>
        <p style='color:#64748b;font-size:12px;margin-top:20px'>Thank you for choosing GearGenie!</p>
    </div>
</div>";

        try
        {
            var config = HttpContext.RequestServices.GetRequiredService<IConfiguration>();
            var smtpHost = config["Smtp:Host"] ?? "smtp.gmail.com";
            var smtpPort = int.Parse(config["Smtp:Port"] ?? "587");
            var smtpUser = config["Smtp:User"] ?? "";
            var smtpPass = config["Smtp:Pass"] ?? "";

            using var client = new System.Net.Mail.SmtpClient(smtpHost, smtpPort)
            {
                Credentials = new System.Net.NetworkCredential(smtpUser, smtpPass),
                EnableSsl = true
            };

            var mail = new System.Net.Mail.MailMessage(smtpUser, invoice.Customer.Email)
            {
                Subject = $"GearGenie Invoice #{invoice.SalesInvoiceId}",
                Body = html,
                IsBodyHtml = true
            };

            await client.SendMailAsync(mail);
            return Ok(new { message = $"Invoice emailed to {invoice.Customer.Email}" });
        }
        catch (Exception ex)
        {
            return Ok(new { message = $"Invoice prepared for {invoice.Customer.Email} (SMTP not configured: {ex.Message})" });
        }
    }

    [HttpPost("send-overdue-reminders")]
    public async Task<IActionResult> SendOverdueReminders()
    {
        var cutoff = DateTime.UtcNow.AddDays(-30);
        var overdueInvoices = await _context.SalesInvoices
            .AsNoTracking()
            .Where(si => si.PaymentStatus == "Unpaid" && si.InvoiceDate < cutoff)
            .Include(si => si.Customer)
            .ToListAsync();

        if (overdueInvoices.Count == 0)
            return Ok(new { message = "No overdue invoices found.", sent = 0 });

        var config = HttpContext.RequestServices.GetRequiredService<IConfiguration>();
        var smtpUser = config["Smtp:User"] ?? "";
        var sent = 0;

        foreach (var inv in overdueInvoices)
        {
            if (inv.Customer == null || string.IsNullOrEmpty(inv.Customer.Email)) continue;

            // Create in-app notification
            var notification = new VehiclePartsSystem.Core.Entities.CustomerNotification
            {
                UserId = inv.CustomerProfileId,
                Message = $"Reminder: Your invoice #{inv.SalesInvoiceId} for ${inv.FinalAmount:F2} is overdue. Please settle your balance.",
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            };
            _context.CustomerNotifications.Add(notification);

            // Attempt email
            try
            {
                var smtpHost = config["Smtp:Host"] ?? "smtp.gmail.com";
                var smtpPort = int.Parse(config["Smtp:Port"] ?? "587");
                var smtpPass = config["Smtp:Pass"] ?? "";

                using var client = new System.Net.Mail.SmtpClient(smtpHost, smtpPort)
                {
                    Credentials = new System.Net.NetworkCredential(smtpUser, smtpPass),
                    EnableSsl = true
                };

                var mail = new System.Net.Mail.MailMessage(smtpUser, inv.Customer.Email)
                {
                    Subject = $"GearGenie — Overdue Payment Reminder (Invoice #{inv.SalesInvoiceId})",
                    Body = $"<div style='font-family:Arial,sans-serif'><h2>Payment Reminder</h2><p>Dear {inv.Customer.Name},</p><p>This is a reminder that your invoice <strong>#{inv.SalesInvoiceId}</strong> dated {inv.InvoiceDate:MMM dd, yyyy} for <strong>${inv.FinalAmount:F2}</strong> is overdue.</p><p>Please settle your balance at your earliest convenience.</p><p style='color:#64748b'>— GearGenie Team</p></div>",
                    IsBodyHtml = true
                };

                await client.SendMailAsync(mail);
                sent++;
            }
            catch { /* SMTP not configured — notification still created */ }
        }

        await _context.SaveChangesAsync();
        return Ok(new { message = $"Overdue reminders processed. {sent} emails sent, {overdueInvoices.Count} notifications created.", sent, total = overdueInvoices.Count });
    }

    private int? GetCurrentStaffId()
    {
        var idClaim = User.FindFirst("id")?.Value ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        return int.TryParse(idClaim, out var id) ? id : null;
    }
}
