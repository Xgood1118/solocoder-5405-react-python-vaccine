from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from datetime import datetime, date
from ..database import db
from ..models.stock import (
    StockBatchCreate, StockBatchResponse,
    StockDeductRequest, StockDeductResponse, StockLogResponse
)

router = APIRouter(prefix="/api/stock", tags=["疫苗库存"])


def check_and_freeze_expired_batches():
    today = date.today()
    for batch in db.stock_batches.values():
        if not batch["frozen"]:
            expiry_date = datetime.strptime(batch["expiry_date"], "%Y-%m-%d").date()
            if today > expiry_date:
                batch["frozen"] = True
                batch["frozen_reason"] = "疫苗已过期"
                batch["updated_at"] = datetime.now().isoformat()


@router.on_event("startup")
def on_startup():
    check_and_freeze_expired_batches()


@router.get("/batches", response_model=List[StockBatchResponse])
def list_batches(vaccine_id: str = "", show_frozen: bool = True):
    check_and_freeze_expired_batches()
    result = []
    for batch in db.stock_batches.values():
        if vaccine_id and batch["vaccine_id"] != vaccine_id:
            continue
        if not show_frozen and batch["frozen"]:
            continue
        result.append(batch)
    result.sort(key=lambda b: b["created_at"], reverse=True)
    return result


@router.get("/batches/{batch_id}", response_model=StockBatchResponse)
def get_batch(batch_id: str):
    check_and_freeze_expired_batches()
    batch = db.stock_batches.get(batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="库存批次不存在")
    return batch


@router.get("/batches/by-number/{batch_number}", response_model=StockBatchResponse)
def get_batch_by_number(batch_number: str):
    check_and_freeze_expired_batches()
    for batch in db.stock_batches.values():
        if batch["batch_number"] == batch_number:
            return batch
    raise HTTPException(status_code=404, detail="未找到该批号的疫苗")


@router.post("/batches", response_model=StockBatchResponse)
def create_batch(batch_data: StockBatchCreate):
    vaccine = db.vaccines.get(batch_data.vaccine_id)
    if not vaccine:
        raise HTTPException(status_code=404, detail="疫苗不存在")

    for existing in db.stock_batches.values():
        if existing["batch_number"] == batch_data.batch_number:
            raise HTTPException(status_code=400, detail="该批号已存在")

    batch_id = db.generate_id("B")
    now = datetime.now().isoformat()

    batch = {
        "id": batch_id,
        "vaccine_id": batch_data.vaccine_id,
        "vaccine_name": vaccine["name"],
        "batch_number": batch_data.batch_number,
        "quantity": batch_data.quantity,
        "available_quantity": batch_data.quantity,
        "manufacture_date": batch_data.manufacture_date,
        "expiry_date": batch_data.expiry_date,
        "manufacturer": batch_data.manufacturer,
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
        "batch_number": batch_data.batch_number,
        "vaccine_id": batch_data.vaccine_id,
        "vaccine_name": vaccine["name"],
        "change_type": "stock_in",
        "quantity": batch_data.quantity,
        "operator": batch_data.operator,
        "operated_at": now,
        "remark": "入库",
    }
    db.stock_logs.append(stock_log)

    return batch


@router.post("/deduct", response_model=StockDeductResponse)
def deduct_stock(request: StockDeductRequest):
    check_and_freeze_expired_batches()

    batch_found = None
    for batch in db.stock_batches.values():
        if batch["batch_number"] == request.batch_number:
            batch_found = batch
            break

    if not batch_found:
        return StockDeductResponse(success=False, message="疫苗批号不存在")

    if batch_found["frozen"]:
        return StockDeductResponse(success=False, message=f"疫苗已冻结: {batch_found.get('frozen_reason', '')}")

    if batch_found["available_quantity"] < request.quantity:
        return StockDeductResponse(success=False, message="库存不足")

    current_version = batch_found["version"]
    batch_found["version"] += 1

    if batch_found["version"] != current_version + 1:
        return StockDeductResponse(success=False, message="操作冲突，请重试")

    batch_found["available_quantity"] -= request.quantity
    batch_found["updated_at"] = datetime.now().isoformat()

    stock_log = {
        "id": db.generate_id("SL"),
        "batch_id": batch_found["id"],
        "batch_number": batch_found["batch_number"],
        "vaccine_id": batch_found["vaccine_id"],
        "vaccine_name": batch_found["vaccine_name"],
        "change_type": "deduct",
        "quantity": request.quantity,
        "operator": request.operator,
        "operated_at": datetime.now().isoformat(),
        "remark": "手动扣减",
    }
    db.stock_logs.append(stock_log)

    return StockDeductResponse(
        success=True,
        message="扣减成功",
        batch_id=batch_found["id"],
        remaining_quantity=batch_found["available_quantity"],
    )


@router.post("/batches/{batch_id}/freeze")
def freeze_batch(batch_id: str, reason: str = ""):
    batch = db.stock_batches.get(batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="库存批次不存在")

    batch["frozen"] = True
    batch["frozen_reason"] = reason or "手动冻结"
    batch["updated_at"] = datetime.now().isoformat()

    return {"message": "冻结成功", "batch_id": batch_id}


@router.post("/batches/{batch_id}/unfreeze")
def unfreeze_batch(batch_id: str):
    batch = db.stock_batches.get(batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="库存批次不存在")

    today = date.today()
    expiry_date = datetime.strptime(batch["expiry_date"], "%Y-%m-%d").date()
    if today > expiry_date:
        raise HTTPException(status_code=400, detail="疫苗已过期，不能解冻")

    batch["frozen"] = False
    batch["frozen_reason"] = None
    batch["updated_at"] = datetime.now().isoformat()

    return {"message": "解冻成功", "batch_id": batch_id}


@router.get("/logs", response_model=List[StockLogResponse])
def list_stock_logs(batch_id: str = ""):
    result = []
    for log in db.stock_logs:
        if batch_id and log["batch_id"] != batch_id:
            continue
        result.append(log)
    result.sort(key=lambda l: l["operated_at"], reverse=True)
    return result


@router.get("/summary")
def get_stock_summary():
    check_and_freeze_expired_batches()

    summary = {}
    for batch in db.stock_batches.values():
        vid = batch["vaccine_id"]
        if vid not in summary:
            summary[vid] = {
                "vaccine_id": vid,
                "vaccine_name": batch["vaccine_name"],
                "total_quantity": 0,
                "available_quantity": 0,
                "frozen_quantity": 0,
                "batch_count": 0,
            }
        summary[vid]["total_quantity"] += batch["quantity"]
        summary[vid]["batch_count"] += 1
        if batch["frozen"]:
            summary[vid]["frozen_quantity"] += batch["available_quantity"]
        else:
            summary[vid]["available_quantity"] += batch["available_quantity"]

    return list(summary.values())
