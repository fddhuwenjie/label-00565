using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using BomManagement.Data;
using BomManagement.Models;
using BomManagement.Services;
using BomManagement.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(opt => opt.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase);
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddDbContext<BomDbContext>(opt =>
    opt.UseSqlite(builder.Configuration.GetConnectionString("Default") ?? "Data Source=bom.db"));
builder.Services.AddScoped<ExcelImportService>();
builder.Services.AddScoped<PermissionService>();

var jwtKey = builder.Configuration["Jwt:Key"] ?? "BomManagementSecretKey2024Minimum32Chars!";
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(opt =>
    {
        opt.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateIssuer = false,
            ValidateAudience = false,
            ClockSkew = TimeSpan.Zero
        };
    });
builder.Services.AddAuthorization();

builder.Services.AddCors(opt =>
{
    opt.AddDefaultPolicy(p =>
    {
        p.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader();
    });
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<BomDbContext>();
    db.Database.EnsureCreated();
    try
    {
        // 初始化角色
        if (!db.Roles.Any())
        {
            db.Roles.AddRange(
                new Role { Code = "admin", Name = "管理员", Description = "系统管理员，拥有全部权限", Permissions = "bom:view,bom:add,bom:edit,bom:delete,bom:import,user:view,user:add,user:edit,user:delete,role:view,role:add,role:edit,role:delete,perm:view,perm:edit" },
                new Role { Code = "user", Name = "普通用户", Description = "普通用户，可查看和编辑物料", Permissions = "bom:view,bom:add,bom:edit,bom:delete,bom:import" },
                new Role { Code = "viewer", Name = "访客", Description = "只读权限，仅可查看物料清单", Permissions = "bom:view" }
            );
            db.SaveChanges();
        }
        // 初始化用户
        if (!db.Users.Any())
        {
            db.Users.Add(new User { Username = "admin", PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin123"), DisplayName = "管理员", Role = "admin", Status = "active" });
            db.Users.Add(new User { Username = "test", PasswordHash = BCrypt.Net.BCrypt.HashPassword("test123"), DisplayName = "测试用户", Role = "user", Status = "active" });
            db.SaveChanges();
        }
    }
    catch
    {
        try
        {
            db.Database.ExecuteSqlRaw("CREATE TABLE IF NOT EXISTS Users (Id INTEGER PRIMARY KEY AUTOINCREMENT, Username TEXT NOT NULL, PasswordHash TEXT NOT NULL, DisplayName TEXT, Role TEXT DEFAULT 'user', Status TEXT DEFAULT 'active')");
            db.Database.ExecuteSqlRaw("CREATE UNIQUE INDEX IF NOT EXISTS IX_Users_Username ON Users(Username)");
            db.Database.ExecuteSqlRaw("CREATE TABLE IF NOT EXISTS Roles (Id INTEGER PRIMARY KEY AUTOINCREMENT, Code TEXT NOT NULL, Name TEXT NOT NULL, Description TEXT, Permissions TEXT)");
            db.Database.ExecuteSqlRaw("CREATE UNIQUE INDEX IF NOT EXISTS IX_Roles_Code ON Roles(Code)");
            if (!db.Roles.Any())
            {
                db.Roles.AddRange(
                    new Role { Code = "admin", Name = "管理员", Description = "系统管理员，拥有全部权限", Permissions = "bom:view,bom:add,bom:edit,bom:delete,bom:import,user:view,user:add,user:edit,user:delete,role:view,role:add,role:edit,role:delete,perm:view,perm:edit" },
                    new Role { Code = "user", Name = "普通用户", Description = "普通用户，可查看和编辑物料", Permissions = "bom:view,bom:add,bom:edit,bom:delete,bom:import" },
                    new Role { Code = "viewer", Name = "访客", Description = "只读权限，仅可查看物料清单", Permissions = "bom:view" }
                );
                db.SaveChanges();
            }
            if (!db.Users.Any())
            {
                db.Users.Add(new User { Username = "admin", PasswordHash = BCrypt.Net.BCrypt.HashPassword("admin123"), DisplayName = "管理员", Role = "admin", Status = "active" });
                db.Users.Add(new User { Username = "test", PasswordHash = BCrypt.Net.BCrypt.HashPassword("test123"), DisplayName = "测试用户", Role = "user", Status = "active" });
                db.SaveChanges();
            }
        }
        catch { /* ignore */ }
    }
}

app.UseAuthentication();
app.UseAuthorization();

app.UseSwagger();
app.UseSwaggerUI();
app.UseCors();
app.MapControllers();

app.Lifetime.ApplicationStarted.Register(() =>
{
    var port = app.Configuration["ASPNETCORE_URLS"]?.Split(':').LastOrDefault()?.TrimEnd('/') ?? "5000";
    var hostPort = Environment.GetEnvironmentVariable("HOST_API_PORT") ?? "5001";
    Console.WriteLine("========================================");
    Console.WriteLine("Startup Success");
    Console.WriteLine($"Backend API: http://localhost:{hostPort}");
    Console.WriteLine($"Frontend Admin: http://localhost:8888");
    Console.WriteLine($"Swagger UI: http://localhost:{hostPort}/swagger");
    Console.WriteLine("========================================");
});

app.Run();
