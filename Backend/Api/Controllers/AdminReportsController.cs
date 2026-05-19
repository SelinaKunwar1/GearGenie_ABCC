using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Infrastructure.Data;

namespace VehiclePartsSystem.Api.Controllers;

[ApiController]
[Route("api/reports/admin")]
[Authorize(Roles = "Admin")]
public class AdminReportsController : ControllerBase
{
    private readonly AppDbContext _context;

    public AdminReportsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet("financials/{period}")]
    public async Task<IActionResult> GetFinancials(string period)
    {
        var invoices = await _context.SalesInvoices
            .AsNoTracking()
            .Include(si => si.Items)
            .ThenInclude(item => item.Part)
            .ToListAsync();

        var purchaseInvoices = await _context.PurchaseInvoices
            .AsNoTracking()
            .Include(pi => pi.Items)
            .ToListAsync();

        List<object> result;

        switch (period.ToLower())
        {
            case "daily":
                var last30Days = DateTime.UtcNow.AddDays(-30);
                result = Enumerable.Range(0, 30)
                    .Select(i => DateTime.UtcNow.Date.AddDays(-i))
                    .Reverse()
                    .Select(day =>
                    {
                        var dayInvoices = invoices.Where(si => si.InvoiceDate.Date == day.Date).ToList();
                        var dayPurchases = purchaseInvoices.Where(pi => pi.Date.Date == day.Date).ToList();
                        var revenue = dayInvoices.Sum(si => si.FinalAmount);
                        var cogs = dayPurchases.Sum(pi => pi.TotalAmount);
                        return (object)new
                        {
                            date = day.ToString("MMM dd"),
                            revenue = revenue,
                            cogs = cogs,
                            profit = revenue - cogs
                        };
                    })
                    .ToList();
                break;

            case "yearly":
                var years = invoices.Select(si => si.InvoiceDate.Year)
                    .Union(purchaseInvoices.Select(pi => pi.Date.Year))
                    .Distinct()
                    .OrderBy(y => y)
                    .ToList();
                if (years.Count == 0) years = new List<int> { DateTime.UtcNow.Year };
                result = years.Select(year =>
                {
                    var yearInvoices = invoices.Where(si => si.InvoiceDate.Year == year).ToList();
                    var yearPurchases = purchaseInvoices.Where(pi => pi.Date.Year == year).ToList();
                    var revenue = yearInvoices.Sum(si => si.FinalAmount);
                    var cogs = yearPurchases.Sum(pi => pi.TotalAmount);
                    return (object)new
                    {
                        date = year.ToString(),
                        revenue = revenue,
                        cogs = cogs,
                        profit = revenue - cogs
                    };
                }).ToList();
                break;

            default: // monthly
                result = Enumerable.Range(0, 12)
                    .Select(i => DateTime.UtcNow.Date.AddMonths(-i))
                    .Reverse()
                    .Select(month =>
                    {
                        var monthInvoices = invoices.Where(si => si.InvoiceDate.Year == month.Year && si.InvoiceDate.Month == month.Month).ToList();
                        var monthPurchases = purchaseInvoices.Where(pi => pi.Date.Year == month.Year && pi.Date.Month == month.Month).ToList();
                        var revenue = monthInvoices.Sum(si => si.FinalAmount);
                        var cogs = monthPurchases.Sum(pi => pi.TotalAmount);
                        return (object)new
                        {
                            date = month.ToString("MMM yyyy"),
                            revenue = revenue,
                            cogs = cogs,
                            profit = revenue - cogs
                        };
                    })
                    .ToList();
                break;
        }

        return Ok(result);
    }
}
