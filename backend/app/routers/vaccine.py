from fastapi import APIRouter, HTTPException
from typing import List
from ..database import db
from ..models.vaccine import VaccineResponse, VaccineDoseRule
from ..utils.date_utils import months_to_days

router = APIRouter(prefix="/api/vaccines", tags=["疫苗字典"])

VACCINE_DATA = [
    {
        "id": "V001",
        "name": "乙肝疫苗",
        "code": "HepB",
        "category": "一类",
        "description": "乙型肝炎疫苗，预防乙型病毒性肝炎",
        "total_doses": 3,
        "egg_allergy_contraindicated": False,
        "common_contraindications": ["发热", "急性疾病", "严重慢性疾病"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 0, "min_interval_days": 0},
            {"dose_number": 2, "min_age_days": 30, "min_interval_days": 28},
            {"dose_number": 3, "min_age_days": 180, "min_interval_days": 150},
        ],
    },
    {
        "id": "V002",
        "name": "卡介苗",
        "code": "BCG",
        "category": "一类",
        "description": "卡介苗，预防结核病",
        "total_doses": 1,
        "egg_allergy_contraindicated": False,
        "common_contraindications": ["发热", "急性疾病", "免疫缺陷"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 0, "min_interval_days": 0},
        ],
    },
    {
        "id": "V003",
        "name": "脊灰灭活疫苗",
        "code": "IPV",
        "category": "一类",
        "description": "脊髓灰质炎灭活疫苗",
        "total_doses": 4,
        "egg_allergy_contraindicated": False,
        "common_contraindications": ["发热", "急性疾病"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 60, "min_interval_days": 0},
            {"dose_number": 2, "min_age_days": 90, "min_interval_days": 28},
            {"dose_number": 3, "min_age_days": 120, "min_interval_days": 28},
            {"dose_number": 4, "min_age_days": 1095, "min_interval_days": 973},
        ],
    },
    {
        "id": "V004",
        "name": "百白破疫苗",
        "code": "DTaP",
        "category": "一类",
        "description": "百日咳、白喉、破伤风联合疫苗",
        "total_doses": 4,
        "egg_allergy_contraindicated": False,
        "common_contraindications": ["发热", "急性疾病", "神经系统疾病"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 90, "min_interval_days": 0},
            {"dose_number": 2, "min_age_days": 120, "min_interval_days": 28},
            {"dose_number": 3, "min_age_days": 150, "min_interval_days": 28},
            {"dose_number": 4, "min_age_days": 540, "min_interval_days": 390},
        ],
    },
    {
        "id": "V005",
        "name": "麻腮风疫苗",
        "code": "MMR",
        "category": "一类",
        "description": "麻疹、腮腺炎、风疹联合疫苗",
        "total_doses": 2,
        "egg_allergy_contraindicated": True,
        "common_contraindications": ["发热", "急性疾病", "鸡蛋过敏", "免疫缺陷"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 240, "min_interval_days": 0},
            {"dose_number": 2, "min_age_days": 540, "min_interval_days": 180},
        ],
    },
    {
        "id": "V006",
        "name": "乙脑减毒活疫苗",
        "code": "JE-L",
        "category": "一类",
        "description": "流行性乙型脑炎减毒活疫苗",
        "total_doses": 2,
        "egg_allergy_contraindicated": True,
        "common_contraindications": ["发热", "急性疾病", "鸡蛋过敏", "免疫缺陷"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 240, "min_interval_days": 0},
            {"dose_number": 2, "min_age_days": 730, "min_interval_days": 490},
        ],
    },
    {
        "id": "V007",
        "name": "A群流脑多糖疫苗",
        "code": "MPV-A",
        "category": "一类",
        "description": "A群脑膜炎球菌多糖疫苗",
        "total_doses": 2,
        "egg_allergy_contraindicated": False,
        "common_contraindications": ["发热", "急性疾病", "神经系统疾病"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 180, "min_interval_days": 0},
            {"dose_number": 2, "min_age_days": 270, "min_interval_days": 90},
        ],
    },
    {
        "id": "V008",
        "name": "A群C群流脑多糖疫苗",
        "code": "MPV-AC",
        "category": "一类",
        "description": "A群C群脑膜炎球菌多糖疫苗",
        "total_doses": 2,
        "egg_allergy_contraindicated": False,
        "common_contraindications": ["发热", "急性疾病", "神经系统疾病"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 1095, "min_interval_days": 0},
            {"dose_number": 2, "min_age_days": 2190, "min_interval_days": 1095},
        ],
    },
    {
        "id": "V009",
        "name": "甲肝减毒活疫苗",
        "code": "HepA-L",
        "category": "一类",
        "description": "甲型肝炎减毒活疫苗",
        "total_doses": 1,
        "egg_allergy_contraindicated": False,
        "common_contraindications": ["发热", "急性疾病", "免疫缺陷"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 540, "min_interval_days": 0},
        ],
    },
    {
        "id": "V010",
        "name": "白破疫苗",
        "code": "DT",
        "category": "一类",
        "description": "白喉、破伤风联合疫苗",
        "total_doses": 1,
        "egg_allergy_contraindicated": False,
        "common_contraindications": ["发热", "急性疾病", "神经系统疾病"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 2190, "min_interval_days": 0},
        ],
    },
    {
        "id": "V011",
        "name": "麻腮风疫苗（加强）",
        "code": "MMR-Boost",
        "category": "一类",
        "description": "麻疹、腮腺炎、风疹联合疫苗加强针",
        "total_doses": 1,
        "egg_allergy_contraindicated": True,
        "common_contraindications": ["发热", "急性疾病", "鸡蛋过敏", "免疫缺陷"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 1460, "min_interval_days": 0},
        ],
    },
    {
        "id": "V101",
        "name": "13价肺炎球菌结合疫苗",
        "code": "PCV13",
        "category": "二类",
        "description": "13价肺炎球菌多糖结合疫苗，预防肺炎球菌感染",
        "total_doses": 4,
        "egg_allergy_contraindicated": False,
        "common_contraindications": ["发热", "急性疾病"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 60, "min_interval_days": 0},
            {"dose_number": 2, "min_age_days": 120, "min_interval_days": 60},
            {"dose_number": 3, "min_age_days": 180, "min_interval_days": 60},
            {"dose_number": 4, "min_age_days": 365, "min_interval_days": 185},
        ],
    },
    {
        "id": "V102",
        "name": "HIB疫苗",
        "code": "Hib",
        "category": "二类",
        "description": "b型流感嗜血杆菌结合疫苗",
        "total_doses": 4,
        "egg_allergy_contraindicated": False,
        "common_contraindications": ["发热", "急性疾病"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 60, "min_interval_days": 0},
            {"dose_number": 2, "min_age_days": 120, "min_interval_days": 60},
            {"dose_number": 3, "min_age_days": 180, "min_interval_days": 60},
            {"dose_number": 4, "min_age_days": 540, "min_interval_days": 360},
        ],
    },
    {
        "id": "V103",
        "name": "口服轮状病毒活疫苗",
        "code": "RV",
        "category": "二类",
        "description": "口服轮状病毒活疫苗",
        "total_doses": 3,
        "egg_allergy_contraindicated": False,
        "common_contraindications": ["发热", "急性疾病", "胃肠道疾病"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 60, "min_interval_days": 0},
            {"dose_number": 2, "min_age_days": 120, "min_interval_days": 60},
            {"dose_number": 3, "min_age_days": 240, "min_interval_days": 120},
        ],
    },
    {
        "id": "V104",
        "name": "水痘减毒活疫苗",
        "code": "VarV",
        "category": "二类",
        "description": "水痘减毒活疫苗",
        "total_doses": 2,
        "egg_allergy_contraindicated": True,
        "common_contraindications": ["发热", "急性疾病", "鸡蛋过敏", "免疫缺陷"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 365, "min_interval_days": 0},
            {"dose_number": 2, "min_age_days": 1460, "min_interval_days": 1095},
        ],
    },
    {
        "id": "V105",
        "name": "流感疫苗",
        "code": "IIV",
        "category": "二类",
        "description": "流感病毒裂解疫苗，每年接种",
        "total_doses": 1,
        "egg_allergy_contraindicated": True,
        "common_contraindications": ["发热", "急性疾病", "鸡蛋过敏"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 180, "min_interval_days": 0},
        ],
    },
    {
        "id": "V106",
        "name": "23价肺炎球菌多糖疫苗",
        "code": "PPV23",
        "category": "二类",
        "description": "23价肺炎球菌多糖疫苗",
        "total_doses": 1,
        "egg_allergy_contraindicated": False,
        "common_contraindications": ["发热", "急性疾病"],
        "dose_rules": [
            {"dose_number": 1, "min_age_days": 730, "min_interval_days": 0},
        ],
    },
]


def init_vaccines():
    for v in VACCINE_DATA:
        db.vaccines[v["id"]] = v


@router.on_event("startup")
def on_startup():
    init_vaccines()


@router.get("", response_model=List[VaccineResponse])
def list_vaccines(category: str = ""):
    result = []
    for v in db.vaccines.values():
        if category and v["category"] != category:
            continue
        result.append(v)
    return result


@router.get("/{vaccine_id}", response_model=VaccineResponse)
def get_vaccine(vaccine_id: str):
    vaccine = db.vaccines.get(vaccine_id)
    if not vaccine:
        raise HTTPException(status_code=404, detail="疫苗不存在")
    return vaccine
