using System;

namespace VehiclePartsSystem.Core.Entities;

public class PartRequest
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public User? Customer { get; set; }
    public string PartName { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string VehicleInfo { get; set; } = string.Empty;
    public string Urgency { get; set; } = "Normal"; // Normal, Urgent
    public string Status { get; set; } = "Pending"; // Pending, Sourced, Unavailable
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
