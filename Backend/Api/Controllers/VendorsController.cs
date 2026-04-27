using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Api.DTOs;
using VehiclePartsSystem.Core.Entities;
using VehiclePartsSystem.Infrastructure.Data;

namespace VehiclePartsSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class VendorsController : ControllerBase
{
    private readonly AppDbContext _context;

    public VendorsController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var vendors = await _context.Vendors
            .OrderBy(v => v.VendorId)
            .ToListAsync();

        return Ok(vendors);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateVendorDto dto)
    {
        if (await _context.Vendors.AnyAsync(v => v.Email == dto.Email))
        {
            return BadRequest("Vendor email already exists.");
        }

        var vendor = new Vendor
        {
            Name = dto.Name,
            Contact = dto.Contact,
            Email = dto.Email,
            Address = dto.Address
        };

        _context.Vendors.Add(vendor);
        await _context.SaveChangesAsync();
        return Ok(vendor);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateVendorDto dto)
    {
        var vendor = await _context.Vendors.FirstOrDefaultAsync(v => v.VendorId == id);
        if (vendor == null)
        {
            return NotFound("Vendor not found.");
        }

        var duplicateEmail = await _context.Vendors.AnyAsync(v => v.Email == dto.Email && v.VendorId != id);
        if (duplicateEmail)
        {
            return BadRequest("Vendor email already exists.");
        }

        vendor.Name = dto.Name;
        vendor.Contact = dto.Contact;
        vendor.Email = dto.Email;
        vendor.Address = dto.Address;

        await _context.SaveChangesAsync();
        return Ok(vendor);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var vendor = await _context.Vendors.FirstOrDefaultAsync(v => v.VendorId == id);
        if (vendor == null)
        {
            return NotFound("Vendor not found.");
        }

        var hasParts = await _context.Parts.AnyAsync(p => p.VendorId == id);
        if (hasParts)
        {
            return BadRequest("Cannot delete vendor with linked parts.");
        }

        _context.Vendors.Remove(vendor);
        await _context.SaveChangesAsync();
        return Ok(new { message = "Vendor deleted." });
    }
}
