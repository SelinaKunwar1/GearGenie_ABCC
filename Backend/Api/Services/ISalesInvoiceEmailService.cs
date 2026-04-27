using VehiclePartsSystem.Core.Entities;

namespace VehiclePartsSystem.Api.Services;

public interface ISalesInvoiceEmailService
{
    Task SendInvoiceEmailAsync(SalesInvoice invoice);
}
