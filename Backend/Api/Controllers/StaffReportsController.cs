using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Infrastructure.Data;

namespace VehiclePartsSystem.Api.Controllers;

[ApiController]
[Route("api/reports/staff")]
[Authorize(Roles = "Staff")]
public class StaffReportsController : ControllerBase
{
    private readonly AppDbContext _context;

    public StaffReportsController(AppDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// Top customers ranked by total amount spent across all paid invoices.
    /// </summary>
    [HttpGet("top-spenders")]
    public async Task<IActionResult> GetTopSpenders()
    {
        var spenders = await _context.SalesInvoices
            .AsNoTracking()
            .Where(si => si.PaymentStatus == "Paid")
            .Include(si => si.Customer)
            .GroupBy(si => new { si.CustomerProfileId, si.Customer!.Name })
            .Select(g => new
            {
                name = g.Key.Name,
                totalSpent = g.Sum(si => si.FinalAmount)
            })
            .OrderByDescending(x => x.totalSpent)
            .Take(10)
            .ToListAsync();

        return Ok(spenders);
    }

    /// <summary>
    /// Customers ranked by number of invoices (purchase frequency).
    /// </summary>
    [HttpGet("frequent-customers")]
    public async Task<IActionResult> GetFrequentCustomers()
    {
        var frequent = await _context.SalesInvoices
            .AsNoTracking()
            .Include(si => si.Customer)
            .GroupBy(si => new { si.CustomerProfileId, si.Customer!.Name })
            .Select(g => new
            {
                name = g.Key.Name,
                invoiceCount = g.Count(),
                totalSpent = g.Sum(si => si.FinalAmount)
            })
            .OrderByDescending(x => x.invoiceCount)
            .Take(10)
            .ToListAsync();

        return Ok(frequent);
    }

    /// <summary>
    /// Unpaid invoices that are older than 30 days (overdue accounts).
    /// </summary>
    [HttpGet("overdue-accounts")]
    public async Task<IActionResult> GetOverdueAccounts()
    {
        var cutoff = DateTime.UtcNow.AddDays(-30);

        var overdue = await _context.SalesInvoices
            .AsNoTracking()
            .Where(si => si.PaymentStatus == "Unpaid" && si.InvoiceDate < cutoff)
            .Include(si => si.Customer)
            .OrderBy(si => si.InvoiceDate)
            .Select(si => new
            {
                creditLedgerId = si.SalesInvoiceId,
                customerName = si.Customer != null ? si.Customer.Name : "Unknown",
                customerEmail = si.Customer != null ? si.Customer.Email : "",
                dueDate = si.InvoiceDate.AddDays(30),
                amountOwed = si.FinalAmount
            })
            .ToListAsync();

        return Ok(overdue);
    }
}
