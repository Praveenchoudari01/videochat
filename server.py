import asyncio
import websockets

connected = set()

async def handler(websocket):
    print("🔌 Client connected")
    connected.add(websocket)
    try:
        async for message in websocket:
            for conn in connected:
                if conn != websocket:
                    await conn.send(message)
    except websockets.exceptions.ConnectionClosed:
        print("❌ Client disconnected")
    finally:
        connected.remove(websocket)

async def main():
    async with websockets.serve(handler, "0.0.0.0", 8765):
        print("✅ WebSocket server running at ws://0.0.0.0:8765")
        await asyncio.Future()  # Run forever


asyncio.run(main())
