// =========================================================
// DEVOPS DEPLOYMENT AUTOMATION PLATFORM
// FRONTEND SCRIPT
// =========================================================

const API_BASE_URL = "https://devops-backend-d7ie.onrender.com";


// =========================================================
// DOM ELEMENTS
// =========================================================

const statusButton =
    document.getElementById("statusButton");

const statusMessage =
    document.getElementById("statusMessage");

const deployButton =
    document.getElementById("deployButton");

const environmentSelect =
    document.getElementById("environment");

const productionWarning =
    document.getElementById("productionWarning");

const confirmProduction =
    document.getElementById("confirmProduction");

const cancelProduction =
    document.getElementById("cancelProduction");


// =========================================================
// STATE
// =========================================================

let productionConfirmed = false;

let liveTrackingInterval = null;

let isTracking = false;

let previousRunId = null;

let trackingRunStarted = false;


// =========================================================
// PIPELINE ELEMENTS
// =========================================================

const pipelineStageIds = [
    "stageCode",
    "stageBuild",
    "stageTest",
    "stageDeploy",
    "stageRunning"
];

const pipelineLineIds = [
    "line1",
    "line2",
    "line3",
    "line4"
];


// =========================================================
// UPDATE GITHUB STATUS CARD
// =========================================================

function updateGitHubStatusCard(data) {

    const statusElement =
        document.getElementById(
            "deployment-status"
        );

    const statusBadge =
        document.getElementById(
            "githubStatusBadge"
        );

    const workflowElement =
        document.getElementById(
            "githubWorkflow"
        );

    const githubStatusElement =
        document.getElementById(
            "githubStatus"
        );

    const conclusionElement =
        document.getElementById(
            "githubConclusion"
        );

        const runIdElement =
    document.getElementById(
        "githubRunId"
    );

const runLinkElement =
    document.getElementById(
        "githubRunLink"
    );

    const environmentElement =
    document.getElementById(
        "environmentStatus"
    );

const versionElement =
    document.getElementById(
        "versionStatus"
    );

    const environment =
    data?.environment || "DEVELOPMENT";

const version =
    data?.version || "1.0.0";

    const apiStatus =
        data?.status || "ERROR";

    const workflow =
        data?.workflow || "Unknown";

    const workflowStatus =
        data?.workflow_status || "unknown";

    const conclusion =
        data?.conclusion || "-";
        const runId =
    data?.run_id || "-";

const htmlUrl =
    data?.html_url || "";


    // -----------------------------------------------------
    // TEXT
    // -----------------------------------------------------
    if (environmentElement) {
    environmentElement.textContent =
        environment;
}

if (versionElement) {
    versionElement.textContent =
        version;
}
    if (workflowElement) {

        workflowElement.textContent =
            `Workflow: ${workflow}`;
    }


    if (githubStatusElement) {

        githubStatusElement.textContent =
            `Status: ${workflowStatus}`;
    }


    if (conclusionElement) {

        conclusionElement.textContent =
            `Conclusion: ${conclusion}`;
    }


    // -----------------------------------------------------
// GITHUB RUN ID
// -----------------------------------------------------

if (runIdElement) {

    runIdElement.textContent =
        runId;
}


// -----------------------------------------------------
// GITHUB RUN LINK
// -----------------------------------------------------

if (runLinkElement) {

    if (htmlUrl) {

        runLinkElement.href =
            htmlUrl;

        runLinkElement.textContent =
            "Open GitHub Actions →";

        runLinkElement.style.pointerEvents =
            "auto";

        runLinkElement.style.opacity =
            "1";

    } else {

        runLinkElement.href =
            "#";

        runLinkElement.textContent =
            "GitHub Run Unavailable";

        runLinkElement.style.pointerEvents =
            "none";

        runLinkElement.style.opacity =
            "0.5";
    }
}
    // -----------------------------------------------------
    // RESET
    // -----------------------------------------------------

    if (statusElement) {

        statusElement.classList.remove(
            "success",
            "running",
            "failed"
        );
    }


    if (statusBadge) {

        statusBadge.className =
            "status-badge";
    }


    // =====================================================
    // API ERROR
    // =====================================================

    if (apiStatus !== "SUCCESS") {

        if (statusElement) {

            statusElement.textContent =
                "● ERROR";

            statusElement.classList.add(
                "failed"
            );
        }


        if (statusBadge) {

            statusBadge.textContent =
                "⚪ ERROR";

            statusBadge.classList.add(
                "unknown"
            );
        }


        if (statusMessage) {

            statusMessage.textContent =
                "❌ Unable to retrieve GitHub Actions status.";
        }

        return;
    }


    // =====================================================
    // SUCCESS
    // =====================================================

    if (
        workflowStatus === "completed" &&
        conclusion === "success"
    ) {

        if (statusElement) {

            statusElement.textContent =
                "● SUCCESS";

            statusElement.classList.add(
                "success"
            );
        }


        if (statusBadge) {

            statusBadge.textContent =
                "🟢 SUCCESS";

            statusBadge.classList.add(
                "success"
            );
        }


        if (statusMessage) {

            statusMessage.textContent =
                "🟢 GitHub Actions deployment completed successfully.";
        }

        return;
    }


    // =====================================================
    // RUNNING
    // =====================================================

    if (
        workflowStatus === "queued" ||
        workflowStatus === "requested" ||
        workflowStatus === "waiting" ||
        workflowStatus === "in_progress"
    ) {

        if (statusElement) {

            statusElement.textContent =
                "● RUNNING";

            statusElement.classList.add(
                "running"
            );
        }


        if (statusBadge) {

            statusBadge.textContent =
                "🟡 IN PROGRESS";

            statusBadge.classList.add(
                "in-progress"
            );
        }


        if (statusMessage) {

            statusMessage.textContent =
                "🟡 GitHub Actions deployment is running...";
        }

        return;
    }


    // =====================================================
    // FAILED / CANCELLED
    // =====================================================

    if (
        workflowStatus === "completed"
    ) {

        if (statusElement) {

            statusElement.textContent =
                "● FAILED";

            statusElement.classList.add(
                "failed"
            );
        }


        if (statusBadge) {

            statusBadge.textContent =
                "🔴 FAILED";

            statusBadge.classList.add(
                "failed"
            );
        }


        if (statusMessage) {

            statusMessage.textContent =
                `🔴 GitHub Actions finished with conclusion: ${conclusion}`;
        }

        return;
    }


    // =====================================================
    // UNKNOWN
    // =====================================================

    if (statusElement) {

        statusElement.textContent =
            "● UNKNOWN";

        statusElement.classList.add(
            "failed"
        );
    }


    if (statusBadge) {

        statusBadge.textContent =
            "⚪ UNKNOWN";

        statusBadge.classList.add(
            "unknown"
        );
    }
}

