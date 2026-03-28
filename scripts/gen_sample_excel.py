#!/usr/bin/env python3
"""生成 BOM 测试 Excel 文件"""

try:
    from openpyxl import Workbook
except ImportError:
    print("请先安装 openpyxl: pip install openpyxl")
    exit(1)

# 表头：Code, Name, Description, Spec, Quantity, Unit, ParentCode
headers = ["Code", "Name", "Description", "Spec", "Quantity", "Unit", "ParentCode"]

# 五层 BOM 示例数据（电梯企业）
rows = [
    # SCS 层
    ["SCS001", "电梯系统", "顶层系统架构", "-", 1, "套", ""],
    ["SCS002", "对重系统", "对重子系统", "-", 1, "套", ""],
    # CODS 层
    ["CODS001", "轿厢模块", "轿厢子系统", "标准型", 1, "套", "SCS001"],
    ["CODS002", "门机模块", "门机子系统", "中分门", 1, "套", "SCS001"],
    ["CODS003", "导轨模块", "导轨子系统", "T型轨", 2, "套", "SCS002"],
    # ODS 层
    ["ODS001", "轿厢框架", "轿厢主框架", "冷轧钢板", 1, "套", "CODS001"],
    ["ODS002", "轿厢地板", "轿厢地板组件", "防滑花纹板", 1, "套", "CODS001"],
    ["ODS003", "门板组件", "电梯门板", "不锈钢304", 2, "件", "CODS002"],
    # EBOM 层
    ["EBOM001", "轿底梁", "轿厢底部横梁", "槽钢10#", 2, "件", "ODS001"],
    ["EBOM002", "轿顶梁", "轿厢顶部横梁", "槽钢10#", 2, "件", "ODS001"],
    ["EBOM003", "地板垫层", "地板缓冲垫", "橡胶垫5mm", 1, "套", "ODS002"],
    # PART 层
    ["PART001", "槽钢", "10#槽钢", "Q235 6m", 4, "根", "EBOM001"],
    ["PART002", "螺栓", "M12x40", "304不锈钢", 24, "个", "EBOM001"],
    ["PART003", "橡胶垫", "防滑橡胶垫", "5mm厚 1m²", 1, "张", "EBOM003"],
]

wb = Workbook()
ws = wb.active
ws.title = "BOM"
ws.append(headers)
for row in rows:
    ws.append(row)

out_path = "sample_bom.xlsx"
wb.save(out_path)
print(f"已生成: {out_path}")
