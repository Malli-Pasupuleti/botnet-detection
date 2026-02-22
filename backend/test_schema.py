from database import engine
from sqlalchemy import inspect

inspector = inspect(engine)
columns = inspector.get_columns('traffic_logs')
for col in columns:
    print(f"{col['name']} - {col['type']}")
