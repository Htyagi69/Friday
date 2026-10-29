import os
from twilio.rest import Client
from twilio.base.exceptions import TwilioRestException
from twilio.twiml.voice_response import VoiceResponse

api_key = os.getenv("TWILIO_API_KEY")
api_secret = os.getenv("TWILIO_API_SECRET")
account_sid = os.getenv("ACCOUNT_SID")
auth_token = os.getenv("AUTH_TOKEN")

def send_sms(info:str):
    client = Client(api_key,api_secret,account_sid)
    print("info:",info)
    try:
        message = client.messages.create(
            to=os.getenv("kisko"),
            from_=os.getenv("tumaharese"),
            body="sms_internal_alerts",
        )

        print("SMS sent:", message.body)
        return {"success": True, "message": message.body}

    except TwilioRestException as e:
        print("Twilio status:", e.status)
        print("Twilio code:", e.code)
        print("Twilio message:", e.msg)
        print("More info:", e.more_info)
    
        return {
            "success": False,
            "code": e.code,
            "error": e.msg
        }
    
def call():
    client = Client(account_sid,auth_token)

    try:
        call_record = client.calls.create(
            to=os.getenv("kisko"),
            from_=os.getenv("tumaharese"),
            url="http://twimlets.com/holdmusic?Bucket=com.twilio.music.ambient"
        )

        print("Call SID:", call_record.sid)
        print("Call status:", call_record.status)

        return {
           "success": True,
           "call_sid": call_record.sid,
           "status": call_record.status
         }

    except TwilioRestException as e:
       print("Twilio status:", e.status)
       print("Twilio code:", e.code)
       print("Twilio message:", e.msg)

       return {
           "success": False,
           "code": e.code,
           "error": e.msg
       }


