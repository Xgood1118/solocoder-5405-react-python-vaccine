from pydantic import BaseModel, Field, field_validator
from typing import List, Optional
from datetime import date
from ..utils.validators import validate_id_card, validate_phone, validate_date


class ChildCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    gender: str = Field(..., pattern="^(男|女)$")
    birth_date: str
    parent_phone: str
    id_card: Optional[str] = None
    birth_hospital: Optional[str] = None
    allergies: List[str] = Field(default_factory=list)
    contraindications: List[str] = Field(default_factory=list)

    @field_validator('birth_date')
    @classmethod
    def check_birth_date(cls, v):
        if not validate_date(v):
            raise ValueError('出生日期格式不正确，应为 YYYY-MM-DD')
        return v

    @field_validator('parent_phone')
    @classmethod
    def check_parent_phone(cls, v):
        if not validate_phone(v):
            raise ValueError('父母手机号格式不正确')
        return v

    @field_validator('id_card')
    @classmethod
    def check_id_card(cls, v):
        if v is not None and v != '' and not validate_id_card(v):
            raise ValueError('身份证号格式不正确')
        return v


class ChildUpdate(BaseModel):
    name: Optional[str] = None
    gender: Optional[str] = None
    birth_date: Optional[str] = None
    parent_phone: Optional[str] = None
    id_card: Optional[str] = None
    birth_hospital: Optional[str] = None
    allergies: Optional[List[str]] = None
    contraindications: Optional[List[str]] = None

    @field_validator('birth_date')
    @classmethod
    def check_birth_date(cls, v):
        if v is not None and not validate_date(v):
            raise ValueError('出生日期格式不正确，应为 YYYY-MM-DD')
        return v

    @field_validator('parent_phone')
    @classmethod
    def check_parent_phone(cls, v):
        if v is not None and not validate_phone(v):
            raise ValueError('父母手机号格式不正确')
        return v

    @field_validator('id_card')
    @classmethod
    def check_id_card(cls, v):
        if v is not None and v != '' and not validate_id_card(v):
            raise ValueError('身份证号格式不正确')
        return v


class ChildResponse(BaseModel):
    id: str
    name: str
    gender: str
    birth_date: str
    parent_phone: str
    id_card: Optional[str] = None
    birth_hospital: Optional[str] = None
    allergies: List[str]
    contraindications: List[str]
    created_at: str
    updated_at: str
