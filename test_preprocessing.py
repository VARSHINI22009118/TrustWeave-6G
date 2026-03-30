# test_preprocessing.py
import sys
sys.path.append(".")

from backend.preprocessing.data_loader import load_all_datasets
from backend.preprocessing.cleaner import clean_all
from backend.preprocessing.feature_engineer import engineer_all
from backend.preprocessing.baseline_profiler import run_baseline_profiler
import pandas as pd

# Step 1 - Load
datasets = load_all_datasets()

# Step 2 - Clean
cleaned = clean_all(datasets)

# Step 3 - Engineer features
feature_matrix = engineer_all(cleaned)

# Step 4 - Save feature matrix
feature_matrix.to_csv("backend/data/features/feature_matrix.csv", index=False)
print("\n✅ Feature matrix saved")
print(feature_matrix.head())

# Step 5 - Build baseline
baseline = run_baseline_profiler(feature_matrix)
print("\n✅ Baseline profile complete")