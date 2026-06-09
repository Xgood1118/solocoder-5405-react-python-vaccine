import logging
from datetime import datetime, date
from typing import List, Dict, Any
from ..database import db

logger = logging.getLogger(__name__)


def send_sms(phone: str, content: str, child_id: str = None, schedule_id: str = None) -> Dict[str, Any]:
    now = datetime.now()
    log_entry = {
        "id": db.generate_id("SMS"),
        "phone": phone,
        "content": content,
        "child_id": child_id,
        "schedule_id": schedule_id,
        "sent_at": now.isoformat(),
        "status": "sent"
    }
    db.sms_logs.append(log_entry)
    logger.info(f"[SMS Mock] 发送给 {phone}: {content}")
    return log_entry


def send_batch_reminders(schedules: List[Dict[str, Any]], children: Dict[str, Dict[str, Any]]) -> List[Dict[str, Any]]:
    results = []
    current_hour = datetime.now().hour

    morning_batch = []
    afternoon_batch = []

    for sched in schedules:
        child = children.get(sched["child_id"])
        if not child:
            continue
        phone = child.get("parent_phone")
        if not phone:
            continue

        content = f"【接种提醒】{child['name']}家长您好，{sched['vaccine_name']}第{sched['dose_number']}剂次将于{sched['planned_date']}到期，请按时带孩子到社区卫生服务中心接种。"

        if current_hour < 12:
            morning_batch.append((sched, child, phone, content))
        else:
            afternoon_batch.append((sched, child, phone, content))

    for sched, child, phone, content in morning_batch:
        result = send_sms(phone, content, child["id"], sched["id"])
        results.append(result)

    for sched, child, phone, content in afternoon_batch:
        result = send_sms(phone, content, child["id"], sched["id"])
        results.append(result)

    logger.info(f"[SMS Batch] 上午发送 {len(morning_batch)} 条，下午发送 {len(afternoon_batch)} 条")
    return results
