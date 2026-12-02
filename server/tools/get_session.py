from conversation.conversation import db

__all__=["get_sessions"]

async def get_Sessions():
   try:
      sessions=await db.session.find_many(
         order={
            "createdAt":"desc"
         }
      )
    #   print(sessions)
      return [
          {
              "title":session.title,
              "id":str(session.id),
              "createdAt":{session.createdAt.isoformat() if session.createdAt else None},
          } for session in sessions
      ]

   except Exception as e:
       print("error",e)
       return
