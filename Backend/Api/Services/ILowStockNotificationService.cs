namespace VehiclePartsSystem.Api.Services;

public interface ILowStockNotificationService
{
    Task RefreshAlertsForPartsAsync(IEnumerable<int> partIds);
    Task RemoveAlertsForPartAsync(int partId);
}
