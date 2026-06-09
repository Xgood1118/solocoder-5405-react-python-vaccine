from pydantic import BaseModel, Field
from typing import List, Optional


class VaccinationRecordCreate(BaseModel):
    child_id: str
    vaccine_id: str
    batch_number: str
    dose_number: int
    nurse_id: str
    nurse_name: str
    vaccination_site: Optional[str] = None


class VaccinationRecordResponse(BaseModel):
    id: str
    child_id: str
    child_name: str
    vaccine_id: str
    vaccine_name: str
    batch_number: str
    dose_number: int
    vaccination_date: str
    vaccination_time: str
    nurse_id: str
    nurse_name: str
    vaccination_site: Optional[str] = None
    status: str
    observation_start_time: Optional[str] = None
    observation_end_time: Optional[str] = None
    aefi_reported: bool = False
    voided: bool = False
    void_reason: Optional[str] = None
    voided_at: Optional[str] = None


class RecordVoidRequest(BaseModel):
    reason: str


class AEFIReportRequest(BaseModel):
    record_id: str
    symptoms: List[str]
    severity: str
    description: Optional[str] = None
    reporter: str


class AEFIResponse(BaseModel):
    id: str
    record_id: str
    child_id: str
    child_name: str
    vaccine_id: str
    vaccine_name: str
    symptoms: List[str]
    severity: str
    description: Optional[str] = None
    reported_at: str
    reporter: str
    status: str
    referral_needed: bool = False
