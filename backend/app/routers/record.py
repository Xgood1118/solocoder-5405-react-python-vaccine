from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from datetime import datetime, date, timedelta
from ..database import db
from ..models.record import (
    VaccinationRecordCreate, VaccinationRecordResponse,
    RecordVoidRequest, AEFIReportRequest, AEFIResponse
)

router = APIRouter(prefix="/api/records", tags=["接种记录"])


@router.get("", response_model=List[VaccinationRecordResponse])
def list_records(child_id: str = ""):
    result = []
    for record in db.records.values():
        if child_id and record["child_id"] != child_id:
            continue
        result.append(record)
    result.sort(key=lambda r: r["vaccination_date"] + r["vaccination_time"], reverse=True)
    return result


@router.get("/{record_id}", response_model=VaccinationRecordResponse)
def get_record(record_id: str):
    record = db.records.get(record_id)
    if not record:
        raise HTTPException(status_code=404, detail="接种记录不存在")
    return record


@router.post("", response_model=VaccinationRecordResponse)
def create_record(record_data: VaccinationRecordCreate):
    child = db.children.get(record_data.child_id)
    if not child:
        raise HTTPException(status_code=404, detail="儿童档案不存在")

    vaccine = db.vaccines.get(record_data.vaccine_id)
    if not vaccine:
        raise HTTPException(status_code=404, detail="疫苗不存在")

    if vaccine["egg_allergy_contraindicated"] and "鸡蛋" in child["allergies"]:
        raise HTTPException(status_code=400, detail="儿童对鸡蛋过敏，不能接种该疫苗")

    birth_date = datetime.strptime(child["birth_date"], "%Y-%m-%d").date()
    today = date.today()
    age_days = (today - birth_date).days

    dose_rule = None
    for dr in vaccine["dose_rules"]:
        if dr["dose_number"] == record_data.dose_number:
            dose_rule = dr
            break
    if not dose_rule:
        raise HTTPException(status_code=400, detail="无效的剂次")

    if age_days < dose_rule["min_age_days"]:
        raise HTTPException(status_code=400, detail=f"儿童年龄不足，需满{dose_rule['min_age_days']}天才能接种")

    child_records = [
        r for r in db.records.values()
        if r["child_id"] == record_data.child_id
        and r["vaccine_id"] == record_data.vaccine_id
        and not r["voided"]
    ]
    if child_records:
        last_record = sorted(child_records, key=lambda x: x["vaccination_date"])[-1]
        last_date = datetime.strptime(last_record["vaccination_date"], "%Y-%m-%d").date()
        interval_days = (today - last_date).days
        if interval_days == 0:
            raise HTTPException(status_code=400, detail="同一天不能接种同种疫苗两次")
        if interval_days < dose_rule["min_interval_days"]:
            raise HTTPException(status_code=400, detail=f"两针间隔不足，需间隔至少{dose_rule['min_interval_days']}天")

    batch_found = None
    for batch in db.stock_batches.values():
        if batch["batch_number"] == record_data.batch_number and batch["vaccine_id"] == record_data.vaccine_id:
            batch_found = batch
            break
    if not batch_found:
        raise HTTPException(status_code=400, detail="疫苗批号不存在或疫苗不匹配")

    if batch_found["frozen"]:
        raise HTTPException(status_code=400, detail=f"该批次疫苗已冻结，原因：{batch_found.get('frozen_reason', '未知')}")

    expiry_date = datetime.strptime(batch_found["expiry_date"], "%Y-%m-%d").date()
    if today > expiry_date:
        raise HTTPException(status_code=400, detail="疫苗已过期")

    if batch_found["available_quantity"] < 1:
        raise HTTPException(status_code=400, detail="疫苗库存不足")

    current_version = batch_found["version"]
    batch_found["version"] += 1
    if batch_found["version"] != current_version + 1:
        raise HTTPException(status_code=409, detail="库存操作冲突，请重试")

    batch_found["available_quantity"] -= 1
    batch_found["updated_at"] = datetime.now().isoformat()

    stock_log = {
        "id": db.generate_id("SL"),
        "batch_id": batch_found["id"],
        "batch_number": batch_found["batch_number"],
        "vaccine_id": vaccine["id"],
        "vaccine_name": vaccine["name"],
        "change_type": "deduct",
        "quantity": 1,
        "operator": record_data.nurse_name,
        "operated_at": datetime.now().isoformat(),
        "remark": f"接种扣减 - {child['name']}",
    }
    db.stock_logs.append(stock_log)

    now = datetime.now()
    observation_start = now + timedelta(minutes=1)
    observation_end = now + timedelta(minutes=31)

    record_id = db.generate_id("R")
    record = {
        "id": record_id,
        "child_id": record_data.child_id,
        "child_name": child["name"],
        "vaccine_id": record_data.vaccine_id,
        "vaccine_name": vaccine["name"],
        "batch_number": record_data.batch_number,
        "dose_number": record_data.dose_number,
        "vaccination_date": today.strftime("%Y-%m-%d"),
        "vaccination_time": now.strftime("%H:%M:%S"),
        "nurse_id": record_data.nurse_id,
        "nurse_name": record_data.nurse_name,
        "vaccination_site": record_data.vaccination_site,
        "status": "vaccinated",
        "observation_start_time": observation_start.isoformat(),
        "observation_end_time": observation_end.isoformat(),
        "aefi_reported": False,
        "voided": False,
        "void_reason": None,
        "voided_at": None,
    }
    db.records[record_id] = record

    for sched in db.schedules.get(record_data.child_id, []):
        if sched["vaccine_id"] == record_data.vaccine_id and sched["dose_number"] == record_data.dose_number:
            sched["status"] = "completed"
            break

    return record


