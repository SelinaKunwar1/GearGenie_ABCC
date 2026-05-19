using System;

namespace VehiclePartsSystem.Core.Entities;

public class Review
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public User? Customer { get; set; }
    public int Rating { get; set; } // 1-5
    public string ServiceType { get; set; } = string.Empty;
    public string Comment { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
