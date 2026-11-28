
import {
    FaceDetector,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

const screen = document.getElementById("assistant-screen");
const cameraButton = document.getElementById("camera-button");
const backButton = document.getElementById("back-button");
const video = document.getElementById("drone-camera");
const canvas = document.getElementById("face-overlay");
const ctx = canvas.getContext("2d");
const cameraError = document.getElementById("camera-error");
const memoryCard = document.getElementById("memory-card");

let cameraStream = null;
let faceDetector = null;
let detectionAnimation = null;
let detectorLoading = false;
let lastVideoTime = -1;
let noFaceTimeout = null;

/* ----------------------------------
   MEMORY INFORMATION
---------------------------------- */

// Replace these values with actual saved
// conversation history when connected.

const MEMORY_DATA = {
    name: "This is Lilly",
    relationship: "Who is your granddaughter",
    lastConversation: "You have last spoken to Lilly 3 days ago. She said that she will be leaving to the Nemisa Hackathon.",
    conversationAge: "3 Days ago"
};

document.getElementById("last-conversation").textContent =
    MEMORY_DATA.lastConversation;

document.getElementById("conversation-age").textContent =
    MEMORY_DATA.conversationAge;

/* ----------------------------------
   CANVAS SIZE
---------------------------------- */

function resizeCanvas() {
    const pixelRatio = window.devicePixelRatio || 1;

    canvas.width = window.innerWidth * pixelRatio;
    canvas.height = window.innerHeight * pixelRatio;

    canvas.style.width = `${window.innerWidth}px`;
    canvas.style.height = `${window.innerHeight}px`;

    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

/* ----------------------------------
   FACE DETECTED
---------------------------------- */

function showFaceInterface() {
    clearTimeout(noFaceTimeout);

    screen.classList.add("face-detected");
    memoryCard.classList.add("visible");
}

/* ----------------------------------
   FACE NOT DETECTED
---------------------------------- */

function hideFaceInterface() {
    clearTimeout(noFaceTimeout);

    noFaceTimeout = setTimeout(() => {
        screen.classList.remove("face-detected");
        memoryCard.classList.remove("visible");
    }, 1200);
}

/* ----------------------------------
   START CAMERA
---------------------------------- */

async function startCamera() {
    cameraError.classList.remove("visible");

    if (!navigator.mediaDevices?.getUserMedia) {
        showCameraError(
            "Camera access is unavailable. Please open KHUMBULA using HTTPS or localhost."
        );
        return;
    }

    cameraButton.disabled = true;

    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: "user",
                width: { ideal: 1280 },
                height: { ideal: 720 }
            },
            audio: false
        });

        video.srcObject = cameraStream;

        await video.play();

        screen.classList.add("camera-active");

        resizeCanvas();

        await loadFaceDetector();

        startFaceDetection();

    } catch (error) {
        console.error("Camera error:", error);

        stopCamera();

        if (error.name === "NotAllowedError") {
            showCameraError(
                "Camera permission was denied. Please allow camera access in your browser settings."
            );
        } else if (error.name === "NotFoundError") {
            showCameraError(
                "No camera was found on this device."
            );
        } else {
            showCameraError(
                "Unable to start the camera. Please check your camera permissions and try again."
            );
        }

    } finally {
        cameraButton.disabled = false;
    }
}

/* ----------------------------------
   LOAD MEDIAPIPE FACE DETECTOR
---------------------------------- */

