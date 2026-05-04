using System;
using System.Collections.Generic;

namespace VehiclePartsSystem.Api.DTOs;

public class ReportTimeSeriesPointDto
{
    public DateTime PeriodStart { get; set; }
    public string Label { get; set; } = string.Empty;
    public decimal SalesTotal { get; set; }
    public decimal PurchaseTotal { get; set; }
}

public class AdminFinancialReportDto
{
    public DateTime RangeFrom { get; set; }
    public DateTime RangeTo { get; set; }
    public string GroupBy { get; set; } = "month";
    public decimal TotalSales { get; set; }
    public decimal TotalPurchases { get; set; }
    public decimal GrossProfit { get; set; }
    public decimal PaidSales { get; set; }
    public decimal UnpaidSales { get; set; }
    public decimal AverageOrderValue { get; set; }
    public int SalesInvoicesCount { get; set; }
    public int PurchaseInvoicesCount { get; set; }
    public List<ReportTimeSeriesPointDto> TimeSeries { get; set; } = new();
}

public class InventoryPartDto
{
    public int PartId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int QuantityInStock { get; set; }
}

public class InventoryMovementDto
{
    public int PartId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int QuantitySold { get; set; }
}

public class AdminInventoryReportDto
{
    public DateTime RangeFrom { get; set; }
    public DateTime RangeTo { get; set; }
    public int LowStockThreshold { get; set; }
    public List<InventoryPartDto> LowStockParts { get; set; } = new();
    public List<InventoryMovementDto> FastMovers { get; set; } = new();
    public List<InventoryMovementDto> SlowMovers { get; set; } = new();
}

public class CustomerSpendDto
{
    public int CustomerId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public int Orders { get; set; }
    public decimal TotalSpent { get; set; }
}

public class CustomerOverdueDto
{
    public int CustomerId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public int UnpaidInvoices { get; set; }
    public decimal TotalDue { get; set; }
    public DateTime OldestInvoiceDate { get; set; }
}

public class StaffCustomerReportDto
{
    public DateTime RangeFrom { get; set; }
    public DateTime RangeTo { get; set; }
    public List<CustomerSpendDto> TopSpenders { get; set; } = new();
    public List<CustomerSpendDto> RepeatCustomers { get; set; } = new();
    public List<CustomerOverdueDto> OverdueCustomers { get; set; } = new();
}
