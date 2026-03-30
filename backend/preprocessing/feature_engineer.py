# backend/preprocessing/feature_engineer.py
# Maps raw dataset columns to TrustWeave-6G's 5 core trust features
# Every dataset gets mapped to the same standard feature set

import pandas as pd
import numpy as np


# These are the 5 standard features our trust engine works with
TRUST_FEATURES = [
    'signal_strength',        # Proxy: packet/signal quality metric
    'broadcast_interval',     # Proxy: inter-arrival time / flow timing
    'handover_consistency',   # Proxy: service rate consistency
    'id_match',               # Proxy: authentication / login success
    'traffic_volume',         # Proxy: total bytes / packet volume
]


def engineer_nslkdd(df: pd.DataFrame) -> pd.DataFrame:
    """
    Maps NSL-KDD columns to TrustWeave-6G trust features.
    """
    print("Engineering features for NSL-KDD...")
    features = pd.DataFrame()

    # signal_strength → derived from src_bytes quality
    features['signal_strength'] = df['src_bytes']

    # broadcast_interval → derived from duration (connection timing)
    features['broadcast_interval'] = df['duration']

    # handover_consistency → same_srv_rate (how consistent service is)
    features['handover_consistency'] = df['same_srv_rate']

    # id_match → inverted num_failed_logins (0 failures = good id match)
    features['id_match'] = (df['num_failed_logins'] == 0).astype(int)

    # traffic_volume → dst_bytes (total traffic sent)
    features['traffic_volume'] = df['dst_bytes']

    # Keep label and source
    features['label']          = df['label'].values
    features['source_dataset'] = df['source_dataset'].values

    # Assign station IDs
    features['station_id'] = [f"BS_NSL_{i:05d}" for i in range(len(features))]

    print(f"  NSL-KDD features engineered: {features.shape}")
    return features


def engineer_cicids(df: pd.DataFrame) -> pd.DataFrame:
    """
    Maps CICIDS columns to TrustWeave-6G trust features.
    """
    print("Engineering features for CICIDS...")
    features = pd.DataFrame()

    # signal_strength → Average Packet Size (signal quality proxy)
    if 'Average Packet Size' in df.columns:
        features['signal_strength'] = df['Average Packet Size']
    else:
        features['signal_strength'] = df['Packet Length Mean']

    # broadcast_interval → Flow IAT Mean (inter-arrival time)
    features['broadcast_interval'] = df['Flow IAT Mean']

    # handover_consistency → inverse of Flow IAT Std
    # Lower std = more consistent = higher consistency score
    std = df['Flow IAT Std'].replace(0, 0.001)
    features['handover_consistency'] = 1 / (1 + std)

    # id_match → derived from packet ratio (balanced = legitimate)
    total_fwd = df['Total Fwd Packets'].replace(0, 1)
    total_bwd = df['Total Backward Packets'].replace(0, 1)
    ratio = total_fwd / (total_fwd + total_bwd)
    features['id_match'] = (ratio.between(0.3, 0.7)).astype(int)

    # traffic_volume → Flow Bytes/s
    features['traffic_volume'] = df['Flow Bytes/s']

    features['label']          = df['label'].values
    features['source_dataset'] = df['source_dataset'].values
    features['station_id']     = [f"BS_CIC_{i:05d}" for i in range(len(features))]

    print(f"  CICIDS features engineered: {features.shape}")
    return features


def engineer_netslab5g(df: pd.DataFrame) -> pd.DataFrame:
    """
    Maps Cybersecurity Intrusion columns to TrustWeave-6G trust features.
    This dataset maps most naturally to our features.
    """
    print("Engineering features for Cybersecurity Intrusion...")
    features = pd.DataFrame()

    # signal_strength → network_packet_size
    features['signal_strength'] = df['network_packet_size']

    # broadcast_interval → session_duration (timing proxy)
    features['broadcast_interval'] = df['session_duration']

    # handover_consistency → ip_reputation_score
    features['handover_consistency'] = df['ip_reputation_score']

    # id_match → inverted failed_logins (0 = good)
    features['id_match'] = (df['failed_logins'] == 0).astype(int)

    # traffic_volume → login_attempts as activity proxy
    features['traffic_volume'] = df['login_attempts']

    features['label']          = df['label'].values
    features['source_dataset'] = df['source_dataset'].values
    features['station_id']     = [f"BS_NET_{i:05d}" for i in range(len(features))]

    print(f"  Cybersecurity Intrusion features engineered: {features.shape}")
    return features


def combine_all_features(engineered: dict) -> pd.DataFrame:
    """
    Combines all 3 engineered feature sets into one unified dataframe.
    This is the final feature matrix used by the trust engine.
    """
    print("\nCombining all feature sets...")

    combined = pd.concat(
        [engineered['nslkdd'],
         engineered['cicids'],
         engineered['netslab5g']],
        ignore_index=True
    )

    # Final check — drop any remaining NaN rows
    combined = combined.dropna(subset=TRUST_FEATURES)

    print(f"✅ Combined feature matrix: {combined.shape}")
    print(f"   Normal records : {(combined['label']==0).sum()}")
    print(f"   Attack records : {(combined['label']==1).sum()}")

    return combined


def engineer_all(cleaned: dict) -> pd.DataFrame:
    """
    Runs feature engineering on all 3 datasets and combines them.
    Returns the final unified feature matrix.
    """
    print("\n" + "="*50)
    print("FEATURE ENGINEERING")
    print("="*50)

    engineered = {
        'nslkdd':    engineer_nslkdd(cleaned['nslkdd']),
        'cicids':    engineer_cicids(cleaned['cicids']),
        'netslab5g': engineer_netslab5g(cleaned['netslab5g'])
    }

    return combine_all_features(engineered)