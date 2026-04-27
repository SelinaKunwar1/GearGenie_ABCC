using Microsoft.EntityFrameworkCore;
using System.Net;
using System.Net.Mail;
using VehiclePartsSystem.Infrastructure.Data;
using VehiclePartsSystem.Core.Entities;

namespace VehiclePartsSystem.Api.Services;

public class LowStockNotificationService : ILowStockNotificationService
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _configuration;

    public LowStockNotificationService(AppDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    public async Task RefreshAlertsForPartsAsync(IEnumerable<int> partIds)
    {
        var ids = partIds.Distinct().ToList();
        if (ids.Count == 0)
        {
            return;
        }

        var parts = await _context.Parts
            .Where(part => ids.Contains(part.PartId))
            .ToListAsync();

        var alerts = await _context.LowStockAlerts
            .Where(alert => ids.Contains(alert.PartId))
            .ToListAsync();

        var now = DateTime.UtcNow;

        foreach (var part in parts)
        {
            var alert = alerts.FirstOrDefault(existing => existing.PartId == part.PartId);
            var isLowStock = part.QuantityInStock < 10;

            if (isLowStock)
            {
                var isNewAlert = alert == null || !alert.IsActive;

                if (alert == null)
                {
                    alert = new LowStockAlert
                    {
                        PartId = part.PartId,
                        CreatedAtUtc = now
                    };
                    _context.LowStockAlerts.Add(alert);
                }

                alert.QuantityInStock = part.QuantityInStock;
                alert.IsActive = true;
                alert.UpdatedAtUtc = now;

                if (isNewAlert)
                {
                    await TrySendEmailAsync(part);
                }
            }
            else if (alert != null && alert.IsActive)
            {
                alert.QuantityInStock = part.QuantityInStock;
                alert.IsActive = false;
                alert.UpdatedAtUtc = now;
            }
        }

        await _context.SaveChangesAsync();
    }

    public async Task RemoveAlertsForPartAsync(int partId)
    {
        var alerts = await _context.LowStockAlerts
            .Where(alert => alert.PartId == partId)
            .ToListAsync();

        if (alerts.Count == 0)
        {
            return;
        }

        _context.LowStockAlerts.RemoveRange(alerts);
        await _context.SaveChangesAsync();
    }

    private async Task TrySendEmailAsync(Part part)
    {
        var enabled = _configuration.GetValue<bool>("Smtp:Enabled");
        if (!enabled)
        {
            return;
        }

        var host = _configuration["Smtp:Host"];
        var port = _configuration.GetValue<int?>("Smtp:Port") ?? 587;
        var username = _configuration["Smtp:Username"];
        var password = _configuration["Smtp:Password"];
        var from = _configuration["Smtp:From"];
        var to = _configuration["Smtp:To"];

        if (string.IsNullOrWhiteSpace(host) ||
            string.IsNullOrWhiteSpace(from) ||
            string.IsNullOrWhiteSpace(to))
        {
            return;
        }

        try
        {
            using var client = new SmtpClient(host, port)
            {
                EnableSsl = true
            };

            if (!string.IsNullOrWhiteSpace(username) && !string.IsNullOrWhiteSpace(password))
            {
                client.Credentials = new NetworkCredential(username, password);
            }

            using var message = new MailMessage(from, to)
            {
                Subject = $"Low Stock Alert: {part.Name}",
                Body = $"Part '{part.Name}' (ID {part.PartId}) is low on stock. Current quantity: {part.QuantityInStock}."
            };

            await client.SendMailAsync(message);
        }
        catch
        {
            // Keep stock updates non-blocking even if email fails.
        }
    }
}
