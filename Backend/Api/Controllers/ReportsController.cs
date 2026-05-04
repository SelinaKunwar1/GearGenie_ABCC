using System.Globalization;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Api.DTOs;
using VehiclePartsSystem.Infrastructure.Data;

namespace VehiclePartsSystem.Api.Controllers;

[ApiController]
[Route("api/reports")]
public class ReportsController : ControllerBase
{
    private const int DefaultLowStockThreshold = 10;
    private readonly AppDbContext _context;

    public ReportsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet("admin/financial")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAdminFinancial([FromQuery] DateTime? from, [FromQuery] DateTime? to, [FromQuery] string? groupBy)
    {
        var (rangeFrom, rangeTo) = ResolveDateRange(from, to);
        var period = ParsePeriod(groupBy);

        var sales = await _context.SalesInvoices
            .AsNoTracking()
            .Where(invoice => invoice.Date >= rangeFrom && invoice.Date <= rangeTo)
            .Select(invoice => new { invoice.Date, invoice.TotalAmount, invoice.IsPaid })
            .ToListAsync();

        var purchases = await _context.PurchaseInvoices
            .AsNoTracking()
            .Where(invoice => invoice.Date >= rangeFrom && invoice.Date <= rangeTo)
            .Select(invoice => new { invoice.Date, invoice.TotalAmount })
            .ToListAsync();

        var totalSales = sales.Sum(sale => sale.TotalAmount);
        var totalPurchases = purchases.Sum(purchase => purchase.TotalAmount);
        var paidSales = sales.Where(sale => sale.IsPaid).Sum(sale => sale.TotalAmount);
        var unpaidSales = sales.Where(sale => !sale.IsPaid).Sum(sale => sale.TotalAmount);
        var salesCount = sales.Count;
        var purchaseCount = purchases.Count;

        var timeBuckets = BuildTimeBuckets(rangeFrom, rangeTo, period);
        var salesByPeriod = sales
            .GroupBy(sale => GetPeriodStart(sale.Date, period))
            .ToDictionary(group => group.Key, group => group.Sum(item => item.TotalAmount));

        var purchasesByPeriod = purchases
            .GroupBy(purchase => GetPeriodStart(purchase.Date, period))
            .ToDictionary(group => group.Key, group => group.Sum(item => item.TotalAmount));

        var timeSeries = timeBuckets.Select(bucket => new ReportTimeSeriesPointDto
        {
            PeriodStart = bucket.Start,
            Label = bucket.Label,
            SalesTotal = salesByPeriod.TryGetValue(bucket.Start, out var salesTotal) ? salesTotal : 0m,
            PurchaseTotal = purchasesByPeriod.TryGetValue(bucket.Start, out var purchaseTotal) ? purchaseTotal : 0m
        }).ToList();

        var report = new AdminFinancialReportDto
        {
            RangeFrom = rangeFrom,
            RangeTo = rangeTo,
            GroupBy = period.ToString().ToLowerInvariant(),
            TotalSales = totalSales,
            TotalPurchases = totalPurchases,
            GrossProfit = totalSales - totalPurchases,
            PaidSales = paidSales,
            UnpaidSales = unpaidSales,
            AverageOrderValue = salesCount > 0 ? totalSales / salesCount : 0m,
            SalesInvoicesCount = salesCount,
            PurchaseInvoicesCount = purchaseCount,
            TimeSeries = timeSeries
        };

        return Ok(report);
    }

