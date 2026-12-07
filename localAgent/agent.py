import asyncio
import os
import json
import sys
from dotenv import load_dotenv
import websockets

from browser.openBrowser import BrowserController

load_dotenv()

SERVER_URL=os.getenv("AGENT_SERVER_URL")
AGENT_TOKEN=os.getenv("AGENT_TOKEN")

async def main():
    browser=BrowserController()
    await browser.start()

    while True:
        try:
            print("Connecting to Friday Server...")
            
            async with websockets.connect(
                f"{SERVER_URL}/ws/agent?token={AGENT_TOKEN}"
            ) as websocket:
                print("connected to friday,welcome")

                async for raw_message in websocket:
                    command=json.loads(raw_message)
                    command_id=command["command_id"]
                    action=command["action"]
                    args=command.get("args",{})

                    try:
                        if action=="open":
                            result=await browser.open(args["url"])

                        elif action=="inspect":
                            result=await browser.inspect_page()

                        elif action=="browser_action":
                            result=await browser.browser_action(
                                args.get("element_id"),
                                args["action"],
                                args.get("value")
                            )

                        elif action=="check_visually":
                            print("SCREENSHOT REQUEST RECEIVED")
                            result=await browser.verify_result()
                            print("SCREENSHOT RESULT:", result)

                        elif action=="open_new_tab":
                            result=await browser.open_new_tab(args["url"])

                        elif action=="current_tab":
                            result=await browser.get_active_tab()

                        elif action=="tabs_info":
                            result=await browser.get_tabs()

                        elif action=="switch_tab":
                            result=await browser.switch_tabs(args["index"])

                        elif action=="close_tab":
                            result=await browser.close_tab(args["index"])

                        elif action=="close":
                            await browser.close()
                            result = {"success": True}

                        else:
                            result={
                                "success":False,
                                "error":f"Unknown action: {action}"
                            }
                    except Exception as e:
                        result = {
                            "success": False,
                            "error": str(e)
                        }

                    await websocket.send(json.dumps({
                        "command_id": command_id,
                        "result": result
                    }))

        except Exception as e:
            print("Agent connection failed:", e)
            print("Reconnecting in 5 seconds...")
            await asyncio.sleep(5)

