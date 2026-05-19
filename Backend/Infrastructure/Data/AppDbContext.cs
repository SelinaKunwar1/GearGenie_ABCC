using Microsoft.EntityFrameworkCore;
using VehiclePartsSystem.Core.Entities;

namespace VehiclePartsSystem.Infrastructure.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users { get; set; }
    public DbSet<Part> Parts { get; set; }
    public DbSet<Vendor> Vendors { get; set; }
    public DbSet<PurchaseInvoice> PurchaseInvoices { get; set; }
    public DbSet<PurchaseInvoiceItem> PurchaseInvoiceItems { get; set; }
    public DbSet<LowStockAlert> LowStockAlerts { get; set; }
    public DbSet<SalesInvoice> SalesInvoices { get; set; }
    public DbSet<SalesInvoiceItem> SalesInvoiceItems { get; set; }
    public DbSet<Vehicle> Vehicles { get; set; }
    public DbSet<Appointment> Appointments { get; set; }
    public DbSet<CustomerNotification> CustomerNotifications { get; set; }
    public DbSet<PartRequest> PartRequests { get; set; }
    public DbSet<Review> Reviews { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Vehicle>()
            .HasKey(v => v.VehicleId);

        modelBuilder.Entity<Vehicle>()
            .HasOne(v => v.User)
            .WithMany()
            .HasForeignKey(v => v.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Vendor>()
            .HasKey(v => v.VendorId);

        modelBuilder.Entity<Part>()
            .HasKey(p => p.PartId);

        modelBuilder.Entity<Part>()
            .HasOne(p => p.Vendor)
            .WithMany()
            .HasForeignKey(p => p.VendorId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<PurchaseInvoice>()
            .HasKey(pi => pi.InvoiceId);

        modelBuilder.Entity<PurchaseInvoice>()
            .HasOne(pi => pi.Vendor)
            .WithMany()
            .HasForeignKey(pi => pi.VendorId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<PurchaseInvoiceItem>()
            .HasKey(item => item.PurchaseInvoiceItemId);

        modelBuilder.Entity<PurchaseInvoiceItem>()
            .HasOne(item => item.Invoice)
            .WithMany(invoice => invoice.Items)
            .HasForeignKey(item => item.InvoiceId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<PurchaseInvoiceItem>()
            .HasOne(item => item.Part)
            .WithMany()
            .HasForeignKey(item => item.PartId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<LowStockAlert>()
            .HasKey(alert => alert.LowStockAlertId);

        modelBuilder.Entity<LowStockAlert>()
            .HasIndex(alert => alert.PartId)
            .IsUnique();

        modelBuilder.Entity<LowStockAlert>()
            .HasOne(alert => alert.Part)
            .WithMany()
            .HasForeignKey(alert => alert.PartId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<SalesInvoice>()
            .ToTable("SalesInvoices")
            .HasKey(invoice => invoice.SalesInvoiceId);

        modelBuilder.Entity<SalesInvoice>()
            .HasOne(invoice => invoice.Customer)
            .WithMany()
            .HasForeignKey(invoice => invoice.CustomerProfileId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<SalesInvoice>()
            .HasOne(invoice => invoice.Staff)
            .WithMany()
            .HasForeignKey(invoice => invoice.StaffId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<SalesInvoiceItem>()
            .ToTable("SalesInvoiceItems")
            .HasKey(item => item.SalesInvoiceItemId);

        modelBuilder.Entity<SalesInvoiceItem>()
            .HasOne(item => item.SalesInvoice)
            .WithMany(invoice => invoice.Items)
            .HasForeignKey(item => item.SalesInvoiceId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<SalesInvoiceItem>()
            .HasOne(item => item.Part)
            .WithMany()
            .HasForeignKey(item => item.PartId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Appointment>()
            .HasKey(a => a.AppointmentId);

        modelBuilder.Entity<Appointment>()
            .HasOne(a => a.Customer)
            .WithMany()
            .HasForeignKey(a => a.CustomerProfileId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<CustomerNotification>()
            .HasKey(n => n.Id);

        modelBuilder.Entity<CustomerNotification>()
            .HasOne(n => n.User)
            .WithMany()
            .HasForeignKey(n => n.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<PartRequest>()
            .ToTable("PartRequests")
            .HasKey(pr => pr.Id);
        
        modelBuilder.Entity<PartRequest>()
            .Property(pr => pr.Id).HasColumnName("Id");
        modelBuilder.Entity<PartRequest>()
            .Property(pr => pr.CustomerId).HasColumnName("CustomerId");
        modelBuilder.Entity<PartRequest>()
            .Property(pr => pr.PartName).HasColumnName("PartName");
        modelBuilder.Entity<PartRequest>()
            .Property(pr => pr.Description).HasColumnName("Description");
        modelBuilder.Entity<PartRequest>()
            .Property(pr => pr.VehicleInfo).HasColumnName("VehicleInfo");
        modelBuilder.Entity<PartRequest>()
            .Property(pr => pr.Urgency).HasColumnName("Urgency");
        modelBuilder.Entity<PartRequest>()
            .Property(pr => pr.Status).HasColumnName("Status");
        modelBuilder.Entity<PartRequest>()
            .Property(pr => pr.CreatedAt).HasColumnName("CreatedAt");

        modelBuilder.Entity<PartRequest>()
            .HasOne(pr => pr.Customer)
            .WithMany()
            .HasForeignKey(pr => pr.CustomerId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Review>()
            .ToTable("Reviews")
            .HasKey(r => r.Id);

        modelBuilder.Entity<Review>()
            .Property(r => r.Id).HasColumnName("Id");
        modelBuilder.Entity<Review>()
            .Property(r => r.CustomerId).HasColumnName("CustomerId");
        modelBuilder.Entity<Review>()
            .Property(r => r.Rating).HasColumnName("Rating");
        modelBuilder.Entity<Review>()
            .Property(r => r.ServiceType).HasColumnName("ServiceType");
        modelBuilder.Entity<Review>()
            .Property(r => r.Comment).HasColumnName("Comment");
        modelBuilder.Entity<Review>()
            .Property(r => r.CreatedAt).HasColumnName("CreatedAt");

        modelBuilder.Entity<Review>()
            .HasOne(r => r.Customer)
            .WithMany()
            .HasForeignKey(r => r.CustomerId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}