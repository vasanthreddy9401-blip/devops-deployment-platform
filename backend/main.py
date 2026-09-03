from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl
import sqlite3
import requests
import os
from dotenv import load_dotenv


# =========================================================
# ENVIRONMENT
# =========================================================

load_dotenv()

GITHUB_TOKEN = os.getenv("GITHUB_TOKEN")

print("GitHub token loaded:", bool(GITHUB_TOKEN))


# =========================================================
# FASTAPI
# =========================================================

app = FastAPI()


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# APPLICATION STATE
# =========================================================

current_version = "1.0.0"
deployment_status = "IDLE"
deployment_environment = "DEVELOPMENT"


# =========================================================
# DATABASE
# =========================================================

DATABASE = "deployments_v2.db"


def get_connection():

    connection = sqlite3.connect(DATABASE)

    connection.row_factory = sqlite3.Row

    return connection


def init_db():

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS deployments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            version TEXT NOT NULL,
            status TEXT NOT NULL,
            environment TEXT NOT NULL,
            message TEXT NOT NULL,
            repository TEXT,
            run_id INTEGER,
            run_number INTEGER,
            workflow TEXT,
            workflow_status TEXT,
            conclusion TEXT,
            branch TEXT,
            html_url TEXT,
            created_at TEXT,
            updated_at TEXT
        )
    """)

    connection.commit()

    connection.close()


init_db()


# =========================================================
# MODELS
# =========================================================

class DeploymentRequest(BaseModel):

    environment: str
    github_url: HttpUrl


# =========================================================
# GITHUB CONFIGURATION
# =========================================================

GITHUB_OWNER = "vasanthreddy9401-blip"
GITHUB_REPO = "INTERFACE-OF-LOGIN-PAGE"
GITHUB_WORKFLOW = "deploy.yml"


def github_headers():

    return {
        "Accept": "application/vnd.github+json",
        "Authorization": f"Bearer {GITHUB_TOKEN}",
        "X-GitHub-Api-Version": "2022-11-28"
    }


def github_runs_url():

    return (
        f"https://api.github.com/repos/"
        f"{GITHUB_OWNER}/{GITHUB_REPO}/"
        f"actions/workflows/{GITHUB_WORKFLOW}/runs"
    )


# =========================================================
# HOME
# =========================================================

@app.get("/")
def home():

    return {
        "message":
            "DevOps Deployment Automation Platform is running!"
    }


# =========================================================
# HEALTH
# =========================================================

@app.get("/health")
def health_check():

    return {
        "status": "healthy"
    }


# =========================================================
# GENERAL STATUS
# =========================================================

@app.get("/api/github-status")
def get_status():

    url = "https://api.github.com/repos/vasanthreddy9401-blip/INTERFACE-OF-LOGIN-PAGE/actions/runs"

    headers = {
        "Authorization": f"Bearer {GITHUB_TOKEN}",
        "Accept": "application/vnd.github+json"
    }

    try:
        response = requests.get(
            url,
            headers=headers,
            timeout=10
        )

        if response.status_code == 200:

            data = response.json()

            latest_run = data["workflow_runs"][0]

            return {
    "project": "DevOps Deployment Automation Platform",
    "status": "SUCCESS",
    "environment": "DEVELOPMENT",
    "workflow": latest_run["name"],
    "workflow_status": latest_run["status"],
    "conclusion": latest_run["conclusion"],
    "run_id": latest_run["id"],
    "version": str(latest_run["run_number"]),
    "html_url": latest_run["html_url"]
}

        return {
            "status": "ERROR",
            "message": f"GitHub API error: {response.status_code}"
        }

    except Exception as e:

        return {
            "status": "ERROR",
            "message": str(e)
        }

# =========================================================
# DEPLOYMENT LOGS
# =========================================================

@app.get("/api/logs")
def get_deployment_logs():

    return {
        "logs": [

            {
                "time": "10:24:01",
                "status": "SUCCESS",
                "message":
                    "Deployment process started"
            },

            {
                "time": "10:24:03",
                "status": "SUCCESS",
                "message":
                    "Application build completed"
            },

            {
                "time": "10:24:05",
                "status": "SUCCESS",
                "message":
                    "Tests completed successfully"
            },

            {
                "time": "10:24:07",
                "status": "SUCCESS",
                "message":
                    "Application deployed"
            },

            {
                "time": "10:24:08",
                "status": "SUCCESS",
                "message":
                    "Deployment is now RUNNING"
            }

        ]
    }


# =========================================================
# GITHUB URL PARSER
# =========================================================

def extract_github_repo(github_url):

    github_url = github_url.rstrip("/")

    if github_url.endswith(".git"):

        github_url = github_url[:-4]

    parts = github_url.split("/")

    if len(parts) < 2:

        return None

    owner = parts[-2]
    repo = parts[-1]

    if not owner or not repo:

        return None

    return owner, repo


# =========================================================
# TRIGGER GITHUB ACTIONS
# =========================================================

@app.post("/api/trigger-github-deployment")
def trigger_github_deployment(
    request: DeploymentRequest
):

    global deployment_status
    global deployment_environment

    github_url = str(request.github_url)

    repository = extract_github_repo(
        github_url
    )

    if not repository:

        return {
            "status": "ERROR",
            "message":
                "Invalid GitHub repository URL"
        }

    owner, repo = repository

    url = (
        f"https://api.github.com/repos/"
        f"{owner}/{repo}/actions/workflows/"
        f"{GITHUB_WORKFLOW}/dispatches"
    )

    headers = github_headers()

    payload = {
        "ref": "main"
    }

    environment = request.environment.upper()

    if environment not in [
        "DEVELOPMENT",
        "TESTING",
        "PRODUCTION"
    ]:

        environment = "DEVELOPMENT"

    try:

        response = requests.post(
            url,
            headers=headers,
            json=payload,
            timeout=10
        )

        print(
            "GitHub trigger status:",
            response.status_code
        )

        print(
            "GitHub trigger response:",
            response.text
        )

        if response.status_code == 204:

            deployment_status = "RUNNING"

            deployment_environment = environment

            return {

                "status": "SUCCESS",

                "message":
                    "GitHub Actions deployment triggered successfully",

                "repository":
                    f"{owner}/{repo}",

                "environment":
                    environment
            }

        return {

            "status": "ERROR",

            "github_status_code":
                response.status_code,

            "message":
                response.text
        }

    except requests.exceptions.Timeout:

        return {

            "status": "ERROR",

            "message":
                "GitHub trigger request timed out"
        }

    except requests.exceptions.RequestException as error:

        return {

            "status": "ERROR",

            "message":
                str(error)
        }


# =========================================================
# GET GITHUB ACTIONS STATUS
# =========================================================

@app.get("/api/github-status")
def get_github_status():

    global deployment_status

    url = github_runs_url()

    headers = github_headers()

    try:

        response = requests.get(
            url,
            headers=headers,
            params={
                "per_page": 1
            },
            timeout=10
        )

        print(
            "GitHub status code:",
            response.status_code
        )

        if response.status_code != 200:

            return {

                "status": "ERROR",

                "github_status_code":
                    response.status_code,

                "message":
                    response.text
            }

        data = response.json()

        workflow_runs = data.get(
            "workflow_runs",
            []
        )

        if not workflow_runs:

            return {

                "status": "UNKNOWN",

                "workflow":
                    GITHUB_WORKFLOW,

                "workflow_status":
                    None,

                "conclusion":
                    None,

                "message":
                    "No workflow runs found"
            }

        run = workflow_runs[0]

        workflow_status = run.get(
            "status"
        )

        conclusion = run.get(
            "conclusion"
        )

        # -------------------------------------------------
        # Update application status
        # -------------------------------------------------

        if workflow_status in [
            "queued",
            "requested",
            "waiting",
            "in_progress"
        ]:

            deployment_status = "RUNNING"

        elif (
            workflow_status == "completed"
            and conclusion == "success"
        ):

            deployment_status = "SUCCESS"

        elif workflow_status == "completed":

            deployment_status = "FAILED"


        return {

            "status": "SUCCESS",

            "workflow":
                run.get("name"),

            "workflow_status":
                workflow_status,

            "conclusion":
                conclusion,

            "run_id":
                run.get("id"),

            "run_number":
                run.get("run_number"),

            "branch":
                run.get("head_branch"),

            "html_url":
                run.get("html_url"),

            "created_at":
                run.get("created_at"),

            "updated_at":
                run.get("updated_at"),

            "repository":
                f"{GITHUB_OWNER}/{GITHUB_REPO}"
        }

    except requests.exceptions.Timeout:

        return {

            "status": "ERROR",

            "message":
                "GitHub API request timed out"
        }

    except requests.exceptions.RequestException as error:

        return {

            "status": "ERROR",

            "message":
                str(error)
        }

# =========================================================
# GITHUB PIPELINE STEP STATUS
# =========================================================

@app.get("/api/github-pipeline")
def get_github_pipeline(run_id: int = None):

    repo = (
        "vasanthreddy9401-blip/"
        "INTERFACE-OF-LOGIN-PAGE"
    )

    headers = github_headers()

    try:

        # =================================================
        # GET LATEST WORKFLOW RUN
        # =================================================

        if run_id is None:

            runs_url = (
                f"https://api.github.com/repos/"
                f"{repo}/actions/workflows/"
                f"{GITHUB_WORKFLOW}/runs"
            )

            runs_response = requests.get(
                runs_url,
                headers=headers,
                params={
                    "per_page": 1
                },
                timeout=10
            )

            if runs_response.status_code != 200:

                return {
                    "status": "ERROR",
                    "github_status_code":
                        runs_response.status_code,
                    "message":
                        runs_response.text
                }

            runs_data = runs_response.json()

            workflow_runs = runs_data.get(
                "workflow_runs",
                []
            )

            if not workflow_runs:

                return {
                    "status": "UNKNOWN",
                    "message":
                        "No workflow runs found"
                }

            run_id = workflow_runs[0].get("id")

        # =================================================
        # GET WORKFLOW RUN INFORMATION
        # =================================================

        run_url = (
            f"https://api.github.com/repos/"
            f"{repo}/actions/runs/"
            f"{run_id}"
        )

        run_response = requests.get(
            run_url,
            headers=headers,
            timeout=10
        )

        if run_response.status_code != 200:

            return {
                "status": "ERROR",
                "github_status_code":
                    run_response.status_code,
                "message":
                    run_response.text
            }

        run_data = run_response.json()

        workflow_status = run_data.get(
            "status"
        )

        conclusion = run_data.get(
            "conclusion"
        )

        # =================================================
        # DEFAULT PIPELINE
        # =================================================

        pipeline = {

            "code": "pending",

            "build": "pending",

            "test": "pending",

            "deploy": "pending",

            "running": "pending"
        }

        # =================================================
        # GET JOBS
        # =================================================

        jobs_url = (
            f"https://api.github.com/repos/"
            f"{repo}/actions/runs/"
            f"{run_id}/jobs"
        )

        jobs_response = requests.get(
            jobs_url,
            headers=headers,
            params={
                "per_page": 100
            },
            timeout=10
        )

        if jobs_response.status_code != 200:

            return {
                "status": "ERROR",
                "github_status_code":
                    jobs_response.status_code,
                "message":
                    jobs_response.text
            }

        jobs_data = jobs_response.json()

        jobs = jobs_data.get(
            "jobs",
            []
        )

        # =================================================
        # STEP STATUS CONVERTER
        # =================================================

        def get_step_status(step):

            status = step.get("status")
            conclusion = step.get("conclusion")

            # Currently running
            if status == "in_progress":
                return "in_progress"

            # Successfully completed
            if (
                status == "completed"
                and conclusion == "success"
            ):
                return "success"

            # Failed / cancelled / skipped
            if (
                status == "completed"
                and conclusion not in [
                    None,
                    "success"
                ]
            ):
                return "failure"

            # Not started
            return "pending"

        # =================================================
        # READ GITHUB STEPS
        # =================================================

        for job in jobs:

            steps = job.get(
                "steps",
                []
            )

            for step in steps:

                step_name = (
                    step.get("name", "")
                    .strip()
                    .lower()
                )

                step_status = get_step_status(
                    step
                )

                # =========================================
                # CODE
                # =========================================

                if (
                    "checkout" in step_name
                    or step_name == "code"
                ):

                    pipeline["code"] = step_status

                # =========================================
                # BUILD
                # =========================================

                elif "build" in step_name:

                    pipeline["build"] = step_status

                # =========================================
                # TEST
                # =========================================

                elif "test" in step_name:

                    pipeline["test"] = step_status

                # =========================================
                # DEPLOY
                # =========================================

                elif "deploy" in step_name:

                    pipeline["deploy"] = step_status

        # =================================================
        # WORKFLOW QUEUED
        # =================================================

        if workflow_status in [
            "queued",
            "requested",
            "waiting"
        ]:

            pipeline = {

                "code": "pending",

                "build": "pending",

                "test": "pending",

                "deploy": "pending",

                "running": "pending"
            }

        # =================================================
        # RUNNING WORKFLOW
        # =================================================

        elif workflow_status == "in_progress":

            # ---------------------------------------------
            # RUNNING STAGE IS NOT YELLOW YET
            #
            # It represents the application after
            # deployment has completed.
            # ---------------------------------------------

            pipeline["running"] = "pending"

        # =================================================
        # COMPLETED WORKFLOW
        # =================================================

        elif workflow_status == "completed":

            # ---------------------------------------------
            # SUCCESS
            # ---------------------------------------------

            if conclusion == "success":

                pipeline["code"] = "success"
                pipeline["build"] = "success"
                pipeline["test"] = "success"
                pipeline["deploy"] = "success"
                pipeline["running"] = "success"

            # ---------------------------------------------
            # FAILED
            # ---------------------------------------------

            else:

                # If a specific stage already failed,
                # preserve that stage.
                #
                # Otherwise identify the first incomplete
                # stage as failed.

                if pipeline["code"] != "success":

                    pipeline["code"] = "failure"

                elif pipeline["build"] != "success":

                    pipeline["build"] = "failure"

                elif pipeline["test"] != "success":

                    pipeline["test"] = "failure"

                elif pipeline["deploy"] != "success":

                    pipeline["deploy"] = "failure"

                pipeline["running"] = "pending"

        # =================================================
        # SAFETY: ONLY ONE ACTIVE STAGE
        # =================================================

        stage_order = [
            "code",
            "build",
            "test",
            "deploy"
        ]

        active_found = False

        for stage_name in stage_order:

            stage_status = pipeline[stage_name]

            if stage_status == "in_progress":

                active_found = True

                # Every stage after the current stage
                # must remain pending.

                current_index = (
                    stage_order.index(
                        stage_name
                    )
                )

                for later_stage in stage_order[
                    current_index + 1:
                ]:

                    pipeline[later_stage] = (
                        "pending"
                    )

                break

        # =================================================
        # RETURN PIPELINE
        # =================================================

        return {

            "status": "SUCCESS",

            "run_id":
                run_id,

            "workflow_status":
                workflow_status,

            "conclusion":
                conclusion,

            "pipeline":
                pipeline,

            "github_url":
                f"https://github.com/"
                f"{repo}/actions/runs/"
                f"{run_id}"
        }

    except requests.exceptions.RequestException as error:

        print(
            "GitHub pipeline request error:",
            str(error)
        )

        return {

            "status": "ERROR",

            "message":
                str(error)
        }
# =========================================================
# SYNC LATEST GITHUB RUN INTO DATABASE
# =========================================================

def sync_github_deployment_history(
    environment="DEVELOPMENT"
):

    url = github_runs_url()

    headers = github_headers()

    try:

        response = requests.get(
            url,
            headers=headers,
            params={
                "per_page": 10
            },
            timeout=10
        )

        if response.status_code != 200:
            return None

        data = response.json()

        workflow_runs = data.get(
            "workflow_runs",
            []
        )

        if not workflow_runs:
            return None


        for run in workflow_runs:

            run_id = run.get("id")

            connection = get_connection()

            cursor = connection.cursor()


            # ---------------------------------------------
            # CHECK IF RUN ALREADY EXISTS
            # ---------------------------------------------

            cursor.execute(
                """
                SELECT id
                FROM deployments
                WHERE run_id = ?
                """,
                (run_id,)
            )

            existing = cursor.fetchone()


            workflow_status = run.get("status")

            conclusion = run.get("conclusion")


            # ---------------------------------------------
            # SET DEPLOYMENT STATUS
            # ---------------------------------------------

            if (
                workflow_status == "completed"
                and conclusion == "success"
            ):

                history_status = "SUCCESS"

            elif workflow_status == "completed":

                history_status = "FAILED"

            else:

                history_status = "RUNNING"


            message = (
                f"GitHub Actions workflow "
                f"{workflow_status}"
            )


            # ---------------------------------------------
            # UPDATE EXISTING RUN
            # ---------------------------------------------

            if existing:

                cursor.execute(
                    """
                    UPDATE deployments
                    SET
                        status = ?,
                        workflow_status = ?,
                        conclusion = ?,
                        updated_at = ?,
                        message = ?
                    WHERE run_id = ?
                    """,
                    (
                        history_status,
                        workflow_status,
                        conclusion,
                        run.get("updated_at"),
                        message,
                        run_id
                    )
                )


            # ---------------------------------------------
            # INSERT NEW RUN
            # ---------------------------------------------

            else:

                run_number = run.get(
                    "run_number"
                )

                version = (
                    f"GitHub Run {run_number}"
                )


                cursor.execute(
                    """
                    INSERT INTO deployments
                    (
                        version,
                        status,
                        environment,
                        message,
                        repository,
                        run_id,
                        run_number,
                        workflow,
                        workflow_status,
                        conclusion,
                        branch,
                        html_url,
                        created_at,
                        updated_at
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        version,
                        history_status,
                        environment,
                        message,
                        f"{GITHUB_OWNER}/{GITHUB_REPO}",
                        run_id,
                        run_number,
                        run.get("name"),
                        workflow_status,
                        conclusion,
                        run.get("head_branch"),
                        run.get("html_url"),
                        run.get("created_at"),
                        run.get("updated_at")
                    )
                )


            connection.commit()

            connection.close()


        return workflow_runs


    except requests.exceptions.RequestException:

        return None
