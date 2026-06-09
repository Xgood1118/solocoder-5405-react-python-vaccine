from fastapi import APIRouter, HTTPException
from typing import List
from datetime import datetime, date
from ..database import db
from ..models.child import ChildCreate, ChildUpdate, ChildResponse

router = APIRouter(prefix="/api/children", tags=["儿童档案"])


@router.get("", response_model=List[ChildResponse])
def list_children(keyword: str = "", allergy: str = ""):
    result = []
    if allergy:
        child_ids = db.get_children_by_allergy(allergy)
        for cid in child_ids:
            child = db.children.get(cid)
            if child:
                result.append(child)
    else:
        for child in db.children.values():
            if keyword:
                if keyword in child["name"] or keyword in child["parent_phone"] or keyword in child.get("id_card", ""):
                    result.append(child)
            else:
                result.append(child)
    return result


@router.get("/{child_id}", response_model=ChildResponse)
def get_child(child_id: str):
    child = db.children.get(child_id)
    if not child:
        raise HTTPException(status_code=404, detail="儿童档案不存在")
    return child


@router.post("", response_model=ChildResponse)
def create_child(child_data: ChildCreate):
    child_id = db.generate_id("C")
    now = datetime.now().isoformat()
    child = {
        "id": child_id,
        "name": child_data.name,
        "gender": child_data.gender,
        "birth_date": child_data.birth_date,
        "parent_phone": child_data.parent_phone,
        "id_card": child_data.id_card,
        "birth_hospital": child_data.birth_hospital,
        "allergies": child_data.allergies,
        "contraindications": child_data.contraindications,
        "created_at": now,
        "updated_at": now,
    }
    db.children[child_id] = child
    db.update_allergy_index(child_id, child_data.allergies)
    return child


@router.put("/{child_id}", response_model=ChildResponse)
def update_child(child_id: str, child_data: ChildUpdate):
    child = db.children.get(child_id)
    if not child:
        raise HTTPException(status_code=404, detail="儿童档案不存在")

    update_data = child_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        if value is not None:
            child[key] = value

    child["updated_at"] = datetime.now().isoformat()
    db.children[child_id] = child

    if "allergies" in update_data:
        db.update_allergy_index(child_id, child["allergies"])

    return child


@router.delete("/{child_id}")
def delete_child(child_id: str):
    if child_id not in db.children:
        raise HTTPException(status_code=404, detail="儿童档案不存在")
    child = db.children[child_id]
    db.update_allergy_index(child_id, [])
    del db.children[child_id]
    return {"message": "删除成功"}