// =========================================================
// UPDATE PIPELINE STAGE
// =========================================================

function updatePipelineStage(stageId, status) {

    const stage = document.getElementById(stageId);

    if (!stage) {
        return;
    }

    const icon = stage.querySelector(".stage-icon");

    // Normalize status
    status = String(status || "pending")
        .toLowerCase()
        .trim();

    // Remove all previous states
    const states = [
        "pipeline-pending",
        "pipeline-running",
        "pipeline-success",
        "pipeline-failed"
    ];

    stage.classList.remove(...states);

    if (icon) {
        icon.classList.remove(...states);
    }

    // SUCCESS
    if (
        status === "success" ||
        status === "completed"
    ) {

        stage.classList.add("pipeline-success");

        if (icon) {
            icon.classList.add("pipeline-success");
        }

        return;
    }

    // RUNNING
    if (
        status === "in_progress" ||
        status === "queued" ||
        status === "waiting" ||
        status === "requested" ||
        status === "running"
    ) {

        stage.classList.add("pipeline-running");

        if (icon) {
            icon.classList.add("pipeline-running");
        }

        return;
    }

    // FAILED
    if (
        status === "failure" ||
        status === "failed" ||
        status === "cancelled"
    ) {

        stage.classList.add("pipeline-failed");

        if (icon) {
            icon.classList.add("pipeline-failed");
        }

        return;
    }

    // PENDING
    stage.classList.add("pipeline-pending");

    if (icon) {
        icon.classList.add("pipeline-pending");
    }
}

