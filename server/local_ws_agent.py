import os
import secrets
from fastapi import APIRouter,WebSocket,WebSocketDisconnect
from dotenv import load_dotenv
load_dotenv()

from helper.agent_bridge import pending_requests, set_agent_socket

router=APIRouter()

agent_socket=None

@router.websocket("/ws/agent")
async def agent_connection(websocket:WebSocket):
    token=websocket.query_params.get("token","")
    expected_token=os.getenv("AGENT_TOKEN","")

    if not expected_token or not secrets.compare_digest(token,expected_token):
        await websocket.close(code=1008)
        return

    await websocket.accept()
    set_agent_socket(websocket)
    agent_socket=websocket
    print("Local agent connected")

    try:
        while True:
            message=await websocket.receive_json()
            command_id=message.get("command_id")
            future=pending_requests.get(command_id)

            if future and not future.done():
                future.set_result(message.get("result",{}))

    except WebSocketDisconnect:
        print("Local agent Disconnected")

    finally:
        if agent_socket is websocket:
            set_agent_socket(None)
            agent_socket=None

        for future in list(pending_requests.values()):
            if not future.done():
                future.set_result({
                    "success": False,
                    "error": "Local agent disconnected"
                })