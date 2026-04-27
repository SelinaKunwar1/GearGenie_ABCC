using VehiclePartsSystem.Core.Entities;

namespace VehiclePartsSystem.Api.Services;

public interface IPurchaseInvoiceEmailService
{
    Task SendInvoiceEmailAsync(PurchaseInvoice invoice);
}