// =========================================================
// UPDATE PIPELINE LINES
// =========================================================

function updatePipelineLines(pipeline) {

    const stages = [
        pipeline.code,
        pipeline.build,
        pipeline.test,
        pipeline.deploy,
        pipeline.running
    ];

    pipelineLineIds.forEach(
        (lineId, index) => {

            const line =
                document.getElementById(lineId);

            if (!line) {
                return;
            }

            // -------------------------------------------------
            // REMOVE OLD LINE STATES
            // -------------------------------------------------

            line.classList.remove(
                "pipeline-line-success",
                "pipeline-line-running",
                "pipeline-line-failed",
                "active",
                "completed"
            );


            const current =
                stages[index];

            const next =
                stages[index + 1];


            // -------------------------------------------------
            // FAILED
            // -------------------------------------------------

            if (
                current === "failure" ||
                current === "failed" ||
                current === "cancelled" ||
                current === "timed_out" ||

                next === "failure" ||
                next === "failed" ||
                next === "cancelled" ||
                next === "timed_out"
            ) {

                line.classList.add(
                    "pipeline-line-failed"
                );

                return;
            }


            // -------------------------------------------------
            // RUNNING
            // -------------------------------------------------

            if (
                current === "in_progress" ||
                current === "queued" ||
                current === "waiting" ||
                current === "requested" ||

                next === "in_progress" ||
                next === "queued" ||
                next === "waiting" ||
                next === "requested"
            ) {

                line.classList.add(
                    "pipeline-line-running"
                );

                return;
            }


            // -------------------------------------------------
            // SUCCESS
            // -------------------------------------------------

            if (
                current === "success" &&
                next === "success"
            ) {

                line.classList.add(
                    "pipeline-line-success"
                );

                return;
            }
        }
    );
}


// =========================================================
// UPDATE COMPLETE PIPELINE
// =========================================================

// =========================================================
// UPDATE COMPLETE PIPELINE
// =========================================================

function updatePipelineFromGitHub(data) {

    const pipeline = data?.pipeline;

    if (!pipeline) {

        console.log(
            "No pipeline information available."
        );

        return;
    }

    console.log(
        "Updating pipeline:",
        pipeline
    );

    // -----------------------------------------------------
    // GET PIPELINE STATES
    // -----------------------------------------------------

    let codeStatus =
        pipeline.code || "pending";

    let buildStatus =
        pipeline.build || "pending";

    let testStatus =
        pipeline.test || "pending";

    let deployStatus =
        pipeline.deploy || "pending";

    let runningStatus =
        pipeline.running || "pending";


    // -----------------------------------------------------
    // DETERMINE RUNNING STAGE
    // -----------------------------------------------------

    /*
       If the previous pipeline stages have all completed
       successfully, the Running stage becomes successful.

       This prevents the Running stage from remaining
       yellow/pending after deployment finishes.
    */

    if (
        codeStatus === "success" &&
        buildStatus === "success" &&
        testStatus === "success" &&
        deployStatus === "success"
    ) {

        runningStatus = "success";
    }


    // -----------------------------------------------------
    // UPDATE STAGES
    // -----------------------------------------------------

    updatePipelineStage(
        "stageCode",
        codeStatus
    );

    updatePipelineStage(
        "stageBuild",
        buildStatus
    );

    updatePipelineStage(
        "stageTest",
        testStatus
    );

    updatePipelineStage(
        "stageDeploy",
        deployStatus
    );

    updatePipelineStage(
        "stageRunning",
        runningStatus
    );


    // -----------------------------------------------------
    // UPDATE LINES
    // -----------------------------------------------------

    updatePipelineLines({

        code: codeStatus,

        build: buildStatus,

        test: testStatus,

        deploy: deployStatus,

        running: runningStatus
    });


    // -----------------------------------------------------
    // UPDATE MESSAGE
    // -----------------------------------------------------

    updatePipelineMessage({

        code: codeStatus,

        build: buildStatus,

        test: testStatus,

        deploy: deployStatus,

        running: runningStatus
    });
}


