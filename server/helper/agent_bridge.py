import asyncio
import uuid

agent_socket=None
pending_requests={}

async def send_to_agent(action,args=None):
    if agent_socket is None:
        return {
            "success":False,
            "error":"Local browser agent is offline"
        }

    command_id=str(uuid.uuid4())
    future=asyncio.get_running_loop().create_future()
    pending_requests[command_id]=future

    try:
        await agent_socket.send_json({
            "command_id":command_id,
            "action":action,
            "args":args or {}
        })
        return await asyncio.wait_for(future,timeout=30)

    except TimeoutError:
        return {
            "success":False,
            "error": "Browser agent timed out"
        }
    except Exception as e:
       return {
        "success": False,
        "error": str(e)
        }
    finally:
        pending_requests.pop(command_id,None)

def set_agent_socket(socket):
    global agent_socket
    agent_socket=socket