from supabase import create_client, Client
from flask import current_app

_client: Client = None

def get_supabase() -> Client:
    global _client
    if _client is None:
        _client = create_client(
            current_app.config["SUPABASE_URL"],
            current_app.config["SUPABASE_KEY"]
        )
    return _client
