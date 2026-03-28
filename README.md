# BOM 管理系统

电梯企业五层 BOM（物料清单）管理系统，支持 SCS、CODS、ODS、EBOM、PART 五个层级，Excel 导入、增删改查及预留层级关联功能。

---

## 1 How to Run

```bash
# 克隆项目后，在项目根目录执行
docker compose up --build -d

# 若 8888 或 5001 端口被占用，可修改 docker-compose.yml 中的端口映射
# 启动后访问
# 管理后台: http://localhost:8888
# 后端 API: http://localhost:5001
# Swagger:  http://localhost:5001/swagger
```

---

## 2 Services

| 服务 | 端口 | 说明 |
|------|------|------|
| frontend-admin | 8888 | BOM 管理后台（Web UI） |
| backend | 5001 | ASP.NET Core Web API、Swagger |

---

## 3 测试账号

| 用户名 | 密码 | 角色 |
|--------|------|------|
| admin | admin123 | 管理员 |
| test | test123 | 普通用户 |

访问 `http://localhost:8888` 使用上述账号登录后即可操作。若登录失败，可尝试 `docker compose down -v` 删除数据卷后重新 `docker compose up -d` 以初始化用户表。

**Excel 模板格式**（第一行为表头，从第二行起为数据）：

| Code | Name | Description | Spec | Quantity | Unit | ParentCode |
|------|------|--------------|------|----------|------|------------|
| SCS001 | 电梯系统 | 顶层系统 | - | 1 | 套 | |
| CODS001 | 轿厢模块 | 轿厢子系统 | - | 1 | 套 | SCS001 |

---

## 4 题目内容

使用 C# .NET 框架设计 BOM 管理系统，主要工程如下：

- **backend**：后端项目（ASP.NET Core，容器化使用 .NET 8 以支持 ARM/X86 跨平台）
- **frontend-admin**：管理后台（HTML + JS + Tailwind CSS）

**功能**：
- 电梯企业 5 层 BOM：SCS、CODS、ODS、EBOM、PART（按顺序命名）
- 从 Excel 读取数据到数据库
- 在界面 DataTable 中展示
- 通过按钮实现增删改查
- 预留层级关联功能（ParentId、ParentCode 字段），后续可根据层级规则实现 BOM 自动生成

**技术栈**：
- 后端：ASP.NET Core 8、EF Core、SQLite、ClosedXML
- 前端：HTML5、Tailwind CSS、原生 JavaScript
- Docker：多阶段构建，支持 ARM64 与 X86_64
