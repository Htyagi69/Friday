import os
import json
from playwright.async_api import async_playwright

class BrowserController:

    def __init__(self):
        self.playwright=None
        self.browser=None
        self.page=None
        self.pages=[]
        self.context=None

        self.element_map={}
        self.element_counter=0
    
    async def start(self):
        if self.browser:
            return
        self.playwright=await async_playwright().start()
        self.browser=await self.playwright.chromium.launch(
            headless=False,
            channel="chrome",
            args=[
        "--autoplay-policy=no-user-gesture-required",
        "--disable-blink-features=AutomationControlled"
    ]
            )
        self.context=await self.browser.new_context()
        self.pages=[]
        self.page=None
        # await self.page.goto("https://google.com")


    async def open(self,url:str):
        if not url.startswith(("https://","http://")):
           url = "https://" + url
        await self.start()

        self.page=await self.context.new_page()
        self.pages=[self.page]

        await self.page.goto(url,wait_until="domcontentloaded")
        self.page.on("console", lambda msg: print(
           "CONSOLE:", msg.type, msg.text
         ))

        self.page.on("pageerror", lambda error: print(
            "PAGE ERROR:", error
        ))
        
        self.page.on("requestfailed", lambda request: print(
            "REQUEST FAILED:",
            request.url[:200],
            request.failure
        ) if any(x in request.url for x in [
            "googlevideo.com",
            "youtube.com/videoplayback"
        ]) else None)

        return {
            "success": True,
            "url": self.page.url,
            "title": await self.page.title()
        }

    async def close(self):
        if self.browser:
            await self.browser.close()
            self.browser=None
            self.pages=[]
            self.context=None
            self.page=None
        if self.playwright:
            await self.playwright.stop()
            self.playwright=None
    
    async def inspect_page(self):
        if not self.page:
            return {"success": False, "error": "Browser is not open"}

        try:
            self.element_counter=0
            self.element_map.clear()
            
            page_data = await self.page.evaluate(r"""
            () => {
                document.querySelectorAll('[data-friday-id]')
            .forEach(el => el.removeAttribute('data-friday-id'));
                const selector = [
                    'a', 'button', 'input', 'textarea', 'select',
                    '[role]', '[contenteditable="true"]',
                    'summary', '[tabindex]'
                ].join(',');
            
                const elements = Array.from(
                    document.querySelectorAll(selector)
                );
            
                function isVisible(el) {
                    const style = window.getComputedStyle(el);
                    const rect = el.getBoundingClientRect();
            
                    return (
                        style.display !== "none" &&
                        style.visibility !== "hidden" &&
                        Number(style.opacity) > 0 &&
                        rect.width > 0 &&
                        rect.height > 0 &&
                        el.getClientRects().length > 0
                    );
                }
            
                function getName(el) {
                    return (
                        el.getAttribute("aria-label") ||
                        el.getAttribute("title") ||
                        el.getAttribute("placeholder") ||
                        el.innerText ||
                        el.value ||
                        el.getAttribute("alt") ||
                        ""
                    ).trim().replace(/\s+/g, " ").slice(0, 200);
                }
            
                function getRole(el) {
                    const explicitRole = el.getAttribute("role");
            
                    if (explicitRole) return explicitRole;
            
                    const tag = el.tagName.toLowerCase();
            
                    if (tag === "input") {
                        const type = el.type;
            
                        if (type === "checkbox") return "checkbox";
                        if (type === "radio") return "radio";
                        if (["submit", "button", "reset"].includes(type)) {
                            return "button";
                        }
            
                        return "textbox";
                    }
            
                    const roles = {
                        a: "link",
                        button: "button",
                        textarea: "textbox",
                        select: "combobox",
                        summary: "button"
                    };
            
                    return roles[tag] ||
                        (el.isContentEditable ? "textbox" : "other");
                }
            
                function getContext(el) {
                    const parent = el.closest([
                        "tr",
                        "li",
                        "article",
                        "section",
                        '[role="row"]',
                        '[role="listitem"]',
                        "ytmusic-responsive-list-item-renderer",
                        "ytmusic-two-row-item-renderer"
                    ].join(","));
            
                    if (parent && parent !== el) {
                        return (parent.innerText || "")
                            .trim()
                            .replace(/\s+/g, " ")
                            .slice(0, 300);
                    }
            
                    return "";
                }
            
                return elements
                    .filter(el => isVisible(el))
                    .slice(0, 200)
                    .map((el, index) => {
                        const id = `friday-${index}`;
                
                        el.setAttribute("data-friday-id", id);
                
                        return {
                            id,
                            tag: el.tagName.toLowerCase(),
                            role: getRole(el),
                            name: getName(el),
                            placeholder: el.getAttribute("placeholder"),
                            context: getContext(el),
                            disabled: Boolean(el.disabled),
                            href: el.tagName === "A" ? el.href : null,
                            type: el.getAttribute("type")
                        };
                    });}
            """)

            result_elements = []
            
            for item in page_data:
                element_id = item["id"]
            
                locator = self.page.locator(
                    f'[data-friday-id="{element_id}"]'
                )
            
                self.element_map[element_id] = locator
            
                result_elements.append({
                    **item,
                    "id": element_id
                })
            return {
            "success": True,
            "url": self.page.url,
            "title": await self.page.title(),
            "elements": result_elements
        }
        except Exception as e:
           return {
            "success": False,
            "error": str(e)
           }


    async def browser_action(self, element_id, action, value=None):
    
        if not self.page:
            return {
                "success": False,
                "error": "Browser is not open"
            }
    
        locator = self.element_map.get(element_id) if element_id else None
    
        try:
            if action == "scroll":
    
                scroll_data = json.loads(value) if isinstance(value, str) else (value or {})
    
                direction = scroll_data.get("direction", "down")
                amount = scroll_data.get("amount", 500)
    
                if not isinstance(amount, (int, float)) or amount <= 0:
                    return {
                        "success": False,
                        "error": "Scroll amount must be a positive number"
                    }
    
                directions = {
                    "up": (0, -amount),
                    "down": (0, amount),
                    "left": (-amount, 0),
                    "right": (amount, 0)
                }
    
                if direction not in directions:
                    return {
                        "success": False,
                        "error": "Invalid scroll direction"
                    }
    
                x, y = directions[direction]
    
                if locator:
                    await locator.evaluate(
                        """(el, delta) => {
                            el.scrollBy({
                                left: delta.x,
                                top: delta.y,
                                behavior: "smooth"
                            });
                        }""",
                        {"x": x, "y": y}
                    )
                else:
                    await self.page.mouse.wheel(x, y)
    
            else:
                if locator is None:
                    return {
                        "success": False,
                        "error": f"Unknown or expired element ID: {element_id}"
                    }
    
                if not await locator.count():
                    return {
                        "success": False,
                        "error": "Element no longer exists"
                    }
    
                if action == "click":
                    await locator.click(timeout=10000)
    
                elif action == "fill":
                    await locator.fill(value, timeout=10000)
    
                elif action == "press":
                    await locator.press(value, timeout=10000)
    
                elif action == "hover":
                    await locator.hover(timeout=10000)
    
                elif action == "focus":
                    await locator.focus(timeout=10000)
    
                elif action == "select":
                    await locator.select_option(value, timeout=10000)
    
                elif action == "check":
                    await locator.check(timeout=10000)
    
                elif action == "uncheck":
                    await locator.uncheck(timeout=10000)
    
                else:
                    return {
                        "success": False,
                        "error": f"Unsupported action: {action}"
                    }
    
            return {
                "success": True,
                "action": action,
                "element_id": element_id
            }
    
        except Exception as e:
            return {
                "success": False,
                "action": action,
                "error": str(e)
            }
    
    
    async def verify_result(self):
        if not self.page:
           return {"success": False, "error": "Browser is not open"}

        try:
            os.makedirs("./capture",exist_ok=True)
            path=os.path.abspath("./capture/screenshot.png")
            await self.page.screenshot(path=path,full_page=False)
            return {
                    "success": True,
                    "screenshot_path":path
                    }
        
        except  Exception as e:
            return {
                 "success": False,
                 "error": str(e)
            }        

    async def switch_tabs(self,index:int):
        if not self.context:
            return{"success":False,"error":"Browser is not open"}
        try:
            self.pages=[
                page for page in self.pages
                if not page.is_closed()
            ]

            try:
                index = int(index)
            except (ValueError, TypeError):
                return {
                    "success": False,
                    "error": "Tab index must be an integer"
                }
            
            if index<0 or index>=len(self.pages):
                return {"success":False,"error":"Invalid tab index"}
            
            self.page=self.pages[index]
            await self.page.bring_to_front()

            return{
                "success":True,
                "message":"Switch tab successfully",
                "tab_index":index,
                "url":self.page.url,
                "title":await self.page.title()
            }

        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }
        
    async def open_new_tab(self, url: str = "https://google.com"):
        if not self.context:
            return {
                "success": False,
                "error": "Browser is not open"
            }
    
        try:
            if not url.startswith(("https://", "http://")):
                url = "https://" + url
    
            new_page = await self.context.new_page()
    
            self.pages = [
                page for page in self.context.pages
                if not page.is_closed()
            ]
    
            self.page = new_page
    
            await new_page.goto(
                url,
                wait_until="domcontentloaded"
            )
    
            return {
                "success": True,
                "message": "New tab opened",
                "url": new_page.url,
                "title": await new_page.title()
            }
    
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }

    async def get_active_tab(self):
        if not self.page or self.page.is_closed():
            return{"success":False,"error":"No active tabs"}

        try:
            return {
                "success":True,
                "active_tabs":{
                    "index":self.pages.index(self.page),
                    "title":await self.page.title(),
                    "url":self.page.url
                }
            }

        except Exception as e:
            return {
                 "success": False,
                 "error": str(e)
            }
        
        
    async def get_tabs(self):
        if not self.context:
            return{"success":False,"error":"Browser is not open"}

        try:
            self.pages=[
                page for page in self.context.pages
                if not page.is_closed()
            ]

            tabs=[]
            for index,page in enumerate(self.pages):
                tabs.append({
                    "index": index,
                    "title": await page.title(),
                    "url": page.url,
                    "is_active": page == self.page
                })
            return {
            "success": True,
            "total_tabs": len(tabs),
            "tabs": tabs
           }

        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }


    async def close_tab(self, index: int):
        if not self.context:
            return {
                "success": False,
                "error": "Browser is not open"
            }
        
        try:
            self.pages = [
                page for page in self.context.pages
                if not page.is_closed()
            ]
            try:
                index = int(index)
            except (ValueError, TypeError):
                return {
                    "success": False,
                    "error": "Tab index must be an integer"
                }
    
            if index < 0 or index >= len(self.pages):
                return {
                    "success": False,
                    "error": "Invalid tab index"
                }
    
            closing_page = self.pages[index]
            was_active = closing_page == self.page
    
            # Only one tab remaining: replace it with a fresh tab
            if len(self.pages) == 1:
                await closing_page.close()
    
                new_page = await self.context.new_page()
                self.pages = [new_page]
                self.page = new_page
    
                return {
                    "success": True,
                    "message": "Last tab closed. Fresh tab opened.",
                    "active_url": new_page.url
                }
    
            await closing_page.close()
    
            self.pages = [
                page for page in self.context.pages
                if not page.is_closed()
            ]
    
            if was_active:
                self.page = self.pages[min(index, len(self.pages) - 1)]
    
            return {
                "success": True,
                "message": "Tab closed successfully",
                "remaining_tabs": len(self.pages),
                "active_url": self.page.url if self.page else None
            }
    
        except Exception as e:
            return {
                "success": False,
                "error": str(e)
            }