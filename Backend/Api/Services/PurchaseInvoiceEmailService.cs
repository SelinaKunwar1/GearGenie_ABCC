using System.Net;
using System.Net.Mail;
using System.Text;
using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Core.Entities;
using VehiclePartsSystem.Infrastructure.Data;

namespace VehiclePartsSystem.Api.Services;

public class PurchaseInvoiceEmailService : IPurchaseInvoiceEmailService
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _configuration;

    public PurchaseInvoiceEmailService(AppDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    public async Task SendInvoiceEmailAsync(PurchaseInvoice invoice)
    {
        var enabled = _configuration.GetValue<bool>("Smtp:Enabled");
        if (!enabled)
        {
            return;
        }

        try
        {
            // Load vendor and items with parts
            var vendor = await _context.Vendors.FirstOrDefaultAsync(v => v.VendorId == invoice.VendorId);
            if (vendor == null || string.IsNullOrEmpty(vendor.Email))
            {
                return;
            }

            var items = await _context.PurchaseInvoiceItems
                .Where(item => item.InvoiceId == invoice.InvoiceId)
                .Include(item => item.Part)
                .ToListAsync();

            var htmlBody = GenerateInvoiceHtml(invoice, vendor, items);
            await SendEmailAsync(vendor.Email, $"Purchase Invoice #{invoice.InvoiceId}", htmlBody);
        }
        catch (Exception ex)
        {
            // Log error but don't throw - invoice creation should not fail due to email issues
            Console.WriteLine($"Error sending invoice email: {ex.Message}");
        }
    }

    private string GenerateInvoiceHtml(PurchaseInvoice invoice, Vendor vendor, List<PurchaseInvoiceItem> items)
    {
        var totalAmount = items.Sum(item => item.Quantity * item.UnitCost);

        var htmlBuilder = new StringBuilder();
        htmlBuilder.AppendLine(@"
<!DOCTYPE html>
<html>
<head>
    <meta charset='UTF-8'>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 800px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 5px; }
        .header { text-align: center; margin-bottom: 30px; }
        .header h1 { margin: 0; color: #2c3e50; }
        .invoice-info { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; font-size: 14px; }
        .info-box { background-color: #f9f9f9; padding: 10px; border-radius: 3px; }
        .info-box strong { display: block; color: #2c3e50; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th { background-color: #34495e; color: white; padding: 10px; text-align: left; }
        td { padding: 10px; border-bottom: 1px solid #ddd; }
        tr:hover { background-color: #f5f5f5; }
        .summary { display: flex; justify-content: flex-end; margin: 20px 0; }
        .summary-box { width: 300px; }
        .summary-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #ddd; }
        .summary-row.total { font-size: 18px; font-weight: bold; color: #e74c3c; border-bottom: 2px solid #e74c3c; }
        .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #7f8c8d; border-top: 1px solid #ddd; padding-top: 15px; }
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>Purchase Invoice</h1>
            <p style='color: #7f8c8d; margin: 5px 0;'>Invoice #");

        htmlBuilder.Append(invoice.InvoiceId);
        htmlBuilder.AppendLine(@"</p>
        </div>

        <div class='invoice-info'>
            <div class='info-box'>
                <strong>Vendor:</strong>
                ");
        htmlBuilder.Append(vendor.Name);
        htmlBuilder.AppendLine(@"<br/>
                ");
        htmlBuilder.Append(vendor.Email);
        htmlBuilder.AppendLine(@"<br/>
                ");
        htmlBuilder.Append(vendor.Contact);
        htmlBuilder.AppendLine(@"
            </div>
            <div class='info-box'>
                <strong>Invoice Date:</strong>");
        htmlBuilder.Append(invoice.Date.ToString("MMMM dd, yyyy"));
        htmlBuilder.AppendLine(@"<br/>
                <strong>Due Date:</strong>");
        htmlBuilder.Append(invoice.Date.AddDays(30).ToString("MMMM dd, yyyy"));
        htmlBuilder.AppendLine(@"
            </div>
        </div>

        <table>
            <thead>
                <tr>
                    <th>Part Name</th>
                    <th style='text-align: right;'>Quantity</th>
                    <th style='text-align: right;'>Unit Cost</th>
                    <th style='text-align: right;'>Total</th>
                </tr>
            </thead>
            <tbody>");

        foreach (var item in items)
        {
            var itemTotal = item.Quantity * item.UnitCost;
            htmlBuilder.AppendLine($@"
                <tr>
                    <td>{item.Part?.Name ?? "Unknown Part"}</td>
                    <td style='text-align: right;'>{item.Quantity}</td>
                    <td style='text-align: right;'>Rs. {item.UnitCost:F2}</td>
                    <td style='text-align: right;'>Rs. {itemTotal:F2}</td>
                </tr>");
        }

        htmlBuilder.AppendLine(@"
            </tbody>
        </table>

        <div class='summary'>
            <div class='summary-box'>
                <div class='summary-row total'>
                    <span>Total Amount:</span>
                    <span>Rs. ");
        htmlBuilder.Append(totalAmount.ToString("F2"));
        htmlBuilder.AppendLine(@"</span>
                </div>
            </div>
        </div>

        <div class='footer'>
            <p>Thank you for your business!</p>
            <p>This is an automated email. Please do not reply directly. For inquiries, contact our administration.</p>
        </div>
    </div>
</body>
</html>");

        return htmlBuilder.ToString();
    }

    private async Task SendEmailAsync(string recipientEmail, string subject, string htmlBody)
    {
        var host = _configuration["Smtp:Host"];
        var port = _configuration.GetValue<int>("Smtp:Port");
        var username = _configuration["Smtp:Username"];
        var password = _configuration["Smtp:Password"];
        var from = _configuration["Smtp:From"];

        using (var smtpClient = new SmtpClient(host, port))
        {
            smtpClient.EnableSsl = true;
            smtpClient.Credentials = new NetworkCredential(username, password);

            var mailMessage = new MailMessage
            {
                From = new MailAddress(from),
                Subject = subject,
                Body = htmlBody,
                IsBodyHtml = true
            };

            mailMessage.To.Add(new MailAddress(recipientEmail));

            await smtpClient.SendMailAsync(mailMessage);
        }
    }
}