// =========================================================
// PIPELINE MESSAGE
// =========================================================

// =========================================================
// PIPELINE MESSAGE
// =========================================================

function updatePipelineMessage(pipeline) {

    if (!statusMessage) {
        return;
    }


    // -----------------------------------------------------
    // SUCCESS
    // -----------------------------------------------------

    if (
        pipeline.code === "success" &&
        pipeline.build === "success" &&
        pipeline.test === "success" &&
        pipeline.deploy === "success"
    ) {

        statusMessage.textContent =
            "🟢 Deployment completed successfully.";

        return;
    }


    // -----------------------------------------------------
    // FAILED
    // -----------------------------------------------------

    if (
        pipeline.code === "failure" ||
        pipeline.build === "failure" ||
        pipeline.test === "failure" ||
        pipeline.deploy === "failure" ||
        pipeline.code === "cancelled" ||
        pipeline.build === "cancelled" ||
        pipeline.test === "cancelled" ||
        pipeline.deploy === "cancelled"
    ) {

        statusMessage.textContent =
            "🔴 Deployment failed.";

        return;
    }


    // -----------------------------------------------------
    // DEPLOY
    // -----------------------------------------------------

    if (
        pipeline.deploy === "in_progress"
    ) {

        statusMessage.textContent =
            "🚀 Deploying application...";

        return;
    }


    // -----------------------------------------------------
    // TEST
    // -----------------------------------------------------

    if (
        pipeline.test === "in_progress"
    ) {

        statusMessage.textContent =
            "🧪 Running tests...";

        return;
    }


    // -----------------------------------------------------
    // BUILD
    // -----------------------------------------------------

    if (
        pipeline.build === "in_progress"
    ) {

        statusMessage.textContent =
            "🔨 Building application...";

        return;
    }


    // -----------------------------------------------------
    // CODE
    // -----------------------------------------------------

    if (
        pipeline.code === "in_progress"
    ) {

        statusMessage.textContent =
            "💻 Processing code...";

        return;
    }


    // -----------------------------------------------------
    // QUEUED
    // -----------------------------------------------------

    if (
        pipeline.code === "queued" ||
        pipeline.build === "queued" ||
        pipeline.test === "queued" ||
        pipeline.deploy === "queued"
    ) {

        statusMessage.textContent =
            "🟡 GitHub Actions is queued...";

        return;
    }


    // -----------------------------------------------------
    // DEFAULT
    // -----------------------------------------------------

    statusMessage.textContent =
        "🟡 GitHub Actions deployment in progress...";
}


// =========================================================
// CHECK PIPELINE STATUS
// =========================================================

async function checkPipelineStatus(
    runId = null
) {

    try {

        let url =
            `${API_BASE_URL}/api/github-pipeline`;


        if (runId) {

            url +=
                `?run_id=${encodeURIComponent(runId)}`;
        }


        console.log(
            "Checking pipeline:",
            runId || "latest"
        );


        const response =
            await fetch(url);


        if (!response.ok) {

            throw new Error(
                `Pipeline API error: ${response.status}`
            );
        }


        const data =
            await response.json();


        console.log(
            "Live Pipeline:",
            data
        );


        if (
            data.status !== "SUCCESS"
        ) {

            console.warn(
                "Pipeline API returned non-success status."
            );

            return null;
        }


        updatePipelineFromGitHub(
            data
        );


        return data;

    } catch (error) {

        console.error(
            "Pipeline status error:",
            error
        );

        return null;
    }
}


// =========================================================
// CHECK GITHUB DEPLOYMENT STATUS
// =========================================================

