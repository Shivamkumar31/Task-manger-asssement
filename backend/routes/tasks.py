from flask import Blueprint, request, jsonify, g
from supabase_client import get_supabase
from middleware import require_auth
from email_helper import send_task_created_email, send_task_completed_email

tasks_bp = Blueprint("tasks", __name__)


@tasks_bp.route("/", methods=["GET"])
@require_auth
def get_tasks():
    supabase = get_supabase()
    # Return tasks where user is creator or assignee
    created = supabase.table("tasks").select("*, assignee:users!tasks_assignee_id_fkey(id,name,email,avatar_url), creator:users!tasks_creator_id_fkey(id,name,email,avatar_url)").eq("creator_id", g.user_id).execute()
    assigned = supabase.table("tasks").select("*, assignee:users!tasks_assignee_id_fkey(id,name,email,avatar_url), creator:users!tasks_creator_id_fkey(id,name,email,avatar_url)").eq("assignee_id", g.user_id).execute()

    all_tasks = {t["id"]: t for t in (created.data or []) + (assigned.data or [])}
    return jsonify(list(all_tasks.values()))


@tasks_bp.route("/", methods=["POST"])
@require_auth
def create_task():
    data = request.get_json()
    title = data.get("title", "").strip()
    description = data.get("description", "").strip()
    assignee_id = data.get("assignee_id")
    priority = data.get("priority", "medium")
    due_date = data.get("due_date")

    if not title:
        return jsonify({"error": "Title is required"}), 400

    supabase = get_supabase()

    task_data = {
        "title": title,
        "description": description,
        "creator_id": g.user_id,
        "assignee_id": assignee_id or g.user_id,
        "status": "todo",
        "priority": priority,
    }
    if due_date:
        task_data["due_date"] = due_date

    res = supabase.table("tasks").insert(task_data).execute()
    task = res.data[0]

    # Fetch full task with user details
    full_task = supabase.table("tasks").select(
        "*, assignee:users!tasks_assignee_id_fkey(id,name,email,avatar_url), creator:users!tasks_creator_id_fkey(id,name,email,avatar_url)"
    ).eq("id", task["id"]).execute()
    task = full_task.data[0]

    # Send email notification to assignee (if different from creator)
    assignee = task.get("assignee") or {}
    creator = task.get("creator") or {}

    if assignee.get("email") and assignee.get("id") != g.user_id:
        send_task_created_email(
            assignee_email=assignee["email"],
            assignee_name=assignee.get("name", "User"),
            task_title=title,
            task_description=description,
            creator_name=creator.get("name", "Someone"),
        )

    return jsonify(task), 201


@tasks_bp.route("/<task_id>", methods=["GET"])
@require_auth
def get_task(task_id):
    supabase = get_supabase()
    res = supabase.table("tasks").select(
        "*, assignee:users!tasks_assignee_id_fkey(id,name,email,avatar_url), creator:users!tasks_creator_id_fkey(id,name,email,avatar_url)"
    ).eq("id", task_id).execute()

    if not res.data:
        return jsonify({"error": "Task not found"}), 404

    task = res.data[0]
    if task["creator_id"] != g.user_id and task["assignee_id"] != g.user_id:
        return jsonify({"error": "Forbidden"}), 403

    return jsonify(task)


@tasks_bp.route("/<task_id>", methods=["PUT"])
@require_auth
def update_task(task_id):
    supabase = get_supabase()

    existing = supabase.table("tasks").select("*").eq("id", task_id).execute()
    if not existing.data:
        return jsonify({"error": "Task not found"}), 404

    task = existing.data[0]
    if task["creator_id"] != g.user_id and task["assignee_id"] != g.user_id:
        return jsonify({"error": "Forbidden"}), 403

    data = request.get_json()
    prev_status = task["status"]

    update_data = {}
    allowed = ["title", "description", "status", "priority", "due_date", "assignee_id"]
    for field in allowed:
        if field in data:
            update_data[field] = data[field]

    if not update_data:
        return jsonify({"error": "No fields to update"}), 400

    res = supabase.table("tasks").update(update_data).eq("id", task_id).execute()
    updated = res.data[0]

    # Fetch full task
    full_task = supabase.table("tasks").select(
        "*, assignee:users!tasks_assignee_id_fkey(id,name,email,avatar_url), creator:users!tasks_creator_id_fkey(id,name,email,avatar_url)"
    ).eq("id", task_id).execute()
    updated_task = full_task.data[0]

    # Send completion email if status changed to 'done'
    new_status = update_data.get("status")
    if new_status == "done" and prev_status != "done":
        creator = updated_task.get("creator") or {}
        completer_res = supabase.table("users").select("name").eq("id", g.user_id).execute()
        completer_name = completer_res.data[0]["name"] if completer_res.data else "Someone"

        if creator.get("email"):
            send_task_completed_email(
                creator_email=creator["email"],
                creator_name=creator.get("name", "User"),
                task_title=updated_task["title"],
                completer_name=completer_name,
            )

    return jsonify(updated_task)


@tasks_bp.route("/<task_id>", methods=["DELETE"])
@require_auth
def delete_task(task_id):
    supabase = get_supabase()

    existing = supabase.table("tasks").select("*").eq("id", task_id).execute()
    if not existing.data:
        return jsonify({"error": "Task not found"}), 404

    task = existing.data[0]
    if task["creator_id"] != g.user_id:
        return jsonify({"error": "Only the creator can delete this task"}), 403

    supabase.table("tasks").delete().eq("id", task_id).execute()
    return jsonify({"message": "Task deleted"})
