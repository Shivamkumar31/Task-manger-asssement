from flask import Blueprint, jsonify
from supabase_client import get_supabase
from middleware import require_auth

users_bp = Blueprint("users", __name__)


@users_bp.route("/", methods=["GET"])
@require_auth
def get_users():
    """Return all users for task assignment dropdown."""
    supabase = get_supabase()
    res = supabase.table("users").select("id, name, email, avatar_url").execute()
    return jsonify(res.data or [])
