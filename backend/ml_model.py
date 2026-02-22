import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
import pickle
import os

# 1. Generate Synthetic Realistic Dataset for Botnet Detection
# In a real scenario, this would be loaded from a PCAP feature extraction tool
# like CICFlowMeter (e.g. CIC-IDS-2017 dataset). We simulate those features here.

def generate_synthetic_data(num_samples=10000):
    np.random.seed(42)
    
    # Normal Traffic (Class 0)
    normal_samples = int(num_samples * 0.7)
    normal_data = {
        'packet_size_mean': np.random.normal(500, 150, normal_samples),
        'packet_size_var': np.random.normal(10000, 5000, normal_samples),
        'flow_duration': np.random.exponential(5000, normal_samples), # ms
        'flow_pkts_s': np.random.lognormal(2, 1, normal_samples),
        'flow_bytes_s': np.random.lognormal(8, 2, normal_samples),
        'fwd_pkts_per_sec': np.random.lognormal(1, 1, normal_samples),
        'bwd_pkts_per_sec': np.random.lognormal(1, 1, normal_samples),
        'protocol_tcp': np.random.choice([0, 1], normal_samples, p=[0.2, 0.8]),
        'protocol_udp': np.random.choice([0, 1], normal_samples, p=[0.8, 0.2]),
        'label': 0
    }
    
    # Botnet / Malicious Traffic (Class 1) - e.g. DDoS, Port Scan
    malicious_samples = num_samples - normal_samples
    malicious_data = {
        # Botnets often send many small packets (e.g. SYN flood) or large UDP packets
        'packet_size_mean': np.concatenate([
            np.random.normal(64, 10, int(malicious_samples*0.6)), # Small SYN packets
            np.random.normal(1200, 200, malicious_samples - int(malicious_samples*0.6)) # Large UDP
        ]),
        'packet_size_var': np.random.normal(100, 50, malicious_samples), # Low variance, automated regular
        'flow_duration': np.random.exponential(1000, malicious_samples), # shorter burst flows
        'flow_pkts_s': np.random.lognormal(6, 1, malicious_samples), # Very high packet rate
        'flow_bytes_s': np.random.lognormal(10, 1, malicious_samples), # Very high byte rate
        'fwd_pkts_per_sec': np.random.lognormal(5, 1, malicious_samples), # highly asymmetric or high forward
        'bwd_pkts_per_sec': np.random.lognormal(2, 1, malicious_samples),
        'protocol_tcp': np.concatenate([
            np.ones(int(malicious_samples*0.6)), # SYN flood is TCP
            np.zeros(malicious_samples - int(malicious_samples*0.6)) # UDP flood
        ]),
        'protocol_udp': np.concatenate([
            np.zeros(int(malicious_samples*0.6)), 
            np.ones(malicious_samples - int(malicious_samples*0.6)) 
        ]),
        'label': 1
    }
    
    df_normal = pd.DataFrame(normal_data)
    df_malicious = pd.DataFrame(malicious_data)
    
    df = pd.concat([df_normal, df_malicious], ignore_index=True)
    
    # Shuffle
    df = df.sample(frac=1).reset_index(drop=True)
    
    # Ensure no negative values from normal distribution
    for col in df.columns:
        if col != 'label':
            df[col] = df[col].clip(lower=0)
            
    return df

print("Generating synthetic network flow dataset...")
df = generate_synthetic_data(15000)

# 2. Train the Model
X = df.drop('label', axis=1)
y = df['label']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

print("Training Random Forest Classifier...")
# We use Random Forest as it's highly robust for tabular flow data in IDS.
clf = RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, n_jobs=-1)
clf.fit(X_train, y_train)

# 3. Evaluate the Model
print("Evaluating Model...")
y_pred = clf.predict(X_test)
from sklearn.metrics import accuracy_score
acc = accuracy_score(y_test, y_pred)
print(f"Model Accuracy: {acc * 100:.2f}%")
print("Classification Report:")
print(classification_report(y_test, y_pred, target_names=['Normal', 'Botnet']))

# 4. Save the Model
os.makedirs('models', exist_ok=True)
model_path = os.path.join('models', 'botnet_rf_model.pkl')
with open(model_path, 'wb') as f:
    pickle.dump(clf, f)

print(f"Model saved successfully to {model_path}")
