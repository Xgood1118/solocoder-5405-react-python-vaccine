from pydantic import BaseModel
from typing import Optional


class ScheduleGenerateRequest(BaseModel):
    child_id: str


class ScheduleResponse(BaseModel):
    id: str
    child_id: str
    vaccine_id: str
    vaccine_name: str
    vaccine_category: str
    dose_number: int
    planned_date: str
    adjusted_date: str
    status: str
    reminder_sent: bool = False
