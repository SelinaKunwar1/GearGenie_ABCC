using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using VehiclePartsSystem.Api.DTOs;
using VehiclePartsSystem.Core.Entities;
using VehiclePartsSystem.Infrastructure.Data;

namespace VehiclePartsSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _env;

    public AuthController(AppDbContext context, IConfiguration configuration, IWebHostEnvironment env)
    {
        _context = context;
        _configuration = configuration;
        _env = env;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromForm] RegisterDto request)
    {
        if (_context.Users.Any(u => u.Email == request.Email))
        {
            return BadRequest("User already exists.");
        }

        var user = new User
        {
            Name = request.Name,
            Email = request.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = "Customer",
            PhoneNumber = request.PhoneNumber ?? string.Empty,
            Address = request.Address ?? string.Empty
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        if (!string.IsNullOrEmpty(request.VehicleMake) || request.VehiclePhoto != null)
        {
            string? imageUrl = null;
            if (request.VehiclePhoto != null && request.VehiclePhoto.Length > 0)
            {
                var uploadsFolder = Path.Combine(_env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"), "uploads", "vehicles");
                Directory.CreateDirectory(uploadsFolder);

                var uniqueFileName = Guid.NewGuid().ToString() + "_" + request.VehiclePhoto.FileName;
                var filePath = Path.Combine(uploadsFolder, uniqueFileName);

                using (var fileStream = new FileStream(filePath, FileMode.Create))
                {
                    await request.VehiclePhoto.CopyToAsync(fileStream);
                }

                imageUrl = $"/uploads/vehicles/{uniqueFileName}";
            }

            var vehicle = new Vehicle
            {
                CustomerProfileId = user.Id,
                UserId = user.Id,
                Make = request.VehicleMake ?? string.Empty,
                Model = request.VehicleModel ?? string.Empty,
                Year = request.VehicleYear,
                VIN = request.VehicleVin ?? string.Empty,
                LicensePlate = request.VehicleLicensePlate ?? string.Empty,
                Mileage = request.VehicleMileage,
                ImageUrl = imageUrl
            };

            _context.Vehicles.Add(vehicle);
            await _context.SaveChangesAsync();
        }

        return Ok(new { message = "User registered successfully." });
    }

    [HttpPost("login")]
    public IActionResult Login([FromBody] LoginDto request)
    {
        var user = _context.Users.FirstOrDefault(u => u.Email == request.Email);
        if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return Unauthorized("Invalid credentials.");
        }

        if (!user.IsActive)
        {
            return Unauthorized("Account is inactive.");
        }

        var token = GenerateJwtToken(user);
        return Ok(new { token });
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("create-user")]
    public IActionResult CreateUser([FromBody] CreateUserDto request)
    {
        if (request.Role != "Admin" && request.Role != "Staff" && request.Role != "Customer")
        {
            return BadRequest("Invalid role.");
        }

        if (_context.Users.Any(u => u.Email == request.Email))
        {
            return BadRequest("User already exists.");
        }

        var user = new User
        {
            Name = request.Name,
            Email = request.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = request.Role,
            IsActive = true
        };

        _context.Users.Add(user);
        _context.SaveChanges();

        return Ok(new { message = "User created successfully." });
    }

    [Authorize(Roles = "Admin")]
    [HttpGet("admin-data")]
    public IActionResult GetAdminData()
    {
        return Ok(new { data = "This is secured admin data" });
    }

    [Authorize(Roles = "Staff")]
    [HttpGet("staff-data")]
    public IActionResult GetStaffData()
    {
        return Ok(new { data = "This is secured staff data" });
    }

    [Authorize(Roles = "Customer")]
    [HttpGet("customer-data")]
    public IActionResult GetCustomerData()
    {
        return Ok(new { data = "This is secured customer data" });
    }

    private string GenerateJwtToken(User user)
    {
        var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!));
        var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, user.Email),
            new Claim("id", user.Id.ToString()),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: DateTime.Now.AddHours(2),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}