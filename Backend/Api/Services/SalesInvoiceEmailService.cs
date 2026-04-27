using System.Net;
using System.Net.Mail;
using System.Text;
using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Core.Entities;
using VehiclePartsSystem.Infrastructure.Data;

namespace VehiclePartsSystem.Api.Services;

public class SalesInvoiceEmailService : ISalesInvoiceEmailService
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _configuration;

    public SalesInvoiceEmailService(AppDbContext context, IConfiguration configuration)
    {
        _context = context;
        _configuration = configuration;
    }

    public async Task SendInvoiceEmailAsync(SalesInvoice invoice)
    {
        var enabled = _configuration.GetValue<bool>("Smtp:Enabled");
        if (!enabled)
        {
            return;
        }

        try
        {
            // Load customer and items with parts
            var customer = await _context.Users.FirstOrDefaultAsync(u => u.Id == invoice.CustomerId);
            if (customer == null || string.IsNullOrEmpty(customer.Email))
            {
                return;
            }

            var items = await _context.SalesInvoiceItems
                .Where(item => item.InvoiceId == invoice.InvoiceId)
                .Include(item => item.Part)
                .ToListAsync();

            var htmlBody = GenerateInvoiceHtml(invoice, customer, items);
            await SendEmailAsync(customer.Email, $"Sales Invoice #{invoice.InvoiceId}", htmlBody);
        }
        catch (Exception ex)
        {
            // Log error but don't throw - invoice creation should not fail due to email issues
            Console.WriteLine($"Error sending invoice email: {ex.Message}");
        }
    }

    private string GenerateInvoiceHtml(SalesInvoice invoice, User customer, List<SalesInvoiceItem> items)
    {
        var subTotal = items.Sum(item => item.Quantity * item.UnitPrice);
        var discount = subTotal > 5000m ? subTotal * 0.10m : 0m;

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
        .summary-row.total { font-size: 18px; font-weight: bold; color: #27ae60; border-bottom: 2px solid #27ae60; }
        .status { padding: 10px; border-radius: 3px; text-align: center; margin-top: 20px; }
        .status.paid { background-color: #d4edda; color: #155724; }
        .status.unpaid { background-color: #f8d7da; color: #721c24; }
        .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #7f8c8d; border-top: 1px solid #ddd; padding-top: 15px; }
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>Sales Invoice</h1>
            <p style='color: #7f8c8d; margin: 5px 0;'>Invoice #");

        htmlBuilder.Append(invoice.InvoiceId);
        htmlBuilder.AppendLine(@"</p>
        </div>

        <div class='invoice-info'>
            <div class='info-box'>
                <strong>Bill To:</strong>
                ");
        htmlBuilder.Append(customer.Name);
        htmlBuilder.AppendLine(@"<br/>
                ");
        htmlBuilder.Append(customer.Email);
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
                    <th style='text-align: right;'>Unit Price</th>
                    <th style='text-align: right;'>Total</th>
                </tr>
            </thead>
            <tbody>");

        foreach (var item in items)
        {
            var itemTotal = item.Quantity * item.UnitPrice;
            htmlBuilder.AppendLine($@"
                <tr>
                    <td>{item.Part?.Name ?? "Unknown Part"}</td>
                    <td style='text-align: right;'>{item.Quantity}</td>
                    <td style='text-align: right;'>Rs. {item.UnitPrice:F2}</td>
                    <td style='text-align: right;'>Rs. {itemTotal:F2}</td>
                </tr>");
        }

        htmlBuilder.AppendLine(@"
            </tbody>
        </table>

        <div class='summary'>
            <div class='summary-box'>");

        if (discount > 0)
        {
            htmlBuilder.AppendLine($@"
                <div class='summary-row'>
                    <span>Subtotal:</span>
                    <span>Rs. {subTotal:F2}</span>
                </div>
                <div class='summary-row'>
                    <span>Discount (10%):</span>
                    <span>-Rs. {discount:F2}</span>
                </div>");
        }
        else
        {
            htmlBuilder.AppendLine($@"
                <div class='summary-row'>
                    <span>Subtotal:</span>
                    <span>Rs. {subTotal:F2}</span>
                </div>");
        }

        htmlBuilder.AppendLine($@"
                <div class='summary-row total'>
                    <span>Total Amount:</span>
                    <span>Rs. {invoice.TotalAmount:F2}</span>
                </div>
            </div>
        </div>

        <div class='status {(invoice.IsPaid ? "paid" : "unpaid")}'>
            <strong>{(invoice.IsPaid ? "✓ PAID" : "PAYMENT PENDING")}</strong>
        </div>

        <div class='footer'>
            <p>Thank you for your business!</p>
            <p>This is an automated email. Please do not reply directly. For inquiries, contact our sales department.</p>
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
