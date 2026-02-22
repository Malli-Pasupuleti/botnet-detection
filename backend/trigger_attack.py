import asyncio
import websockets
import json

async def trigger_attack():
    uri = "ws://127.0.0.1:8000/ws"
    async with websockets.connect(uri) as websocket:
        await websocket.send(json.dumps({"action": "toggle_attack"}))
        print("Sent toggle_attack command")

if __name__ == "__main__":
    asyncio.run(trigger_attack())