    [HttpGet("admin/inventory")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAdminInventory([FromQuery] DateTime? from, [FromQuery] DateTime? to, [FromQuery] int? limit)
    {
        var (rangeFrom, rangeTo) = ResolveDateRange(from, to);
        var max = Math.Clamp(limit ?? 5, 1, 50);

        var lowStock = await _context.Parts
            .AsNoTracking()
            .Where(part => part.QuantityInStock < DefaultLowStockThreshold)
            .OrderBy(part => part.QuantityInStock)
            .Select(part => new InventoryPartDto
            {
                PartId = part.PartId,
                Name = part.Name,
                QuantityInStock = part.QuantityInStock
            })
            .ToListAsync();

        var soldItems = await _context.SalesInvoiceItems
            .AsNoTracking()
            .Where(item => item.Invoice != null && item.Invoice.Date >= rangeFrom && item.Invoice.Date <= rangeTo)
            .Include(item => item.Part)
            .Select(item => new
            {
                item.PartId,
                PartName = item.Part != null ? item.Part.Name : string.Empty,
                item.Quantity
            })
            .ToListAsync();

        var grouped = soldItems
            .GroupBy(item => new { item.PartId, item.PartName })
            .Select(group => new InventoryMovementDto
            {
                PartId = group.Key.PartId,
                Name = group.Key.PartName,
                QuantitySold = group.Sum(item => item.Quantity)
            })
            .ToList();

        var report = new AdminInventoryReportDto
        {
            RangeFrom = rangeFrom,
            RangeTo = rangeTo,
            LowStockThreshold = DefaultLowStockThreshold,
            LowStockParts = lowStock,
            FastMovers = grouped.OrderByDescending(item => item.QuantitySold).Take(max).ToList(),
            SlowMovers = grouped.OrderBy(item => item.QuantitySold).Take(max).ToList()
        };

        return Ok(report);
    }

    [HttpGet("staff/customers")]
    [Authorize(Roles = "Staff")]
    public async Task<IActionResult> GetStaffCustomerReports([FromQuery] DateTime? from, [FromQuery] DateTime? to, [FromQuery] int? top)
    {
        var (rangeFrom, rangeTo) = ResolveDateRange(from, to);
        var max = Math.Clamp(top ?? 5, 1, 50);
        var overdueCutoff = DateTime.UtcNow.AddMonths(-1);

        var customers = await _context.Users
            .AsNoTracking()
            .Where(user => user.Role == "Customer" && user.IsActive)
            .Select(user => new { user.Id, user.Name, user.Email })
            .ToListAsync();

        var customerMap = customers.ToDictionary(user => user.Id);

        var sales = await _context.SalesInvoices
            .AsNoTracking()
            .Where(invoice => invoice.Date >= rangeFrom && invoice.Date <= rangeTo)
            .Select(invoice => new { invoice.CustomerId, invoice.TotalAmount, invoice.Date, invoice.IsPaid })
            .ToListAsync();

        var grouped = sales
            .GroupBy(invoice => invoice.CustomerId)
            .Select(group => new
            {
                CustomerId = group.Key,
                Orders = group.Count(),
                TotalSpent = group.Sum(item => item.TotalAmount)
            })
            .Where(entry => customerMap.ContainsKey(entry.CustomerId))
            .ToList();

        var topSpenders = grouped
            .OrderByDescending(entry => entry.TotalSpent)
            .Take(max)
            .Select(entry =>
            {
                var customer = customerMap[entry.CustomerId];
                return new CustomerSpendDto
                {
                    CustomerId = entry.CustomerId,
                    Name = customer.Name,
                    Email = customer.Email,
                    Orders = entry.Orders,
                    TotalSpent = entry.TotalSpent
                };
            })
            .ToList();

        var repeatCustomers = grouped
            .Where(entry => entry.Orders >= 2)
            .OrderByDescending(entry => entry.Orders)
            .Take(max)
            .Select(entry =>
            {
                var customer = customerMap[entry.CustomerId];
                return new CustomerSpendDto
                {
                    CustomerId = entry.CustomerId,
                    Name = customer.Name,
                    Email = customer.Email,
                    Orders = entry.Orders,
                    TotalSpent = entry.TotalSpent
                };
            })
            .ToList();

        var overdueSales = await _context.SalesInvoices
            .AsNoTracking()
            .Where(invoice => !invoice.IsPaid && invoice.Date <= overdueCutoff)
            .Select(invoice => new { invoice.CustomerId, invoice.TotalAmount, invoice.Date })
            .ToListAsync();

        var overdueCustomers = overdueSales
            .GroupBy(invoice => invoice.CustomerId)
            .Where(group => customerMap.ContainsKey(group.Key))
            .Select(group =>
            {
                var customer = customerMap[group.Key];
                return new CustomerOverdueDto
                {
                    CustomerId = group.Key,
                    Name = customer.Name,
                    Email = customer.Email,
                    UnpaidInvoices = group.Count(),
                    TotalDue = group.Sum(item => item.TotalAmount),
                    OldestInvoiceDate = group.Min(item => item.Date)
                };
            })
            .OrderByDescending(entry => entry.TotalDue)
            .Take(max)
            .ToList();

        var report = new StaffCustomerReportDto
        {
            RangeFrom = rangeFrom,
            RangeTo = rangeTo,
            TopSpenders = topSpenders,
            RepeatCustomers = repeatCustomers,
            OverdueCustomers = overdueCustomers
        };

        return Ok(report);
    }

    private static (DateTime from, DateTime to) ResolveDateRange(DateTime? from, DateTime? to)
    {
        var endLocal = to?.Date.AddDays(1).AddTicks(-1) ?? DateTime.UtcNow;
        var startLocal = from?.Date ?? endLocal.AddDays(-30);

        return (EnsureUtc(startLocal), EnsureUtc(endLocal));
    }

    private static DateTime EnsureUtc(DateTime value)
    {
        return value.Kind switch
        {
            DateTimeKind.Utc => value,
            DateTimeKind.Local => value.ToUniversalTime(),
            _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
        };
    }

    private static PeriodGroup ParsePeriod(string? groupBy)
    {
        return groupBy?.Trim().ToLowerInvariant() switch
        {
            "day" or "daily" => PeriodGroup.Day,
            "year" or "yearly" => PeriodGroup.Year,
            _ => PeriodGroup.Month
        };
    }

    private static DateTime GetPeriodStart(DateTime date, PeriodGroup period)
    {
        return period switch
        {
            PeriodGroup.Day => date.Date,
            PeriodGroup.Year => new DateTime(date.Year, 1, 1),
            _ => new DateTime(date.Year, date.Month, 1)
        };
    }

    private static List<TimeBucket> BuildTimeBuckets(DateTime from, DateTime to, PeriodGroup period)
    {
        var buckets = new List<TimeBucket>();
        var cursor = AlignToPeriodStart(from, period);

        while (cursor <= to)
        {
            buckets.Add(new TimeBucket { Start = cursor, Label = FormatLabel(cursor, period) });
            cursor = period switch
            {
                PeriodGroup.Day => cursor.AddDays(1),
                PeriodGroup.Year => cursor.AddYears(1),
                _ => cursor.AddMonths(1)
            };
        }

        return buckets;
    }

    private static DateTime AlignToPeriodStart(DateTime date, PeriodGroup period)
    {
        return period switch
        {
            PeriodGroup.Day => date.Date,
            PeriodGroup.Year => new DateTime(date.Year, 1, 1),
            _ => new DateTime(date.Year, date.Month, 1)
        };
    }

    private static string FormatLabel(DateTime date, PeriodGroup period)
    {
        return period switch
        {
            PeriodGroup.Day => date.ToString("MMM dd", CultureInfo.InvariantCulture),
            PeriodGroup.Year => date.ToString("yyyy", CultureInfo.InvariantCulture),
            _ => date.ToString("MMM yyyy", CultureInfo.InvariantCulture)
        };
    }

    private enum PeriodGroup
    {
        Day,
        Month,
        Year
    }

    private sealed class TimeBucket
    {
        public DateTime Start { get; set; }
        public string Label { get; set; } = string.Empty;
    }
}