# =========================================================
# DEPLOYMENT HISTORY
# =========================================================

@app.get("/api/history")
def get_deployment_history():

    # Synchronize latest 10 GitHub workflow runs
    sync_github_deployment_history(
        deployment_environment
    )

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute(
        """
        SELECT *
        FROM deployments
        ORDER BY id DESC
        """
    )

    rows = cursor.fetchall()

    connection.close()

    deployments = []

    for row in rows:

        deployments.append(
            dict(row)
        )

    return {
        "deployments": deployments
    }


# =========================================================
# SINGLE DEPLOYMENT
# =========================================================

@app.get("/api/deployments/{deployment_id}")
def get_deployment(
    deployment_id: int
):

    connection = get_connection()

    cursor = connection.cursor()

    cursor.execute(
        """
        SELECT *
        FROM deployments
        WHERE id = ?
        """,
        (deployment_id,)
    )

    row = cursor.fetchone()

    connection.close()

    if not row:

        return {

            "status": "ERROR",

            "message":
                "Deployment not found"
        }

    return {
        "status": "SUCCESS",
        "deployment":
            dict(row)
    }


# =========================================================
# DEPLOYMENT PIPELINE
# =========================================================

@app.post("/api/pipeline")
def run_pipeline(
    request: DeploymentRequest
):

    environment = request.environment.upper()

    return {

        "repository":
            str(request.github_url),

        "environment":
            environment,

        "pipeline": [

            {
                "stage": "CODE",

                "status": "SUCCESS",

                "message":
                    "Repository validated"
            },

            {
                "stage": "BUILD",

                "status": "SUCCESS",

                "message":
                    "Build completed successfully"
            },

            {
                "stage": "TEST",

                "status": "SUCCESS",

                "message":
                    "Tests passed"
            },

            {
                "stage": "DEPLOY",

                "status": "SUCCESS",

                "message":
                    "Deployment triggered"
            },

            {
                "stage": "RUNNING",

                "status": "RUNNING",

                "message":
                    "Waiting for GitHub Actions"
            }

        ]
    }


# =========================================================
# OLD DEPLOY ENDPOINT
# =========================================================

@app.post("/api/deploy")
def start_deployment(
    request: DeploymentRequest
):

    global deployment_environment
    global deployment_status

    environment = request.environment.upper()

    if environment not in [
        "DEVELOPMENT",
        "TESTING",
        "PRODUCTION"
    ]:
        environment = "DEVELOPMENT"

    deployment_environment = environment

    # Trigger real GitHub deployment
    result = trigger_github_deployment(
        request
    )

    if result.get("status") != "SUCCESS":

        deployment_status = "FAILED"

        return result

    deployment_status = "RUNNING"

    return {
        "status": "SUCCESS",
        "message": "Deployment started",
        "environment": environment,
        "github": result
    }
# =========================================================
# RUN SERVER
# =========================================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        app,
        host="127.0.0.1",
        port=8000,
        reload=True
    )