async function checkDeploymentStatus() {

    try {

        const response =
            await fetch(
                `${API_BASE_URL}/api/github-status`
            );


        if (!response.ok) {

            throw new Error(
                `HTTP ${response.status}`
            );
        }


        const data =
            await response.json();


        console.log(
            "GitHub Status:",
            data
        );


        updateGitHubStatusCard(
            data
        );


        if (data.run_id) {

            await checkPipelineStatus(
                data.run_id
            );
        }

    } catch (error) {

        console.error(
            "DEPLOYMENT STATUS ERROR:",
            error
        );


        updateGitHubStatusCard({

            status: "ERROR",

            workflow: "Unknown",

            workflow_status: "unknown",

            conclusion: null
        });
    }
}


// =========================================================
// STATUS BUTTON
// =========================================================

if (statusButton) {

    statusButton.addEventListener(
        "click",
        checkDeploymentStatus
    );
}


// =========================================================
// ENVIRONMENT CONTROL
// =========================================================

if (environmentSelect) {

    environmentSelect.addEventListener(
        "change",
        () => {

            if (
                environmentSelect.value ===
                "PRODUCTION"
            ) {

                if (productionWarning) {

                    productionWarning.style.display =
                        "block";
                }


                productionConfirmed =
                    false;

            } else {

                if (productionWarning) {

                    productionWarning.style.display =
                        "none";
                }


                productionConfirmed =
                    false;
            }
        }
    );
}


// =========================================================
// CONFIRM PRODUCTION
// =========================================================

if (confirmProduction) {

    confirmProduction.addEventListener(
        "click",
        () => {

            productionConfirmed =
                true;


            if (productionWarning) {

                productionWarning.style.display =
                    "none";
            }


            if (statusMessage) {

                statusMessage.textContent =
                    "Production deployment confirmed.";
            }
        }
    );
}


// =========================================================
// CANCEL PRODUCTION
// =========================================================

if (cancelProduction) {

    cancelProduction.addEventListener(
        "click",
        () => {

            productionConfirmed =
                false;


            if (environmentSelect) {

                environmentSelect.value =
                    "DEVELOPMENT";
            }


            if (productionWarning) {

                productionWarning.style.display =
                    "none";
            }


            if (statusMessage) {

                statusMessage.textContent =
                    "Production deployment cancelled.";
            }
        }
    );
}


// =========================================================
// LOAD DEPLOYMENT LOGS
// =========================================================

async function loadDeploymentLogs() {

    try {

        const response =
            await fetch(
                `${API_BASE_URL}/api/logs`
            );


        if (!response.ok) {

            throw new Error(
                "Unable to fetch logs"
            );
        }


        const data =
            await response.json();


        const logsContainer =
            document.querySelector(
                ".logs-card"
            );


        if (!logsContainer) {
            return;
        }


        logsContainer.innerHTML =
            "<h2>Deployment Logs</h2>";


        const logs =
            data.logs || [];


        logs.forEach(
            log => {

                const logElement =
                    document.createElement(
                        "div"
                    );


                logElement.classList.add(
                    "log"
                );


                logElement.innerHTML = `

                    <span class="log-time">
                        ${log.time || ""}
                    </span>

                    <span class="log-success">
                        [${log.status || "INFO"}]
                    </span>

                    <span>
                        ${log.message || ""}
                    </span>

                `;


                logsContainer.appendChild(
                    logElement
                );
            }
        );

    } catch (error) {

        console.error(
            "Error loading deployment logs:",
            error
        );
    }
}


// =========================================================
// FORMAT DEPLOYMENT DATE
// =========================================================

function formatDeploymentDate(
    dateString
) {

    if (!dateString) {
        return "-";
    }


    const date =
        new Date(dateString);


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return dateString;
    }


    return date.toLocaleString();
}


// =========================================================
// LOAD DEPLOYMENT HISTORY
// =========================================================

