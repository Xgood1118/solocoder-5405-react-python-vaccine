import re
from datetime import datetime


def validate_id_card(id_card: str) -> bool:
    if not id_card or len(id_card) != 18:
        return False
    if not re.match(r'^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$', id_card):
        return False
    weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
    check_codes = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2']
    total = sum(int(id_card[i]) * weights[i] for i in range(17))
    return check_codes[total % 11] == id_card[17].upper()


def validate_phone(phone: str) -> bool:
    if not phone or len(phone) != 11:
        return False
    return bool(re.match(r'^1[3-9]\d{9}$', phone))


def validate_date(date_str: str) -> bool:
    try:
        datetime.strptime(date_str, '%Y-%m-%d')
        return True
    except ValueError:
        return False
