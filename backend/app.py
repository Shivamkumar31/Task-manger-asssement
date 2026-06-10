from flask import Flask
from flask_cors import CORS
from config import Config
from routes.auth import auth_bp
from routes.tasks import tasks_bp
from routes.users import users_bp

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(
        app,
        origins=[
            "http://localhost:3000",
            "https://task-manger-asssement-wd7e.vercel.app"
        ],
        supports_credentials=True
    )

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(tasks_bp, url_prefix="/api/tasks")
    app.register_blueprint(users_bp, url_prefix="/api/users")

    return app

app = create_app()

import os

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)