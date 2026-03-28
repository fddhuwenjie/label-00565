using Microsoft.EntityFrameworkCore;
using BomManagement.Models;

namespace BomManagement.Data;

public class BomDbContext : DbContext
{
    public BomDbContext(DbContextOptions<BomDbContext> options) : base(options) { }

    public DbSet<BomItem> BomItems => Set<BomItem>();
    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.Entity<BomItem>(e =>
        {
            e.HasIndex(x => new { x.Level, x.Code }).IsUnique();
        });
        mb.Entity<User>(e =>
        {
            e.HasIndex(x => x.Username).IsUnique();
        });
        mb.Entity<Role>(e =>
        {
            e.HasIndex(x => x.Code).IsUnique();
        });
    }
}
