using System.ComponentModel.DataAnnotations;

namespace VehiclePartsSystem.Api.DTOs;

public class CreateVendorDto
{
    [Required]
    [MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(120)]
    public string Contact { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [MaxLength(180)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MaxLength(220)]
    public string Address { get; set; } = string.Empty;
}

public class UpdateVendorDto : CreateVendorDto
{
}
