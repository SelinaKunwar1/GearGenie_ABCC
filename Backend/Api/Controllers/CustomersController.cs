using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Infrastructure.Data;
using VehiclePartsSystem.Core.Entities;
using System.Linq;
using System;

namespace VehiclePartsSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CustomersController : ControllerBase
{
    private readonly AppDbContext _context;

    public CustomersController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public IActionResult GetAll()
    {
        var customers = _context.Users
            .Where(u => u.Role == "Customer")
            .Select(u => new
            {
                customerProfileId = u.Id,
                userId = u.Id,
                name = u.Name,
                email = u.Email,
                loyaltyPoints = 0,
                creditBalance = 0
            })
            .ToList();

        return Ok(customers);
    }

    [HttpGet("search")]
    public IActionResult Search([FromQuery] string q)
    {
        var users = _context.Users
            .Where(u => u.Role == "Customer" && (u.Email.Contains(q) || u.Name.Contains(q)))
            .Select(u => new
            {
                customerProfileId = u.Id,
                name = u.Name,
                email = u.Email,
                phoneNumber = u.PhoneNumber,
                address = u.Address
            })
            .ToList();

        return Ok(users);
    }

    [HttpGet("{id}/history")]
    public IActionResult GetHistory(int id)
    {
        var user = _context.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound();

        var vehicles = _context.Vehicles
            .Where(v => v.UserId == id || v.CustomerProfileId == id)
            .Select(v => new
            {
                vehicleId = v.VehicleId,
                make = v.Make,
                model = v.Model,
                year = v.Year,
                vin = v.VIN,
                licensePlate = v.LicensePlate,
                mileage = v.Mileage,
                imageUrl = v.ImageUrl != null 
                    ? (v.ImageUrl.StartsWith("http") ? v.ImageUrl : $"http://localhost:5198{v.ImageUrl}") 
                    : null
            })
            .ToList();

        var purchaseHistory = _context.SalesInvoices
            .Where(si => si.CustomerProfileId == id)
            .Select(si => new
            {
                salesInvoiceId = si.SalesInvoiceId,
                invoiceDate = si.InvoiceDate,
                itemsCount = _context.SalesInvoiceItems.Count(sii => sii.SalesInvoiceId == si.SalesInvoiceId),
                totalAmount = si.TotalAmount,
                discountApplied = si.DiscountApplied,
                finalAmount = si.FinalAmount,
                paymentStatus = si.PaymentStatus
            })
            .ToList();

        var appointments = _context.Appointments
            .Where(a => a.CustomerProfileId == id)
            .Select(a => new
            {
                id = a.AppointmentId,
                date = a.Date.ToString("yyyy-MM-ddTHH:mm"),
                service = a.Service,
                vehicle = a.VehicleDetails,
                status = a.Status
            })
            .ToList();

        return Ok(new
        {
            profile = new
            {
                customerProfileId = user.Id,
                name = user.Name,
                email = user.Email,
                loyaltyPoints = 0,
                creditBalance = 0
            },
            vehicles = vehicles,
            purchaseHistory = purchaseHistory,
            appointments = appointments
        });
    }

    [HttpPost("{id}/appointments")]
    public IActionResult CreateAppointment(int id, [FromBody] AppointmentDto dto)
    {
        var user = _context.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound("User not found");

        if (!DateTime.TryParse(dto.Date, out DateTime parsedDate))
        {
            return BadRequest("Invalid date format");
        }

        var appointment = new Appointment
        {
            CustomerProfileId = id,
            Date = parsedDate.ToUniversalTime(),
            Service = dto.Service ?? "General Service",
            VehicleDetails = dto.Vehicle ?? "Unknown",
            Status = "Pending"
        };

        _context.Appointments.Add(appointment);
        _context.SaveChanges();

        return Ok(new { message = "Appointment created successfully", id = appointment.AppointmentId });
    }

