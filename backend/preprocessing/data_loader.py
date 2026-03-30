# backend/preprocessing/data_loader.py
# Loads all 3 datasets into clean pandas dataframes
# Handles header issues, column naming, and label standardization

import pandas as pd
import os
from backend.config.settings import RAW_DIR

# Correct NSL-KDD column names (standard 41 features + label)
NSL_KDD_COLUMNS = [
    'duration', 'protocol_type', 'service', 'flag',
    'src_bytes', 'dst_bytes', 'land', 'wrong_fragment',
    'urgent', 'hot', 'num_failed_logins', 'logged_in',
    'num_compromised', 'root_shell', 'su_attempted',
    'num_root', 'num_file_creations', 'num_shells',
    'num_access_files', 'num_outbound_cmds', 'is_host_login',
    'is_guest_login', 'count', 'srv_count', 'serror_rate',
    'srv_serror_rate', 'rerror_rate', 'srv_rerror_rate',
    'same_srv_rate', 'diff_srv_rate', 'srv_diff_host_rate',
    'dst_host_count', 'dst_host_srv_count',
    'dst_host_same_srv_rate', 'dst_host_diff_srv_rate',
    'dst_host_same_src_port_rate', 'dst_host_srv_diff_host_rate',
    'dst_host_serror_rate', 'dst_host_srv_serror_rate',
    'dst_host_rerror_rate', 'dst_host_srv_rerror_rate',
    'label'
]


def load_nslkdd() -> pd.DataFrame:
    """
    Loads NSL-KDD train and test CSVs.
    Assigns correct column names since files have no headers.
    Combines train and test into one dataframe.
    """
    train_path = RAW_DIR / "nslkdd" / "NSL_KDD_Train.csv"
    test_path  = RAW_DIR / "nslkdd" / "NSL_KDD_Test.csv"

    print("Loading NSL-KDD Train...")
    df_train = pd.read_csv(train_path, header=0, names=NSL_KDD_COLUMNS)

    print("Loading NSL-KDD Test...")
    df_test = pd.read_csv(test_path, header=0, names=NSL_KDD_COLUMNS)

    # Combine train and test
    df = pd.concat([df_train, df_test], ignore_index=True)

    # Standardize label — normal=0, attack=1
    df['label'] = df['label'].apply(lambda x: 0 if x == 'normal' else 1)

    # Tag source
    df['source_dataset'] = 'nslkdd'

    print(f"NSL-KDD loaded: {df.shape[0]} rows, {df.shape[1]} columns")
    print(f"  Normal: {(df['label']==0).sum()} | Attack: {(df['label']==1).sum()}")
    return df


def load_cicids() -> pd.DataFrame:
    """
    Loads CICIDS Friday DDoS CSV.
    Strips whitespace from column names.
    Standardizes label to 0/1.
    """
    path = RAW_DIR / "cicids2018" / "Friday-WorkingHours-Afternoon-DDos.pcap_ISCX.csv"

    print("Loading CICIDS2018...")
    df = pd.read_csv(path, low_memory=False)

    # Strip whitespace from all column names
    df.columns = df.columns.str.strip()

    # Standardize label — BENIGN=0, everything else=1
    df['label'] = df['Label'].apply(lambda x: 0 if x == 'BENIGN' else 1)
    df = df.drop(columns=['Label'])

    # Tag source
    df['source_dataset'] = 'cicids2018'

    print(f"CICIDS loaded: {df.shape[0]} rows, {df.shape[1]} columns")
    print(f"  Normal: {(df['label']==0).sum()} | Attack: {(df['label']==1).sum()}")
    return df


def load_cybersecurity_intrusion() -> pd.DataFrame:
    """
    Loads cybersecurity intrusion dataset.
    Already clean — label column is attack_detected (0/1).
    """
    path = RAW_DIR / "netslab5g" / "cybersecurity_intrusion_data.csv"

    print("Loading Cybersecurity Intrusion...")
    df = pd.read_csv(path)

    # Rename label column to match our standard
    df = df.rename(columns={'attack_detected': 'label'})

    # Tag source
    df['source_dataset'] = 'netslab5g'

    print(f"Cybersecurity Intrusion loaded: {df.shape[0]} rows, {df.shape[1]} columns")
    print(f"  Normal: {(df['label']==0).sum()} | Attack: {(df['label']==1).sum()}")
    return df


def load_all_datasets() -> dict:
    """
    Loads all 3 datasets and returns them as a dictionary.
    Each dataset is kept separate for dataset-specific preprocessing.
    """
    print("\n" + "="*50)
    print("LOADING ALL DATASETS")
    print("="*50)

    datasets = {
        'nslkdd':    load_nslkdd(),
        'cicids':    load_cicids(),
        'netslab5g': load_cybersecurity_intrusion()
    }

    print("\n✅ All datasets loaded successfully")
    return datasets