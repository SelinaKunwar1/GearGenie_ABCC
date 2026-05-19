using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Api.DTOs;
using VehiclePartsSystem.Api.Services;
using VehiclePartsSystem.Core.Entities;
using VehiclePartsSystem.Infrastructure.Data;

namespace VehiclePartsSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Staff")]
public class PartsController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly ILowStockNotificationService _lowStockNotificationService;

    public PartsController(AppDbContext context, ILowStockNotificationService lowStockNotificationService)
    {
        _context = context;
        _lowStockNotificationService = lowStockNotificationService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var parts = await _context.Parts
            .Include(p => p.Vendor)
            .OrderBy(p => p.PartId)
            .Select(p => new
            {
                p.PartId,
                p.Name,
                p.Category,
                p.Description,
                p.QuantityInStock,
                p.SellingPrice,
                p.CostPrice,
                p.VendorId,
                VendorName = p.Vendor != null ? p.Vendor.Name : string.Empty
            })
            .ToListAsync();

        return Ok(parts);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create([FromBody] CreatePartDto dto)
    {
        var vendorExists = await _context.Vendors.AnyAsync(v => v.VendorId == dto.VendorId);
        if (!vendorExists)
        {
            return BadRequest("Vendor does not exist.");
        }

        var part = new Part
        {
            Name = dto.Name,
            Category = dto.Category,
            Description = dto.Description,
            QuantityInStock = dto.QuantityInStock,
            SellingPrice = dto.SellingPrice,
            CostPrice = dto.CostPrice,
            VendorId = dto.VendorId
        };

        _context.Parts.Add(part);
        await _context.SaveChangesAsync();
        await _lowStockNotificationService.RefreshAlertsForPartsAsync(new[] { part.PartId });
        return Ok(part);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdatePartDto dto)
    {
        var part = await _context.Parts.FirstOrDefaultAsync(p => p.PartId == id);
        if (part == null)
        {
            return NotFound("Part not found.");
        }

        var vendorExists = await _context.Vendors.AnyAsync(v => v.VendorId == dto.VendorId);
        if (!vendorExists)
        {
            return BadRequest("Vendor does not exist.");
        }

        part.Name = dto.Name;
        part.Category = dto.Category;
        part.Description = dto.Description;
        part.QuantityInStock = dto.QuantityInStock;
        part.SellingPrice = dto.SellingPrice;
        part.CostPrice = dto.CostPrice;
        part.VendorId = dto.VendorId;

        await _context.SaveChangesAsync();
        await _lowStockNotificationService.RefreshAlertsForPartsAsync(new[] { part.PartId });
        return Ok(part);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var part = await _context.Parts.FirstOrDefaultAsync(p => p.PartId == id);
        if (part == null)
        {
            return NotFound("Part not found.");
        }

        _context.Parts.Remove(part);
        await _context.SaveChangesAsync();
        await _lowStockNotificationService.RemoveAlertsForPartAsync(part.PartId);
        return Ok(new { message = "Part deleted." });
    }
}
