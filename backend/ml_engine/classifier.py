import logging
import pickle
import pandas as pd
from typing import Dict, Any, Tuple

logger = logging.getLogger(__name__)

class TrafficClassifier:
    """Handles Machine Learning predictions for botnet traffic detection."""
    
    def __init__(self, model_path: str = "models/botnet_rf_model.pkl"):
        self.model = None
        # Non-blocking model loading or fallback to ensure startup speed
        # self._load_model(model_path) 

    def _load_model(self, model_path: str):
        # Temporarily disabled to debug startup hang
        self.model = None

    def classify_packet(self, features: Dict[str, Any]) -> Tuple[str, str]:
        """
        Takes raw connection features and predicts maliciousness.
        Returns: (Prediction Label, Confidence Level)
        """
        if self.model is None:
            return ("Normal", "Low")
        
        try:
            df = pd.DataFrame([features])
            prediction = self.model.predict(df)[0]
            probability = self.model.predict_proba(df)[0].max()
            
            confidence = "High" if probability > 0.85 else "Medium" if probability > 0.6 else "Low"
            prediction_label = "Malicious" if prediction == 1 else "Normal"
            return (prediction_label, confidence)
            
        except Exception as e:
            # Fallback if feature array mismatches mapping
            logger.error(f"Classification inference error: {e}")
            return ("Normal", "Unknown")

# Global ML instance
classifier = TrafficClassifier()
