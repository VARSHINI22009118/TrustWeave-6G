# backend/preprocessing/cleaner.py
# Cleans each dataset — handles missing values, infinities,
# removes irrelevant columns, normalizes numeric features

import pandas as pd
import numpy as np
from sklearn.preprocessing import MinMaxScaler


def clean_nslkdd(df: pd.DataFrame) -> pd.DataFrame:
    """
    Cleans NSL-KDD dataset.
    Keeps most relevant numeric features for trust scoring.
    """
    print("Cleaning NSL-KDD...")

    # Select relevant numeric columns for our trust engine
    keep_cols = [
        'duration',
        'src_bytes',
        'dst_bytes',
        'wrong_fragment',
        'urgent',
        'hot',
        'num_failed_logins',
        'count',
        'srv_count',
        'serror_rate',
        'rerror_rate',
        'same_srv_rate',
        'diff_srv_rate',
        'dst_host_count',
        'dst_host_srv_count',
        'dst_host_same_srv_rate',
        'dst_host_diff_srv_rate',
        'label',
        'source_dataset'
    ]

    df = df[keep_cols].copy()

    # Replace infinities with NaN then fill
    df = df.replace([np.inf, -np.inf], np.nan)
    df = df.fillna(df.median(numeric_only=True))

    print(f"  NSL-KDD cleaned: {df.shape}")
    return df


def clean_cicids(df: pd.DataFrame) -> pd.DataFrame:
    """
    Cleans CICIDS dataset.
    Selects network traffic features most relevant to base station behavior.
    """
    print("Cleaning CICIDS...")

    # Select most relevant columns
    keep_cols = [
        'Flow Duration',
        'Total Fwd Packets',
        'Total Backward Packets',
        'Total Length of Fwd Packets',
        'Total Length of Bwd Packets',
        'Flow Bytes/s',
        'Flow Packets/s',
        'Flow IAT Mean',
        'Flow IAT Std',
        'Fwd Packets/s',
        'Bwd Packets/s',
        'Packet Length Mean',
        'Packet Length Std',
        'Packet Length Variance',
        'Average Packet Size',
        'label',
        'source_dataset'
    ]

    # Only keep columns that exist
    keep_cols = [c for c in keep_cols if c in df.columns]
    df = df[keep_cols].copy()

    # Replace infinities and fill missing
    df = df.replace([np.inf, -np.inf], np.nan)
    df = df.fillna(df.median(numeric_only=True))

    print(f"  CICIDS cleaned: {df.shape}")
    return df


def clean_netslab5g(df: pd.DataFrame) -> pd.DataFrame:
    """
    Cleans cybersecurity intrusion dataset.
    Already clean — just handle missing values and
    encode categorical columns.
    """
    print("Cleaning Cybersecurity Intrusion...")

    df = df.copy()

    # Encode categorical columns to numeric
    if 'protocol_type' in df.columns:
        df['protocol_type'] = df['protocol_type'].astype('category').cat.codes

    if 'encryption_used' in df.columns:
        df['encryption_used'] = df['encryption_used'].astype('category').cat.codes

    if 'browser_type' in df.columns:
        df['browser_type'] = df['browser_type'].astype('category').cat.codes

    # Fill missing values
    df = df.replace([np.inf, -np.inf], np.nan)
    df = df.fillna(df.median(numeric_only=True))

    # Drop session_id — not useful for analysis
    if 'session_id' in df.columns:
        df = df.drop(columns=['session_id'])

    print(f"  Cybersecurity Intrusion cleaned: {df.shape}")
    return df


def normalize_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Applies Min-Max normalization to all numeric feature columns.
    Skips label and source_dataset columns.
    Returns normalized dataframe.
    """
    skip_cols = ['label', 'source_dataset']
    feature_cols = [c for c in df.columns if c not in skip_cols]

    scaler = MinMaxScaler()
    df[feature_cols] = scaler.fit_transform(df[feature_cols])

    return df


def clean_all(datasets: dict) -> dict:
    """
    Runs cleaning on all 3 datasets.
    Returns dictionary of cleaned dataframes.
    """
    print("\n" + "="*50)
    print("CLEANING ALL DATASETS")
    print("="*50)

    cleaned = {
        'nslkdd':    clean_nslkdd(datasets['nslkdd']),
        'cicids':    clean_cicids(datasets['cicids']),
        'netslab5g': clean_netslab5g(datasets['netslab5g'])
    }

    print("\n✅ All datasets cleaned")
    return cleaned