    [HttpGet("appointments")]
    public IActionResult GetAllAppointments()
    {
        var appointments = _context.Appointments
            .Include(a => a.Customer)
            .OrderByDescending(a => a.Date)
            .Select(a => new
            {
                id = a.AppointmentId,
                customerProfileId = a.CustomerProfileId,
                customerName = a.Customer != null ? a.Customer.Name : "Unknown",
                customerEmail = a.Customer != null ? a.Customer.Email : "",
                date = a.Date.ToString("yyyy-MM-ddTHH:mm"),
                service = a.Service,
                vehicle = a.VehicleDetails,
                status = a.Status
            })
            .ToList();

        return Ok(appointments);
    }

    [HttpPut("appointments/{appointmentId}/status")]
    public IActionResult UpdateAppointmentStatus(int appointmentId, [FromBody] UpdateStatusDto dto)
    {
        var appointment = _context.Appointments
            .Include(a => a.Customer)
            .FirstOrDefault(a => a.AppointmentId == appointmentId);
        if (appointment == null) return NotFound("Appointment not found");

        var oldStatus = appointment.Status;
        appointment.Status = dto.Status ?? oldStatus;
        _context.SaveChanges();

        // Create a notification for the customer
        var statusLabel = dto.Status == "Confirmed" ? "accepted" : "rejected";
        var notification = new CustomerNotification
        {
            UserId = appointment.CustomerProfileId,
            Message = $"Your appointment for {appointment.Service} on {appointment.Date:MMM dd, yyyy h:mm tt} has been {statusLabel} by staff.",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        };
        _context.CustomerNotifications.Add(notification);
        _context.SaveChanges();

        return Ok(new { message = $"Appointment {statusLabel} successfully" });
    }

    [HttpGet("{id}/notifications")]
    public IActionResult GetNotifications(int id)
    {
        var notifications = _context.CustomerNotifications
            .Where(n => n.UserId == id)
            .OrderByDescending(n => n.CreatedAt)
            .Select(n => new
            {
                id = n.Id,
                message = n.Message,
                isRead = n.IsRead,
                createdAt = n.CreatedAt.ToString("yyyy-MM-ddTHH:mm")
            })
            .ToList();

        return Ok(notifications);
    }

    [HttpPut("{id}/notifications/read")]
    public IActionResult MarkNotificationsRead(int id)
    {
        var unread = _context.CustomerNotifications
            .Where(n => n.UserId == id && !n.IsRead)
            .ToList();
        foreach (var n in unread) n.IsRead = true;
        _context.SaveChanges();
        return Ok(new { marked = unread.Count });
    }

    // ── Part Requests ──

    [HttpPost("{id}/part-requests")]
    public IActionResult CreatePartRequest(int id, [FromBody] PartRequestDto dto)
    {
        var user = _context.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound("User not found");

        var request = new PartRequest
        {
            CustomerId = id,
            PartName = dto.PartName ?? "Unknown Part",
            Description = dto.Description ?? "",
            VehicleInfo = dto.VehicleInfo ?? "",
            Urgency = dto.Urgency ?? "Normal",
            Status = "Pending",
            CreatedAt = DateTime.UtcNow
        };

        _context.PartRequests.Add(request);
        _context.SaveChanges();

        return Ok(new { message = "Part request submitted successfully", id = request.Id });
    }

    [HttpGet("{id}/part-requests")]
    public IActionResult GetPartRequests(int id)
    {
        var requests = _context.PartRequests
            .Where(pr => pr.CustomerId == id)
            .OrderByDescending(pr => pr.CreatedAt)
            .Select(pr => new
            {
                id = pr.Id,
                partName = pr.PartName,
                description = pr.Description,
                vehicleInfo = pr.VehicleInfo,
                urgency = pr.Urgency,
                status = pr.Status,
                createdAt = pr.CreatedAt.ToString("yyyy-MM-ddTHH:mm")
            })
            .ToList();

        return Ok(requests);
    }