async function loadDeploymentHistory() {

    const historyContainer =
        document.getElementById(
            "deploymentHistory"
        );


    if (!historyContainer) {
        return;
    }


    try {

        const response =
            await fetch(
                `${API_BASE_URL}/api/history`
            );


        if (!response.ok) {

            throw new Error(
                `HTTP ${response.status}`
            );
        }


        const data =
            await response.json();


        console.log(
            "Deployment History:",
            data
        );


        historyContainer.innerHTML =
            "";


        const deployments =
            data.deployments || [];


        if (
            deployments.length === 0
        ) {

            historyContainer.innerHTML =
                "<p>No deployments found.</p>";

            return;
        }


        deployments.forEach(
            deployment => {

                const item =
                    document.createElement(
                        "div"
                    );


                item.className =
                    "deployment-history-item";


                // -------------------------------------------------
                // STATUS
                // -------------------------------------------------

                let statusClass =
                    "history-running";

                let statusIcon =
                    "🟡";

                let statusText =
                    deployment.status ||
                    "RUNNING";


                if (
                    deployment.conclusion ===
                    "success"
                ) {

                    statusClass =
                        "history-success";

                    statusIcon =
                        "🟢";

                    statusText =
                        "SUCCESS";

                } else if (
                    deployment.conclusion ===
                    "failure"
                ) {

                    statusClass =
                        "history-failed";

                    statusIcon =
                        "🔴";

                    statusText =
                        "FAILED";

                } else if (
                    deployment.conclusion ===
                    "cancelled"
                ) {

                    statusClass =
                        "history-failed";

                    statusIcon =
                        "⚪";

                    statusText =
                        "CANCELLED";

                } else if (
                    deployment.workflow_status ===
                    "in_progress"
                ) {

                    statusClass =
                        "history-running";

                    statusIcon =
                        "🟡";

                    statusText =
                        "RUNNING";
                }


                // -------------------------------------------------
                // HTML
                // -------------------------------------------------

                item.innerHTML = `

                    <div class="history-main">

                        <div class="history-title">

                            <strong>
                                #${deployment.run_number || "-"}
                            </strong>

                            <span>
                                ${deployment.environment || "DEVELOPMENT"}
                            </span>

                            <span class="${statusClass}">
                                ${statusIcon}
                                ${statusText}
                            </span>

                        </div>


                        <div class="history-details">

                            <p>
                                <strong>Workflow:</strong>
                                ${deployment.workflow || "-"}
                            </p>

                            <p>
                                <strong>Branch:</strong>
                                ${deployment.branch || "-"}
                            </p>

                            <p>
                                <strong>Status:</strong>
                                ${deployment.workflow_status || "-"}
                            </p>

                            <p>
                                <strong>Conclusion:</strong>
                                ${deployment.conclusion || "-"}
                            </p>

                        </div>


                        <div class="history-footer">

                            <span>
                                Version:
                                ${deployment.version || "-"}
                            </span>

                            <span>
                                ${formatDeploymentDate(
                                    deployment.updated_at ||
                                    deployment.created_at
                                )}
                            </span>

                        </div>


                        ${
                            deployment.html_url
                                ? `
                                    <a
                                        href="${deployment.html_url}"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="github-run-button"
                                    >
                                        View GitHub Run →
                                    </a>
                                  `
                                : ""
                        }

                    </div>
                `;


                historyContainer.appendChild(
                    item
                );
            }
        );

    } catch (error) {

        console.error(
            "Deployment history error:",
            error
        );


        historyContainer.innerHTML = `

            <p class="history-error">
                ❌ Unable to load deployment history.
            </p>

        `;
    }
}


// =========================================================
// RESET PIPELINE
// =========================================================

function resetPipeline() {

    pipelineStageIds.forEach(
        stageId => {

            const stage =
                document.getElementById(
                    stageId
                );


            if (!stage) {
                return;
            }


            stage.classList.remove(
                "pipeline-pending",
                "pipeline-running",
                "pipeline-success",
                "pipeline-failed",
                "active",
                "completed",
                "failed",
                "running",
                "success"
            );


            stage.classList.add(
                "pipeline-pending"
            );


            const icon =
                stage.querySelector(
                    ".stage-icon"
                );


            if (icon) {

                icon.classList.remove(
                    "pipeline-running",
                    "pipeline-success",
                    "pipeline-failed",
                    "active",
                    "completed",
                    "failed",
                    "running",
                    "success"
                );
            }
        }
    );


    pipelineLineIds.forEach(
        lineId => {

            const line =
                document.getElementById(
                    lineId
                );


            if (!line) {
                return;
            }


            line.classList.remove(
                "pipeline-line-success",
                "pipeline-line-running",
                "pipeline-line-failed",
                "active",
                "completed"
            );
        }
    );
}


