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
    public DbSet<LoyaltyAccount> LoyaltyAccounts { get; set; }
    public DbSet<LoyaltyTransaction> LoyaltyTransactions { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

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
            .HasKey(invoice => invoice.InvoiceId);

        modelBuilder.Entity<SalesInvoice>()
            .HasOne(invoice => invoice.Customer)
            .WithMany()
            .HasForeignKey(invoice => invoice.CustomerId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<SalesInvoice>()
            .HasOne(invoice => invoice.Staff)
            .WithMany()
            .HasForeignKey(invoice => invoice.StaffId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<SalesInvoiceItem>()
            .HasKey(item => item.SalesInvoiceItemId);

        modelBuilder.Entity<SalesInvoiceItem>()
            .HasOne(item => item.Invoice)
            .WithMany(invoice => invoice.Items)
            .HasForeignKey(item => item.InvoiceId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<SalesInvoiceItem>()
            .HasOne(item => item.Part)
            .WithMany()
            .HasForeignKey(item => item.PartId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<LoyaltyAccount>()
            .HasKey(la => la.LoyaltyAccountId);

        modelBuilder.Entity<LoyaltyAccount>()
            .HasOne(la => la.Customer)
            .WithMany()
            .HasForeignKey(la => la.CustomerId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<LoyaltyAccount>()
            .HasIndex(la => la.CustomerId)
            .IsUnique();

        modelBuilder.Entity<LoyaltyTransaction>()
            .HasKey(lt => lt.LoyaltyTransactionId);

        modelBuilder.Entity<LoyaltyTransaction>()
            .HasOne(lt => lt.LoyaltyAccount)
            .WithMany(la => la.Transactions)
            .HasForeignKey(lt => lt.LoyaltyAccountId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<LoyaltyTransaction>()
            .HasOne(lt => lt.SalesInvoice)
            .WithMany()
            .HasForeignKey(lt => lt.SalesInvoiceId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}