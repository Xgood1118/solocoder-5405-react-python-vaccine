import sys
import os
from datetime import datetime, date, timedelta

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import db
from app.routers.vaccine import init_vaccines


def init_sample_data():
    init_vaccines()

    sample_children = [
        {
            "name": "张小明",
            "gender": "男",
            "birth_date": "2024-01-15",
            "parent_phone": "13800138001",
            "id_card": "110101202401151234",
            "birth_hospital": "北京市第一人民医院",
            "allergies": [],
            "contraindications": [],
        },
        {
            "name": "李小红",
            "gender": "女",
            "birth_date": "2024-03-20",
            "parent_phone": "13900139002",
            "id_card": "110101202403205678",
            "birth_hospital": "北京协和医院",
            "allergies": ["鸡蛋"],
            "contraindications": ["哮喘"],
        },
        {
            "name": "王小强",
            "gender": "男",
            "birth_date": "2023-06-10",
            "parent_phone": "13700137003",
            "id_card": "110101202306109012",
            "birth_hospital": "北京儿童医院",
            "allergies": ["青霉素"],
            "contraindications": [],
        },
        {
            "name": "赵小美",
            "gender": "女",
            "birth_date": "2022-09-05",
            "parent_phone": "13600136004",
            "id_card": "110101202209053456",
            "birth_hospital": "北大第一医院",
            "allergies": [],
            "contraindications": [],
        },
    ]

    for child_data in sample_children:
        child_id = db.generate_id("C")
        now = datetime.now().isoformat()
        child = {
            "id": child_id,
            **child_data,
            "created_at": now,
            "updated_at": now,
        }
        db.children[child_id] = child
        db.update_allergy_index(child_id, child_data["allergies"])

    sample_batches = [
        {"vaccine_id": "V001", "batch_number": "HB202401001", "quantity": 100, "manufacture_date": "2024-01-01", "expiry_date": "2026-01-01", "manufacturer": "北京生物制品研究所"},
        {"vaccine_id": "V001", "batch_number": "HB202403002", "quantity": 200, "manufacture_date": "2024-03-15", "expiry_date": "2026-03-15", "manufacturer": "北京生物制品研究所"},
        {"vaccine_id": "V002", "batch_number": "BCG202401001", "quantity": 150, "manufacture_date": "2024-01-10", "expiry_date": "2025-01-10", "manufacturer": "成都生物制品研究所"},
        {"vaccine_id": "V003", "batch_number": "IPV202402001", "quantity": 120, "manufacture_date": "2024-02-20", "expiry_date": "2026-02-20", "manufacturer": "中国医学科学院"},
        {"vaccine_id": "V004", "batch_number": "DTaP202401001", "quantity": 180, "manufacture_date": "2024-01-25", "expiry_date": "2025-07-25", "manufacturer": "武汉生物制品研究所"},
        {"vaccine_id": "V004", "batch_number": "DTaP202404002", "quantity": 160, "manufacture_date": "2024-04-01", "expiry_date": "2025-10-01", "manufacturer": "武汉生物制品研究所"},
        {"vaccine_id": "V005", "batch_number": "MMR202401001", "quantity": 130, "manufacture_date": "2024-01-05", "expiry_date": "2025-01-05", "manufacturer": "上海生物制品研究所"},
        {"vaccine_id": "V006", "batch_number": "JE202401001", "quantity": 140, "manufacture_date": "2024-01-15", "expiry_date": "2025-01-15", "manufacturer": "长春生物制品研究所"},
        {"vaccine_id": "V007", "batch_number": "MPV202401001", "quantity": 110, "manufacture_date": "2024-01-20", "expiry_date": "2025-01-20", "manufacturer": "兰州生物制品研究所"},
        {"vaccine_id": "V008", "batch_number": "MPVAC202401001", "quantity": 90, "manufacture_date": "2024-01-25", "expiry_date": "2025-01-25", "manufacturer": "兰州生物制品研究所"},
        {"vaccine_id": "V009", "batch_number": "HepA202401001", "quantity": 100, "manufacture_date": "2024-02-01", "expiry_date": "2025-02-01", "manufacturer": "浙江普康生物技术"},
        {"vaccine_id": "V010", "batch_number": "DT202401001", "quantity": 80, "manufacture_date": "2024-02-05", "expiry_date": "2025-02-05", "manufacturer": "武汉生物制品研究所"},
        {"vaccine_id": "V101", "batch_number": "PCV13-20240101", "quantity": 50, "manufacture_date": "2024-01-10", "expiry_date": "2026-01-10", "manufacturer": "辉瑞制药"},
        {"vaccine_id": "V102", "batch_number": "HIB202401001", "quantity": 60, "manufacture_date": "2024-01-15", "expiry_date": "2025-07-15", "manufacturer": "赛诺菲巴斯德"},
        {"vaccine_id": "V103", "batch_number": "RV202401001", "quantity": 70, "manufacture_date": "2024-02-01", "expiry_date": "2025-02-01", "manufacturer": "兰州生物制品研究所"},
        {"vaccine_id": "V104", "batch_number": "VarV202401001", "quantity": 45, "manufacture_date": "2024-01-20", "expiry_date": "2025-01-20", "manufacturer": "上海生物制品研究所"},
        {"vaccine_id": "V105", "batch_number": "IIV202401001", "quantity": 200, "manufacture_date": "2024-09-01", "expiry_date": "2025-06-30", "manufacturer": "华兰生物疫苗"},
        {"vaccine_id": "V106", "batch_number": "PPV23-20240101", "quantity": 30, "manufacture_date": "2024-01-25", "expiry_date": "2026-01-25", "manufacturer": "默沙东"},
    ]

    for batch_data in sample_batches:
        batch_id = db.generate_id("B")
        now = datetime.now().isoformat()
        vaccine = db.vaccines.get(batch_data["vaccine_id"])
        batch = {
            "id": batch_id,
            "vaccine_id": batch_data["vaccine_id"],
            "vaccine_name": vaccine["name"] if vaccine else "",
            "batch_number": batch_data["batch_number"],
            "quantity": batch_data["quantity"],
            "available_quantity": batch_data["quantity"],
            "manufacture_date": batch_data["manufacture_date"],
            "expiry_date": batch_data["expiry_date"],
            "manufacturer": batch_data["manufacturer"],
            "frozen": False,
            "frozen_reason": None,
            "version": 0,
            "created_at": now,
            "updated_at": now,
        }
        db.stock_batches[batch_id] = batch

        stock_log = {
            "id": db.generate_id("SL"),
            "batch_id": batch_id,
            "batch_number": batch_data["batch_number"],
            "vaccine_id": batch_data["vaccine_id"],
            "vaccine_name": vaccine["name"] if vaccine else "",
            "change_type": "stock_in",
            "quantity": batch_data["quantity"],
            "operator": "system",
            "operated_at": now,
            "remark": "初始化入库",
        }
        db.stock_logs.append(stock_log)

    print(f"初始化完成：")
    print(f"  - 疫苗种类: {len(db.vaccines)} 种")
    print(f"  - 儿童档案: {len(db.children)} 份")
    print(f"  - 库存批次: {len(db.stock_batches)} 批")

    return db


if __name__ == "__main__":
    init_sample_data()
    print("示例数据初始化成功！")