async function loadFaceDetector() {
    if (faceDetector) return;
    if (detectorLoading) return;

    detectorLoading = true;

    try {
        const vision = await FilesetResolver.forVisionTasks(
            "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );

        faceDetector = await FaceDetector.createFromOptions(vision, {
            baseOptions: {
                modelAssetPath:
                    "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
                delegate: "GPU"
            },
            runningMode: "VIDEO",
            minDetectionConfidence: 0.55
        });

        console.log("KHUMBULA face scanner ready.");

    } catch (error) {
        console.error("Face detector loading error:", error);

        showCameraError(
            "Facial scanning could not load. Check your internet connection and refresh the page."
        );

        throw error;

    } finally {
        detectorLoading = false;
    }
}

/* ----------------------------------
   FACE DETECTION LOOP
---------------------------------- */

function startFaceDetection() {
    cancelAnimationFrame(detectionAnimation);

    lastVideoTime = -1;

    function detectFrame() {
        if (
            !cameraStream ||
            !faceDetector ||
            video.readyState < 2
        ) {
            detectionAnimation = requestAnimationFrame(detectFrame);
            return;
        }

        if (video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime;

            try {
                const results = faceDetector.detectForVideo(
                    video,
                    performance.now()
                );

                const detections = results.detections || [];

                drawFaceDetection(detections);

                if (detections.length > 0) {
                    showFaceInterface();
                } else {
                    hideFaceInterface();
                }

            } catch (error) {
                console.error("Face detection error:", error);
            }
        }

        detectionAnimation = requestAnimationFrame(detectFrame);
    }

    detectFrame();
}

/* ----------------------------------
   DRAW FACE DETECTION
---------------------------------- */

function drawFaceDetection(detections) {
    const width = window.innerWidth;
    const height = window.innerHeight;

    ctx.clearRect(0, 0, width, height);

    if (!detections.length) return;

    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;

    if (!videoWidth || !videoHeight) return;

    const scale = Math.max(
        width / videoWidth,
        height / videoHeight
    );

    const renderedWidth = videoWidth * scale;
    const renderedHeight = videoHeight * scale;

    const offsetX = (width - renderedWidth) / 2;
    const offsetY = (height - renderedHeight) / 2;

    detections.forEach((detection) => {
        const box = detection.boundingBox;

        const x = box.originX * scale + offsetX;
        const y = box.originY * scale + offsetY;

        const boxWidth = box.width * scale;
        const boxHeight = box.height * scale;

        drawHolographicCorners(
            x,
            y,
            boxWidth,
            boxHeight
        );
    });
}

/* ----------------------------------
   HOLOGRAPHIC CORNER BRACKETS
---------------------------------- */

function drawHolographicCorners(x, y, width, height) {
    const time = performance.now();
    const pulse = 0.82 + Math.sin(time / 230) * 0.18;

    const padding = Math.max(18, width * 0.09);

    const left = x - padding;
    const top = y - padding;

    const frameWidth = width + padding * 2;
    const frameHeight = height + padding * 2;

    const cornerLength = Math.min(
        48,
        Math.max(25, frameWidth * 0.19)
    );

    ctx.save();

    /* OUTER GLOW */

    ctx.globalAlpha = pulse;
    ctx.strokeStyle = "#8B5CF6";
    ctx.lineWidth = 9;
    ctx.lineCap = "square";
    ctx.lineJoin = "round";
    ctx.shadowColor = "#8B5CF6";
    ctx.shadowBlur = 30;

    drawCornerLines(
        left, top, frameWidth, frameHeight, cornerLength
    );

    /* SECOND GLOW */

    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#A78BFA";
    ctx.lineWidth = 5;
    ctx.shadowColor = "#A78BFA";
    ctx.shadowBlur = 22;

    drawCornerLines(
        left, top, frameWidth, frameHeight, cornerLength
    );

    /* INNER LINE */

    ctx.strokeStyle = "#E9DEFF";
    ctx.lineWidth = 2.5;
    ctx.shadowColor = "#E0D4FF";
    ctx.shadowBlur = 14;

    drawCornerLines(
        left, top, frameWidth, frameHeight, cornerLength
    );

    drawCornerBlocks(
        left, top, frameWidth, frameHeight,
        cornerLength, time, pulse
    );

    drawCornerNodes(
        left, top, frameWidth, frameHeight, pulse
    );

    ctx.restore();
}

/* ----------------------------------
   FOUR SEPARATE CORNERS
---------------------------------- */

function drawCornerLines(
    left,
    top,
    frameWidth,
    frameHeight,
    length
) {
    ctx.beginPath();

    // TOP LEFT
    ctx.moveTo(left, top + length);
    ctx.lineTo(left, top);
    ctx.lineTo(left + length, top);

    // TOP RIGHT
    ctx.moveTo(left + frameWidth - length, top);
    ctx.lineTo(left + frameWidth, top);
    ctx.lineTo(left + frameWidth, top + length);

    // BOTTOM LEFT
    ctx.moveTo(left, top + frameHeight - length);
    ctx.lineTo(left, top + frameHeight);
    ctx.lineTo(left + length, top + frameHeight);

    // BOTTOM RIGHT
    ctx.moveTo(left + frameWidth - length, top + frameHeight);
    ctx.lineTo(left + frameWidth, top + frameHeight);
    ctx.lineTo(left + frameWidth, top + frameHeight - length);

    ctx.stroke();
}

/* ----------------------------------
   HOLOGRAPHIC PIXEL BLOCKS
---------------------------------- */

function drawCornerBlocks(
    left,
    top,
    frameWidth,
    frameHeight,
    length,
    time,
    pulse
) {
    const blockSize = 5;
    const animationOffset = Math.floor(time / 180) % 3;

    ctx.fillStyle = "#E0D4FF";
    ctx.shadowColor = "#A78BFA";
    ctx.shadowBlur = 18;

    const positions = [
        [left + length + 7, top - 3],
        [left - 3, top + length + 7],

        [left + frameWidth - length - 7, top - 3],
        [left + frameWidth - 2, top + length + 7],

        [left + length + 7, top + frameHeight - 2],
        [left - 3, top + frameHeight - length - 7],

        [left + frameWidth - length - 7, top + frameHeight - 2],
        [left + frameWidth - 2, top + frameHeight - length - 7]
    ];

    positions.forEach(([blockX, blockY], index) => {
        const active = (index + animationOffset) % 3;

        ctx.globalAlpha = active === 0 ? pulse : 0.65;

        ctx.fillRect(
            blockX,
            blockY,
            blockSize,
            blockSize
        );

        if (active === 0) {
            ctx.globalAlpha = 0.8;
            ctx.fillRect(blockX + 9, blockY, 3, 3);
        }
    });
}

/* ----------------------------------
   GLOWING CORNER NODES
---------------------------------- */

function drawCornerNodes(
    left,
    top,
    frameWidth,
    frameHeight,
    pulse
) {
    const nodes = [
        [left, top],
        [left + frameWidth, top],
        [left, top + frameHeight],
        [left + frameWidth, top + frameHeight]
    ];

    nodes.forEach(([nodeX, nodeY]) => {
        ctx.beginPath();
        ctx.globalAlpha = 0.5 * pulse;
        ctx.fillStyle = "#8B5CF6";
        ctx.shadowColor = "#A78BFA";
        ctx.shadowBlur = 25;
        ctx.arc(nodeX, nodeY, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#FFFFFF";
        ctx.shadowColor = "#E0D4FF";
        ctx.shadowBlur = 18;
        ctx.arc(nodeX, nodeY, 2.8, 0, Math.PI * 2);
        ctx.fill();
    });
}

/* ----------------------------------
   CAMERA ERROR
---------------------------------- */

function showCameraError(message) {
    cameraError.textContent = message;
    cameraError.classList.add("visible");
}

/* ----------------------------------
   STOP CAMERA
---------------------------------- */

function stopCamera() {
    cancelAnimationFrame(detectionAnimation);
    detectionAnimation = null;

    clearTimeout(noFaceTimeout);

    screen.classList.remove("face-detected");
    memoryCard.classList.remove("visible");

    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }

    video.pause();
    video.srcObject = null;

    ctx.clearRect(
        0,
        0,
        window.innerWidth,
        window.innerHeight
    );

    screen.classList.remove("camera-active");
}

/* ----------------------------------
   RETURN TO DASHBOARD
---------------------------------- */

function returnToDashboard() {
    stopCamera();
    window.location.href = "dashboard.html";
}

/* ----------------------------------
   BUTTON EVENTS
---------------------------------- */

cameraButton.addEventListener("click", startCamera);
backButton.addEventListener("click", returnToDashboard);

window.addEventListener("pagehide", stopCamera);
