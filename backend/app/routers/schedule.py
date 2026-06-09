from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from datetime import datetime, date, timedelta
from ..database import db
from ..models.schedule import ScheduleGenerateRequest, ScheduleResponse
from ..utils.date_utils import add_days, is_workday, adjust_to_workday, days_between

router = APIRouter(prefix="/api/schedules", tags=["接种计划"])


def generate_schedule_for_child(child_id: str) -> List[Dict[str, Any]]:
    child = db.children.get(child_id)
    if not child:
        raise HTTPException(status_code=404, detail="儿童档案不存在")

    birth_date = datetime.strptime(child["birth_date"], "%Y-%m-%d").date()
    schedules = []

    child_records = [
        r for r in db.records.values()
        if r["child_id"] == child_id and not r["voided"]
    ]

    for vaccine in db.vaccines.values():
        last_vaccine_records = sorted(
            [r for r in child_records if r["vaccine_id"] == vaccine["id"]],
            key=lambda x: x["vaccination_date"]
        )
        completed_doses = len(last_vaccine_records)

        for dose_rule in vaccine["dose_rules"]:
            dose_number = dose_rule["dose_number"]

            if dose_number <= completed_doses:
                continue

            min_age_days = dose_rule["min_age_days"]
            min_interval_days = dose_rule["min_interval_days"]

            if dose_number == 1:
                planned_date = add_days(birth_date, min_age_days)
            else:
                if len(last_vaccine_records) >= dose_number - 1:
                    last_record = last_vaccine_records[dose_number - 2]
                    last_date = datetime.strptime(last_record["vaccination_date"], "%Y-%m-%d").date()
                    age_at_last = days_between(birth_date, last_date)
                    additional_days = max(min_interval_days, min_age_days - age_at_last)
                    planned_date = add_days(last_date, additional_days)
                else:
                    planned_date = add_days(birth_date, min_age_days)

            adjusted_date = adjust_to_workday(planned_date)

            one_year_later = add_days(date.today(), 365)
            if adjusted_date > one_year_later:
                break

            schedule_id = db.generate_id("S")
            schedule = {
                "id": schedule_id,
                "child_id": child_id,
                "vaccine_id": vaccine["id"],
                "vaccine_name": vaccine["name"],
                "vaccine_category": vaccine["category"],
                "dose_number": dose_number,
                "planned_date": planned_date.strftime("%Y-%m-%d"),
                "adjusted_date": adjusted_date.strftime("%Y-%m-%d"),
                "status": "pending",
                "reminder_sent": False,
            }
            schedules.append(schedule)

    schedules.sort(key=lambda s: s["adjusted_date"])
    return schedules


@router.post("/generate", response_model=List[ScheduleResponse])
def generate_schedule(request: ScheduleGenerateRequest):
    schedules = generate_schedule_for_child(request.child_id)
    db.schedules[request.child_id] = schedules
    return schedules


@router.get("/child/{child_id}", response_model=List[ScheduleResponse])
def get_child_schedules(child_id: str):
    if child_id not in db.schedules or not db.schedules[child_id]:
        schedules = generate_schedule_for_child(child_id)
        db.schedules[child_id] = schedules
    return db.schedules[child_id]


@router.get("/upcoming")
def get_upcoming_schedules(days_ahead: int = 7):
    result = []
    today = date.today()
    target_date = add_days(today, days_ahead)

    for child_id, schedules in db.schedules.items():
        for sched in schedules:
            if sched["status"] != "pending":
                continue
            sched_date = datetime.strptime(sched["adjusted_date"], "%Y-%m-%d").date()
            if sched_date <= target_date and sched_date >= today:
                result.append(sched)

    result.sort(key=lambda s: s["adjusted_date"])
    return result


@router.post("/send-reminders")
def send_due_reminders():
    from ..utils.sms import send_batch_reminders

    today = date.today()
    reminder_date = add_days(today, 7)

    due_schedules = []
    for child_id, schedules in db.schedules.items():
        for sched in schedules:
            if sched["status"] != "pending" or sched["reminder_sent"]:
                continue
            sched_date = datetime.strptime(sched["adjusted_date"], "%Y-%m-%d").date()
            if sched_date == reminder_date:
                due_schedules.append(sched)
                sched["reminder_sent"] = True

    results = send_batch_reminders(due_schedules, db.children)
    return {
        "total": len(due_schedules),
        "sms_results": results,
    }
