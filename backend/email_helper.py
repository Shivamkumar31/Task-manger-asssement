import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from flask import current_app


def send_email(to_email: str, subject: str, html_body: str):
    """Send an email via Gmail SMTP using App Password."""
    gmail_user = current_app.config["GMAIL_USER"]
    gmail_password = current_app.config["GMAIL_APP_PASSWORD"]

    if not gmail_user or not gmail_password:
        print("[Email] Gmail credentials not configured. Skipping email.")
        return False

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"TaskFlow <{gmail_user}>"
    msg["To"] = to_email
    msg.attach(MIMEText(html_body, "html"))

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(gmail_user, gmail_password)
            server.sendmail(gmail_user, to_email, msg.as_string())
        print(f"[Email] Sent to {to_email}: {subject}")
        return True
    except Exception as e:
        print(f"[Email] Failed to send to {to_email}: {e}")
        return False


def send_task_created_email(assignee_email: str, assignee_name: str, task_title: str,
                             task_description: str, creator_name: str):
    subject = f"📋 New Task Assigned: {task_title}"
    html = f"""
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: auto; background: #f9fafb; padding: 32px; border-radius: 12px;">
      <div style="background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 24px; border-radius: 8px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">📋 New Task Assigned</h1>
      </div>
      <div style="background: white; padding: 28px; border-radius: 8px; margin-top: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
        <p style="color: #374151; font-size: 16px;">Hi <strong>{assignee_name}</strong>,</p>
        <p style="color: #374151;">You have been assigned a new task by <strong>{creator_name}</strong>.</p>
        <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; border-left: 4px solid #6366f1; margin: 20px 0;">
          <h2 style="color: #1f2937; margin: 0 0 8px 0; font-size: 18px;">{task_title}</h2>
          <p style="color: #6b7280; margin: 0; font-size: 14px;">{task_description or 'No description provided.'}</p>
        </div>
        <p style="color: #374151;">Log in to TaskFlow to view and manage your task.</p>
        <a href="http://localhost:3000/dashboard" style="display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; margin-top: 8px;">View Task →</a>
      </div>
      <p style="color: #9ca3af; font-size: 12px; text-align: center; margin-top: 16px;">TaskFlow · Task Management Platform</p>
    </div>
    """
    return send_email(assignee_email, subject, html)


def send_task_completed_email(creator_email: str, creator_name: str, task_title: str,
                               completer_name: str):
    subject = f"✅ Task Completed: {task_title}"
    html = f"""
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: auto; background: #f9fafb; padding: 32px; border-radius: 12px;">
      <div style="background: linear-gradient(135deg, #10b981, #059669); padding: 24px; border-radius: 8px; text-align: center;">
        <h1 style="color: white; margin: 0; font-size: 24px;">✅ Task Completed</h1>
      </div>
      <div style="background: white; padding: 28px; border-radius: 8px; margin-top: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
        <p style="color: #374151; font-size: 16px;">Hi <strong>{creator_name}</strong>,</p>
        <p style="color: #374151;">Great news! <strong>{completer_name}</strong> has completed the following task:</p>
        <div style="background: #f0fdf4; padding: 16px; border-radius: 8px; border-left: 4px solid #10b981; margin: 20px 0;">
          <h2 style="color: #1f2937; margin: 0; font-size: 18px;">✓ {task_title}</h2>
        </div>
        <a href="http://localhost:3000/dashboard" style="display: inline-block; background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; margin-top: 8px;">View Dashboard →</a>
      </div>
      <p style="color: #9ca3af; font-size: 12px; text-align: center; margin-top: 16px;">TaskFlow · Task Management Platform</p>
    </div>
    """
    return send_email(creator_email, subject, html)
