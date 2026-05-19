using System;

namespace VehiclePartsSystem.Core.Entities;

public class Appointment
{
    public int AppointmentId { get; set; }
    public int CustomerProfileId { get; set; }
    public User? Customer { get; set; }
    public DateTime Date { get; set; }
    public string Service { get; set; } = string.Empty;
    public string VehicleDetails { get; set; } = string.Empty;
    public string Status { get; set; } = "Scheduled";
}
