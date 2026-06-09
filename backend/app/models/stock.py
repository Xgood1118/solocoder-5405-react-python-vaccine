from pydantic import BaseModel, Field, field_validator
from typing import Optional, List
from ..utils.validators import validate_date


class StockBatchCreate(BaseModel):
    vaccine_id: str
    batch_number: str
    quantity: int = Field(..., gt=0)
    manufacture_date: str
    expiry_date: str
    manufacturer: Optional[str] = None
    operator: str

    @field_validator('manufacture_date', 'expiry_date')
    @classmethod
    def check_date(cls, v):
        if not validate_date(v):
            raise ValueError('日期格式不正确，应为 YYYY-MM-DD')
        return v


class StockBatchResponse(BaseModel):
    id: str
    vaccine_id: str
    vaccine_name: str
    batch_number: str
    quantity: int
    available_quantity: int
    manufacture_date: str
    expiry_date: str
    manufacturer: Optional[str] = None
    frozen: bool = False
    frozen_reason: Optional[str] = None
    version: int = 0
    created_at: str
    updated_at: str


class StockDeductRequest(BaseModel):
    batch_number: str
    quantity: int = 1
    operator: str


class StockDeductResponse(BaseModel):
    success: bool
    message: str
    batch_id: Optional[str] = None
    remaining_quantity: Optional[int] = None


class StockLogResponse(BaseModel):
    id: str
    batch_id: str
    batch_number: str
    vaccine_id: str
    vaccine_name: str
    change_type: str
    quantity: int
    operator: str
    operated_at: str
    remark: Optional[str] = None
