from pydantic import BaseModel, Field
from typing import List, Optional


class VaccineDoseRule(BaseModel):
    dose_number: int
    min_age_days: int
    max_age_days: Optional[int] = None
    min_interval_days: int = 0


class VaccineResponse(BaseModel):
    id: str
    name: str
    code: str
    category: str
    description: Optional[str] = None
    dose_rules: List[VaccineDoseRule]
    total_doses: int
    egg_allergy_contraindicated: bool = False
    common_contraindications: List[str] = Field(default_factory=list)
