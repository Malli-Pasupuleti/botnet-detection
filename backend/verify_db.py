import sys
import os
from sqlalchemy import create_engine, text

# Add backend to path to use config if needed
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Use the same URL as in database.py
SQLALCHEMY_DATABASE_URL = "mysql+mysqlconnector://root:1234@localhost/botnet_detection"

def test_connection():
    try:
        engine = create_engine(SQLALCHEMY_DATABASE_URL)
        with engine.connect() as connection:
            result = connection.execute(text("SELECT 1"))
            print("Successfully connected to MySQL database!")
            
            # Check if tables exist
            result = connection.execute(text("SHOW TABLES"))
            tables = [row[0] for row in result]
            print(f"Tables in database: {tables}")
            
            required_tables = ['nodes', 'traffic_logs', 'mitigation_list']
            for table in required_tables:
                if table in tables:
                    print(f"  [OK] Table '{table}' exists.")
                else:
                    print(f"  [MISSING] Table '{table}' NOT found.")
                    
    except Exception as e:
        print(f"Error connecting to database: {e}")
        print("\nPlease ensure:")
        print("1. MySQL server is running.")
        print("2. Database 'botnet_detection' has been created.")
        print(f"3. Credentials root:1234 are correct.")

if __name__ == "__main__":
    test_connection()