// =========================================================
// LIVE DEPLOYMENT TRACKING
// =========================================================

async function trackDeploymentLive() {

    // -----------------------------------------------------
    // STOP OLD TRACKER
    // -----------------------------------------------------

    if (liveTrackingInterval) {

        clearInterval(
            liveTrackingInterval
        );

        liveTrackingInterval =
            null;
    }


    isTracking =
        true;

    trackingRunStarted =
        false;


    // -----------------------------------------------------
    // CHECK LIVE STATUS
    // -----------------------------------------------------

    async function checkLiveStatus() {

        try {

            const response =
                await fetch(
                    `${API_BASE_URL}/api/github-status`
                );


            if (!response.ok) {

                throw new Error(
                    `HTTP ${response.status}`
                );
            }


            const data =
                await response.json();


            console.log(
                "Live GitHub Status:",
                data
            );


            const currentRunId =
                data.run_id;


            // =================================================
            // WAIT FOR NEW RUN
            // =================================================

            if (
                previousRunId !== null &&
                currentRunId === previousRunId
            ) {

                console.log(
                    "Waiting for new GitHub run...",
                    currentRunId
                );


                if (statusMessage) {

                    statusMessage.textContent =
                        "🟡 Waiting for GitHub Actions to start...";
                }


                return;
            }


            // =================================================
            // NEW RUN DETECTED
            // =================================================

            if (
                currentRunId &&
                currentRunId !== previousRunId
            ) {

                trackingRunStarted =
                    true;


                console.log(
                    "NEW GitHub Actions run detected:",
                    currentRunId
                );
            }


            // =================================================
            // UPDATE GITHUB STATUS
            // =================================================

            updateGitHubStatusCard(
                data
            );


            // =================================================
            // UPDATE PIPELINE
            // =================================================

            if (currentRunId) {

                await checkPipelineStatus(
                    currentRunId
                );
            }


            // =================================================
            // WORKFLOW COMPLETED
            // =================================================

            if (
                trackingRunStarted &&
                data.workflow_status ===
                    "completed"
            ) {

                console.log(
                    "Tracked workflow completed:",
                    currentRunId
                );


                // Get final pipeline state one last time
                if (currentRunId) {

                    await checkPipelineStatus(
                        currentRunId
                    );
                }


                stopLiveTracking();


                if (statusMessage) {

                    if (
                        data.conclusion ===
                        "success"
                    ) {

                        statusMessage.textContent =
                            "🟢 Deployment completed successfully.";

                    } else {

                        statusMessage.textContent =
                            "🔴 Deployment failed.";
                    }
                }
            }

        } catch (error) {

            console.error(
                "Live tracking error:",
                error
            );
        }
    }


    // -----------------------------------------------------
    // FIRST CHECK
    // -----------------------------------------------------

    await checkLiveStatus();


    // -----------------------------------------------------
    // CONTINUE EVERY 2 SECONDS
    // -----------------------------------------------------

    if (isTracking) {

        liveTrackingInterval =
            setInterval(
                checkLiveStatus,
                1000
            );
    }
}


// =========================================================
// STOP LIVE TRACKING
// =========================================================

function stopLiveTracking() {

    if (liveTrackingInterval) {

        clearInterval(
            liveTrackingInterval
        );

        liveTrackingInterval =
            null;
    }


    isTracking =
        false;

    trackingRunStarted =
        false;


    console.log(
        "Live tracking stopped."
    );
}


// =========================================================
// START DEPLOYMENT
// =========================================================

