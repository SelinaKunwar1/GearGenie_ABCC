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
public class StaffController : ControllerBase
{
    private readonly AppDbContext _context;

    public StaffController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var staff = await _context.Users
            .Where(u => u.Role == "Staff")
            .OrderBy(u => u.Id)
            .Select(u => new
            {
                u.Id,
                u.Name,
                u.Email,
                u.Role,
                u.IsActive
            })
            .ToListAsync();

        return Ok(staff);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateStaffDto dto)
    {
        if (await _context.Users.AnyAsync(u => u.Email == dto.Email))
        {
            return BadRequest("User already exists.");
        }

        var user = new User
        {
            Name = dto.Name,
            Email = dto.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
            Role = "Staff",
            IsActive = true
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            user.Id,
            user.Name,
            user.Email,
            user.Role,
            user.IsActive
        });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateStaffDto dto)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == id && u.Role == "Staff");
        if (user == null)
        {
            return NotFound("Staff not found.");
        }

        var duplicateEmail = await _context.Users.AnyAsync(u => u.Email == dto.Email && u.Id != id);
        if (duplicateEmail)
        {
            return BadRequest("Email already exists.");
        }

        user.Name = dto.Name;
        user.Email = dto.Email;
        user.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            user.Id,
            user.Name,
            user.Email,
            user.Role,
            user.IsActive
        });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == id && u.Role == "Staff");
        if (user == null)
        {
            return NotFound("Staff not found.");
        }

        // Check if staff has associated sales invoices
        var hasInvoices = await _context.SalesInvoices.AnyAsync(si => si.StaffId == id);
        if (hasInvoices)
        {
            // Cannot hard-delete due to FK constraints — deactivate instead
            user.IsActive = false;
            await _context.SaveChangesAsync();
            return Ok(new { message = "Staff has existing sales records and was deactivated instead of deleted." });
        }

        _context.Users.Remove(user);
        await _context.SaveChangesAsync();
        return Ok(new { message = "Staff deleted." });
    }
}
