using System.ComponentModel.DataAnnotations;

namespace VehiclePartsSystem.Api.DTOs;

public class CreatePartDto
{
    [Required]
    [MaxLength(160)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string Category { get; set; } = string.Empty;

    [Required]
    [MaxLength(500)]
    public string Description { get; set; } = string.Empty;

    [Range(0, int.MaxValue)]
    public int QuantityInStock { get; set; }

    [Range(typeof(decimal), "0", "79228162514264337593543950335")]
    public decimal SellingPrice { get; set; }

    [Range(typeof(decimal), "0", "79228162514264337593543950335")]
    public decimal CostPrice { get; set; }

    [Range(1, int.MaxValue)]
    public int VendorId { get; set; }
}

public class UpdatePartDto : CreatePartDto
{
}
