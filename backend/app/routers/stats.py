from fastapi import APIRouter
from typing import List, Dict, Any
from datetime import datetime, date, timedelta
from ..database import db
from ..utils.date_utils import days_between, age_in_days

router = APIRouter(prefix="/api/stats", tags=["统计报表"])


@router.get("/vaccination-rates")
def get_vaccination_rates(year_month: str = ""):
    if not year_month:
        today = date.today()
        year_month = today.strftime("%Y-%m")

    year, month = map(int, year_month.split("-"))
    month_start = date(year, month, 1)
    if month == 12:
        month_end = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        month_end = date(year, month + 1, 1) - timedelta(days=1)

    result = []
    for vaccine in db.vaccines.values():
        total_due = 0
        total_vaccinated = 0

        for child in db.children.values():
            birth_date = datetime.strptime(child["birth_date"], "%Y-%m-%d").date()

            for dose_rule in vaccine["dose_rules"]:
                min_age_days = dose_rule["min_age_days"]
                due_date = birth_date + timedelta(days=min_age_days)

                if due_date <= month_end:
                    total_due += 1

                    has_record = any(
                        r["vaccine_id"] == vaccine["id"]
                        and r["dose_number"] == dose_rule["dose_number"]
                        and r["vaccination_date"] <= month_end.strftime("%Y-%m-%d")
                        and not r["voided"]
                        for r in db.records.values()
                        if r["child_id"] == child["id"]
                    )
                    if has_record:
                        total_vaccinated += 1

        rate = round((total_vaccinated / total_due * 100), 2) if total_due > 0 else 0

        result.append({
            "vaccine_id": vaccine["id"],
            "vaccine_name": vaccine["name"],
            "category": vaccine["category"],
            "total_due": total_due,
            "total_vaccinated": total_vaccinated,
            "vaccination_rate": rate,
            "year_month": year_month,
        })

    return result


@router.get("/unvaccinated-list")
def get_unvaccinated_list(vaccine_id: str = "", dose_number: int = 0):
    result = []

    vaccines_to_check = []
    if vaccine_id:
        v = db.vaccines.get(vaccine_id)
        if v:
            vaccines_to_check.append(v)
    else:
        vaccines_to_check = list(db.vaccines.values())

    for vaccine in vaccines_to_check:
        for child in db.children.values():
            birth_date = datetime.strptime(child["birth_date"], "%Y-%m-%d").date()
            today = date.today()

            for dose_rule in vaccine["dose_rules"]:
                if dose_number > 0 and dose_rule["dose_number"] != dose_number:
                    continue

                min_age_days = dose_rule["min_age_days"]
                age_days = age_in_days(birth_date, today)

                if age_days < min_age_days:
                    continue

                has_record = any(
                    r["vaccine_id"] == vaccine["id"]
                    and r["dose_number"] == dose_rule["dose_number"]
                    and not r["voided"]
                    for r in db.records.values()
                    if r["child_id"] == child["id"]
                )

                if not has_record:
                    days_overdue = age_days - min_age_days
                    result.append({
                        "child_id": child["id"],
                        "child_name": child["name"],
                        "gender": child["gender"],
                        "birth_date": child["birth_date"],
                        "parent_phone": child["parent_phone"],
                        "vaccine_id": vaccine["id"],
                        "vaccine_name": vaccine["name"],
                        "dose_number": dose_rule["dose_number"],
                        "min_age_days": min_age_days,
                        "actual_age_days": age_days,
                        "days_overdue": days_overdue,
                    })

    result.sort(key=lambda x: x["days_overdue"], reverse=True)
    return result


@router.get("/aefi-rates")
def get_aefi_rates(year_month: str = ""):
    if not year_month:
        today = date.today()
        year_month = today.strftime("%Y-%m")

    year, month = map(int, year_month.split("-"))
    month_start = date(year, month, 1)
    if month == 12:
        month_end = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        month_end = date(year, month + 1, 1) - timedelta(days=1)

    total_vaccinations = 0
    total_aefi = 0
    vaccine_stats = {}

    for record in db.records.values():
        if record["voided"]:
            continue
        v_date = datetime.strptime(record["vaccination_date"], "%Y-%m-%d").date()
        if month_start <= v_date <= month_end:
            total_vaccinations += 1
            vid = record["vaccine_id"]
            if vid not in vaccine_stats:
                vaccine_stats[vid] = {
                    "vaccine_id": vid,
                    "vaccine_name": record["vaccine_name"],
                    "vaccinations": 0,
                    "aefi_count": 0,
                }
            vaccine_stats[vid]["vaccinations"] += 1

    for aefi in db.aefi_records.values():
        a_date = datetime.fromisoformat(aefi["reported_at"]).date()
        if month_start <= a_date <= month_end:
            total_aefi += 1
            vid = aefi["vaccine_id"]
            if vid in vaccine_stats:
                vaccine_stats[vid]["aefi_count"] += 1

    for v in vaccine_stats.values():
        v["aefi_rate"] = round((v["aefi_count"] / v["vaccinations"] * 100), 4) if v["vaccinations"] > 0 else 0

    overall_rate = round((total_aefi / total_vaccinations * 100), 4) if total_vaccinations > 0 else 0

    return {
        "year_month": year_month,
        "total_vaccinations": total_vaccinations,
        "total_aefi": total_aefi,
        "overall_aefi_rate": overall_rate,
        "vaccine_stats": list(vaccine_stats.values()),
    }


@router.get("/monthly-summary")
def get_monthly_summary(year_month: str = ""):
    if not year_month:
        today = date.today()
        year_month = today.strftime("%Y-%m")

    year, month = map(int, year_month.split("-"))
    month_start = date(year, month, 1)
    if month == 12:
        month_end = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        month_end = date(year, month + 1, 1) - timedelta(days=1)

    new_children = 0
    for child in db.children.values():
        created = datetime.fromisoformat(child["created_at"]).date()
        if month_start <= created <= month_end:
            new_children += 1

    vaccinations = []
    for record in db.records.values():
        if record["voided"]:
            continue
        v_date = datetime.strptime(record["vaccination_date"], "%Y-%m-%d").date()
        if month_start <= v_date <= month_end:
            vaccinations.append(record)

    category1_count = sum(1 for r in vaccinations if any(
        v["category"] == "一类" for v in db.vaccines.values() if v["id"] == r["vaccine_id"]
    ))
    category2_count = len(vaccinations) - category1_count

    aefi_count = sum(
        1 for aefi in db.aefi_records.values()
        if month_start <= datetime.fromisoformat(aefi["reported_at"]).date() <= month_end
    )

    return {
        "year_month": year_month,
        "new_children": new_children,
        "total_vaccinations": len(vaccinations),
        "category1_vaccinations": category1_count,
        "category2_vaccinations": category2_count,
        "aefi_count": aefi_count,
        "stock_batches_count": len(db.stock_batches),
    }
