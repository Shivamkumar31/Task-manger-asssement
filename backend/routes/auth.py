from flask import Blueprint, request, jsonify, current_app
import requests
import jwt
import datetime
from supabase_client import get_supabase

auth_bp = Blueprint("auth", __name__)


def create_jwt(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.datetime.utcnow() + datetime.timedelta(days=7)
    }
    return jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm="HS256")


def verify_jwt(token: str):
    try:
        return jwt.decode(token, current_app.config["SECRET_KEY"], algorithms=["HS256"])
    except Exception:
        return None


@auth_bp.route("/google", methods=["POST"])
def google_login():
    """Exchange Google OAuth code for tokens, upsert user in Supabase, return JWT."""
    data = request.get_json()
    code = data.get("code")
    redirect_uri = data.get("redirect_uri")

    if not code:
        return jsonify({"error": "Missing code"}), 400

    # Exchange code for tokens
    token_resp = requests.post(
        "https://oauth2.googleapis.com/token",
        data={
            "code": code,
            "client_id": current_app.config["GOOGLE_CLIENT_ID"],
            "client_secret": current_app.config["GOOGLE_CLIENT_SECRET"],
            "redirect_uri": redirect_uri,
            "grant_type": "authorization_code",
        }
    )

    if token_resp.status_code != 200:
        return jsonify({"error": "Failed to exchange code", "details": token_resp.text}), 400

    tokens = token_resp.json()
    access_token = tokens.get("access_token")

    # Fetch user info from Google
    user_info_resp = requests.get(
        "https://www.googleapis.com/oauth2/v2/userinfo",
        headers={"Authorization": f"Bearer {access_token}"}
    )

    if user_info_resp.status_code != 200:
        return jsonify({"error": "Failed to fetch user info"}), 400

    google_user = user_info_resp.json()
    email = google_user["email"]
    name = google_user.get("name", email.split("@")[0])
    avatar = google_user.get("picture", "")
    google_id = google_user["id"]

    supabase = get_supabase()

    # Upsert user into 'users' table
    existing = supabase.table("users").select("*").eq("email", email).execute()

    if existing.data:
        user = existing.data[0]
        # Update name/avatar if changed
        supabase.table("users").update({
            "name": name,
            "avatar_url": avatar,
        }).eq("id", user["id"]).execute()
        user["name"] = name
        user["avatar_url"] = avatar
    else:
        insert_res = supabase.table("users").insert({
            "email": email,
            "name": name,
            "avatar_url": avatar,
            "google_id": google_id,
        }).execute()
        user = insert_res.data[0]

    token = create_jwt(user["id"], email)

    return jsonify({
        "token": token,
        "user": {
            "id": user["id"],
            "email": email,
            "name": name,
            "avatar_url": avatar,
        }
    })


@auth_bp.route("/me", methods=["GET"])
def me():
    token = request.headers.get("Authorization", "").replace("Bearer ", "")
    payload = verify_jwt(token)
    if not payload:
        return jsonify({"error": "Unauthorized"}), 401

    supabase = get_supabase()
    res = supabase.table("users").select("*").eq("id", payload["user_id"]).execute()
    if not res.data:
        return jsonify({"error": "User not found"}), 404

    user = res.data[0]
    return jsonify({
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "avatar_url": user.get("avatar_url", ""),
    })