@router.post("/{record_id}/void", response_model=VaccinationRecordResponse)
def void_record(record_id: str, request: RecordVoidRequest):
    record = db.records.get(record_id)
    if not record:
        raise HTTPException(status_code=404, detail="接种记录不存在")
    if record["voided"]:
        raise HTTPException(status_code=400, detail="该记录已作废")

    record["voided"] = True
    record["void_reason"] = request.reason
    record["voided_at"] = datetime.now().isoformat()
    record["status"] = "voided"

    return record


@router.post("/aefi", response_model=AEFIResponse)
def report_aefi(request: AEFIReportRequest):
    record = db.records.get(request.record_id)
    if not record:
        raise HTTPException(status_code=404, detail="接种记录不存在")

    severe_symptoms = ["过敏性休克", "严重皮疹", "呼吸困难", "抽搐", "昏迷"]
    is_severe = any(s in severe_symptoms for s in request.symptoms) or request.severity == "严重"

    aefi_id = db.generate_id("AEFI")
    aefi = {
        "id": aefi_id,
        "record_id": request.record_id,
        "child_id": record["child_id"],
        "child_name": record["child_name"],
        "vaccine_id": record["vaccine_id"],
        "vaccine_name": record["vaccine_name"],
        "symptoms": request.symptoms,
        "severity": request.severity,
        "description": request.description,
        "reported_at": datetime.now().isoformat(),
        "reporter": request.reporter,
        "status": "reported",
        "referral_needed": is_severe,
    }
    db.aefi_records[aefi_id] = aefi

    record["aefi_reported"] = True

    return aefi


@router.get("/aefi/list", response_model=List[AEFIResponse])
def list_aefi(child_id: str = "", severity: str = ""):
    result = []
    for aefi in db.aefi_records.values():
        if child_id and aefi["child_id"] != child_id:
            continue
        if severity and aefi["severity"] != severity:
            continue
        result.append(aefi)
    result.sort(key=lambda a: a["reported_at"], reverse=True)
    return result


@router.get("/observation/{record_id}")
def get_observation_status(record_id: str):
    record = db.records.get(record_id)
    if not record:
        raise HTTPException(status_code=404, detail="接种记录不存在")

    now = datetime.now()
    obs_end = datetime.fromisoformat(record["observation_end_time"])
    remaining_seconds = max(0, int((obs_end - now).total_seconds()))
    is_completed = remaining_seconds <= 0

    return {
        "record_id": record_id,
        "child_name": record["child_name"],
        "vaccine_name": record["vaccine_name"],
        "observation_start": record["observation_start_time"],
        "observation_end": record["observation_end_time"],
        "remaining_seconds": remaining_seconds,
        "remaining_minutes": int(remaining_seconds / 60),
        "is_completed": is_completed,
    }