if (deployButton) {

    deployButton.addEventListener(
        "click",
        async () => {

            const environment =
                environmentSelect
                    ? environmentSelect.value
                    : "DEVELOPMENT";


            const githubUrlElement =
                document.getElementById(
                    "githubUrl"
                );


            const githubUrl =
                githubUrlElement
                    ? githubUrlElement.value.trim()
                    : "";


            // -------------------------------------------------
            // GITHUB URL
            // -------------------------------------------------

            if (!githubUrl) {

                if (statusMessage) {

                    statusMessage.textContent =
                        "Please enter a GitHub repository URL.";
                }

                return;
            }


            // -------------------------------------------------
            // PRODUCTION CONFIRMATION
            // -------------------------------------------------

            if (
                environment === "PRODUCTION" &&
                !productionConfirmed
            ) {

                if (productionWarning) {

                    productionWarning.style.display =
                        "block";
                }


                if (statusMessage) {

                    statusMessage.textContent =
                        "Please confirm the production deployment.";
                }

                return;
            }


            // -------------------------------------------------
            // STOP PREVIOUS TRACKER
            // -------------------------------------------------

            stopLiveTracking();


            // -------------------------------------------------
            // DISABLE BUTTON
            // -------------------------------------------------

            deployButton.disabled =
                true;

            deployButton.textContent =
                "🚀 Triggering Deployment...";


            if (statusMessage) {

                statusMessage.textContent =
                    "Connecting to GitHub Actions...";
            }


            try {

                // =================================================
                // GET CURRENT RUN BEFORE DEPLOYMENT
                // =================================================

                try {

                    const oldResponse =
                        await fetch(
                            `${API_BASE_URL}/api/github-status`
                        );


                    if (oldResponse.ok) {

                        const oldData =
                            await oldResponse.json();


                        previousRunId =
                            oldData.run_id ||
                            null;


                        console.log(
                            "Previous GitHub run ID:",
                            previousRunId
                        );
                    }

                } catch (error) {

                    console.warn(
                        "Could not get previous GitHub run:",
                        error
                    );


                    previousRunId =
                        null;
                }


                // =================================================
                // RESET PIPELINE
                // =================================================

                resetPipeline();


                // =================================================
                // TRIGGER GITHUB ACTIONS
                // =================================================

                const response =
                    await fetch(
                        `${API_BASE_URL}/api/trigger-github-deployment`,
                        {
                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body: JSON.stringify({

                                environment:
                                    environment,

                                github_url:
                                    githubUrl
                            })
                        }
                    );


                const data =
                    await response.json();


                console.log(
                    "GitHub deployment response:",
                    data
                );


                if (
                    !response.ok ||
                    data.status !== "SUCCESS"
                ) {

                    throw new Error(
                        data.message ||
                        "Unable to trigger GitHub Actions"
                    );
                }


                // =================================================
                // START TRACKING
                // =================================================

                if (statusMessage) {

                    statusMessage.textContent =
                        "🟡 Deployment triggered. Waiting for GitHub Actions...";
                }


                await trackDeploymentLive();

            } catch (error) {

                console.error(
                    "Deployment trigger error:",
                    error
                );


                stopLiveTracking();


                if (statusMessage) {

                    statusMessage.textContent =
                        "❌ " + error.message;
                }

            } finally {

                deployButton.disabled =
                    false;

                deployButton.textContent =
                    "🚀 Start Deployment";
            }
        }
    );
}
function startDeploymentHistoryAutoRefresh() {

    setInterval(
        loadDeploymentHistory,
        10000
    );

    console.log(
        "Deployment history auto-refresh started."
    );
}

// =========================================================
// AUTO REFRESH DEPLOYMENT LOGS
// =========================================================

function startDeploymentLogsAutoRefresh() {

    setInterval(
        loadDeploymentLogs,
        5000
    );

    console.log(
        "Deployment logs auto-refresh started."
    );
}

// =========================================================
// INITIAL PAGE LOAD
// =========================================================

async function initializePlatform() {

    console.log(
        "DevOps Deployment Platform initialized."
    );

    resetPipeline();

    await Promise.all([
        loadDeploymentLogs(),
        loadDeploymentHistory(),
        checkDeploymentStatus()
    ]);

    startDeploymentHistoryAutoRefresh();

    startDeploymentLogsAutoRefresh();
}

initializePlatform();