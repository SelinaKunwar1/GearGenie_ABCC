using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Infrastructure.Data;

namespace VehiclePartsSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class NotificationsController : ControllerBase
{
    private readonly AppDbContext _context;

    public NotificationsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet("low-stock")]
    public async Task<IActionResult> GetLowStockAlerts()
    {
        var alerts = await _context.LowStockAlerts
            .AsNoTracking()
            .Where(alert => alert.IsActive)
            .Include(alert => alert.Part)
            .OrderBy(alert => alert.QuantityInStock)
            .ThenBy(alert => alert.PartId)
            .Select(alert => new
            {
                alert.LowStockAlertId,
                alert.PartId,
                PartName = alert.Part != null ? alert.Part.Name : string.Empty,
                alert.QuantityInStock,
                alert.UpdatedAtUtc
            })
            .ToListAsync();

        return Ok(new
        {
            count = alerts.Count,
            items = alerts
        });
    }
}
