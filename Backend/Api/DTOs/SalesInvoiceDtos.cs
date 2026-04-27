using System.ComponentModel.DataAnnotations;

namespace VehiclePartsSystem.Api.DTOs;

public class CreateSalesInvoiceItemDto
{
    [Range(1, int.MaxValue)]
    public int PartId { get; set; }

    [Range(1, int.MaxValue)]
    public int Quantity { get; set; }

    [Range(typeof(decimal), "0.01", "79228162514264337593543950335")]
    public decimal UnitPrice { get; set; }
}

public class CreateSalesInvoiceDto
{
    [Range(1, int.MaxValue)]
    public int CustomerId { get; set; }

    public DateTime Date { get; set; } = DateTime.UtcNow;

    public bool IsPaid { get; set; }

    [Required]
    [MinLength(1)]
    public List<CreateSalesInvoiceItemDto> Items { get; set; } = new();
}
