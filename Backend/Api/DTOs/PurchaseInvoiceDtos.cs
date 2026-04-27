using System.ComponentModel.DataAnnotations;

namespace VehiclePartsSystem.Api.DTOs;

public class CreatePurchaseInvoiceItemDto
{
    [Range(1, int.MaxValue)]
    public int PartId { get; set; }

    [Range(1, int.MaxValue)]
    public int Quantity { get; set; }

    [Range(typeof(decimal), "0.01", "79228162514264337593543950335")]
    public decimal UnitCost { get; set; }
}

public class CreatePurchaseInvoiceDto
{
    [Range(1, int.MaxValue)]
    public int VendorId { get; set; }

    public DateTime Date { get; set; } = DateTime.UtcNow;

    [Required]
    [MinLength(1)]
    public List<CreatePurchaseInvoiceItemDto> Items { get; set; } = new();
}
