namespace VehiclePartsSystem.Core.Entities;

public class Vehicle
{
    public int VehicleId { get; set; }
    public int? CustomerProfileId { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    
    public string Make { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public int Year { get; set; }
    public string VIN { get; set; } = string.Empty;
    public string LicensePlate { get; set; } = string.Empty;
    public int Mileage { get; set; }
    
    public string? ImageUrl { get; set; }
}
