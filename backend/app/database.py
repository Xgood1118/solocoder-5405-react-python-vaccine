from typing import Dict, List, Any
import threading


class InMemoryDB:
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
                    cls._instance._init_db()
        return cls._instance

    def _init_db(self):
        self.children: Dict[str, Dict[str, Any]] = {}
        self.vaccines: Dict[str, Dict[str, Any]] = {}
        self.schedules: Dict[str, List[Dict[str, Any]]] = {}
        self.records: Dict[str, Dict[str, Any]] = {}
        self.stock_batches: Dict[str, Dict[str, Any]] = {}
        self.stock_logs: List[Dict[str, Any]] = []
        self.aefi_records: Dict[str, Dict[str, Any]] = {}
        self.sms_logs: List[Dict[str, Any]] = []

        self.child_allergy_index: Dict[str, List[str]] = {}
        self._id_counters: Dict[str, int] = {}
        self._stock_locks: Dict[str, int] = {}

    def generate_id(self, prefix: str) -> str:
        if prefix not in self._id_counters:
            self._id_counters[prefix] = 0
        self._id_counters[prefix] += 1
        return f"{prefix}{self._id_counters[prefix]:06d}"

    def update_allergy_index(self, child_id: str, allergies: List[str]):
        for old_allergy in list(self.child_allergy_index.keys()):
            if child_id in self.child_allergy_index.get(old_allergy, []):
                self.child_allergy_index[old_allergy].remove(child_id)
                if not self.child_allergy_index[old_allergy]:
                    del self.child_allergy_index[old_allergy]
        for allergy in allergies:
            if allergy not in self.child_allergy_index:
                self.child_allergy_index[allergy] = []
            if child_id not in self.child_allergy_index[allergy]:
                self.child_allergy_index[allergy].append(child_id)

    def get_children_by_allergy(self, allergy: str) -> List[str]:
        return self.child_allergy_index.get(allergy, [])


db = InMemoryDB()