    [HttpGet("part-requests/all")]
    public IActionResult GetAllPartRequests()
    {
        var requests = _context.PartRequests
            .Include(pr => pr.Customer)
            .OrderByDescending(pr => pr.CreatedAt)
            .Select(pr => new
            {
                id = pr.Id,
                customerId = pr.CustomerId,
                customerName = pr.Customer != null ? pr.Customer.Name : "Unknown",
                customerEmail = pr.Customer != null ? pr.Customer.Email : "",
                partName = pr.PartName,
                description = pr.Description,
                vehicleInfo = pr.VehicleInfo,
                urgency = pr.Urgency,
                status = pr.Status,
                createdAt = pr.CreatedAt.ToString("yyyy-MM-ddTHH:mm")
            })
            .ToList();

        return Ok(requests);
    }

    [HttpPut("part-requests/{requestId}/status")]
    public IActionResult UpdatePartRequestStatus(int requestId, [FromBody] UpdateStatusDto dto)
    {
        var request = _context.PartRequests.FirstOrDefault(pr => pr.Id == requestId);
        if (request == null) return NotFound("Part request not found");

        request.Status = dto.Status ?? request.Status;
        _context.SaveChanges();

        // Notify customer
        var notification = new CustomerNotification
        {
            UserId = request.CustomerId,
            Message = $"Your part request for \"{request.PartName}\" has been updated to: {request.Status}.",
            IsRead = false,
            CreatedAt = DateTime.UtcNow
        };
        _context.CustomerNotifications.Add(notification);
        _context.SaveChanges();

        return Ok(new { message = "Part request status updated" });
    }

    // ── Reviews ──

    [HttpPost("{id}/reviews")]
    public IActionResult CreateReview(int id, [FromBody] ReviewDto dto)
    {
        var user = _context.Users.FirstOrDefault(u => u.Id == id);
        if (user == null) return NotFound("User not found");

        var review = new Review
        {
            CustomerId = id,
            Rating = Math.Clamp(dto.Rating, 1, 5),
            ServiceType = dto.ServiceType ?? "General",
            Comment = dto.Comment ?? "",
            CreatedAt = DateTime.UtcNow
        };

        _context.Reviews.Add(review);
        _context.SaveChanges();

        return Ok(new { message = "Review submitted successfully", id = review.Id });
    }

    [HttpGet("{id}/reviews")]
    public IActionResult GetReviews(int id)
    {
        var reviews = _context.Reviews
            .Where(r => r.CustomerId == id)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new
            {
                id = r.Id,
                rating = r.Rating,
                serviceType = r.ServiceType,
                comment = r.Comment,
                createdAt = r.CreatedAt.ToString("yyyy-MM-ddTHH:mm")
            })
            .ToList();

        return Ok(reviews);
    }

    [HttpGet("reviews/all")]
    public IActionResult GetAllReviews()
    {
        var reviews = _context.Reviews
            .Include(r => r.Customer)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new
            {
                id = r.Id,
                customerId = r.CustomerId,
                customerName = r.Customer != null ? r.Customer.Name : "Unknown",
                rating = r.Rating,
                serviceType = r.ServiceType,
                comment = r.Comment,
                createdAt = r.CreatedAt.ToString("yyyy-MM-ddTHH:mm")
            })
            .ToList();

        return Ok(reviews);
    }
}

public class UpdateStatusDto
{
    public string? Status { get; set; }
}

public class AppointmentDto
{
    public string? Date { get; set; }
    public string? Service { get; set; }
    public string? Vehicle { get; set; }
}

public class PartRequestDto
{
    public string? PartName { get; set; }
    public string? Description { get; set; }
    public string? VehicleInfo { get; set; }
    public string? Urgency { get; set; }
}

public class ReviewDto
{
    public int Rating { get; set; }
    public string? ServiceType { get; set; }
    public string? Comment { get; set; }
}
