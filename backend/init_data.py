import sys
import os

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from scripts.init_sample_data import init_sample_data

if __name__ == "__main__":
    init_sample_data()
