
import {
    FaceDetector,
    FilesetResolver
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

// =========================================
// KHUMBULA CONFIGURATION
// =========================================

const WHISPER_API = "http://localhost:3000/api/transcribe";

const MEMORY_MESSAGE =
    "She will be attending the Nemisa Hackathon and she was excited.";

// =========================================
// HTML ELEMENTS
// =========================================

const screen = document.getElementById("assistant-screen");
const video = document.getElementById("drone-camera");
const canvas = document.getElementById("face-overlay");
const ctx = canvas.getContext("2d");

const cameraButton = document.getElementById("camera-button");
const backButton = document.getElementById("back-button");

const memoryCard = document.getElementById("memory-card");
const lastConversation = document.getElementById("last-conversation");

const recordingControl = document.getElementById("recording-control");
const recordingText = document.getElementById("recording-text");
const recordingDot = document.getElementById("recording-dot");
const recordingIcon = document.getElementById("recording-icon");

const transcriptCard = document.getElementById("transcript-card");
const transcriptText = document.getElementById("transcript-text");

const cameraError = document.getElementById("camera-error");

// =========================================
// APPLICATION STATE
// =========================================

let cameraStream = null;
let microphoneStream = null;

let faceDetector = null;
let animationFrame = null;

let mediaRecorder = null;
let recordedChunks = [];

let cameraActive = false;
let isRecording = false;
let isTranscribing = false;

let lastVideoTime = -1;

// =========================================
// ERROR HANDLING
// =========================================

function showCameraError(message) {
    cameraError.textContent = message;
    cameraError.classList.add("visible");
}

function hideCameraError() {
    cameraError.textContent = "";
    cameraError.classList.remove("visible");
}

// =========================================
// MEMORY CARD
// =========================================

function showMemoryCard() {
    memoryCard.classList.add("visible");
    lastConversation.textContent = MEMORY_MESSAGE;
}

function hideMemoryCard() {
    memoryCard.classList.remove("visible");
}

// =========================================
// RECORDING BUTTON STATES
// =========================================

function setRecordingButton(state) {
    recordingControl.classList.remove(
        "is-recording",
        "is-transcribing"
    );

    recordingControl.disabled = false;
    recordingDot.style.display = "none";

    if (state === "ready") {
        recordingText.textContent = "START RECORDING";
        recordingIcon.style.display = "block";
        recordingControl.disabled = false;
    }

    if (state === "recording") {
        recordingText.textContent = "STOP RECORDING";
        recordingControl.classList.add("is-recording");
        recordingDot.style.display = "block";
        recordingIcon.style.display = "block";
        recordingControl.disabled = false;
    }

    if (state === "transcribing") {
        recordingText.textContent = "TRANSCRIBING";
        recordingControl.classList.add("is-transcribing");
        recordingDot.style.display = "block";
        recordingIcon.style.display = "none";
        recordingControl.disabled = true;
    }
}

// =========================================
// TRANSCRIPT
// =========================================

function showTranscript(message) {
    transcriptText.textContent = message;
    transcriptCard.classList.add("visible");
}

function hideTranscript() {
    transcriptText.textContent = "";
    transcriptCard.classList.remove("visible");
}

// =========================================
// LOAD FACE DETECTOR
// =========================================

async function loadFaceDetector() {
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );

    const modelOptions = {
        baseOptions: {
            modelAssetPath:
                "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite"
        },
        runningMode: "VIDEO",
        minDetectionConfidence: 0.55
    };

    try {
        faceDetector = await FaceDetector.createFromOptions(
            vision,
            {
                ...modelOptions,
                baseOptions: {
                    ...modelOptions.baseOptions,
                    delegate: "GPU"
                }
            }
        );

        console.log("Face detector loaded using GPU.");

    } catch (error) {
        console.warn("GPU unavailable. Switching to CPU.", error);

        faceDetector = await FaceDetector.createFromOptions(
            vision,
            modelOptions
        );

        console.log("Face detector loaded using CPU.");
    }
}

// =========================================
// START CAMERA
// =========================================

async function startCamera() {
    try {
        hideCameraError();
        hideTranscript();

        cameraButton.style.display = "none";

        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error(
                "Camera access is unavailable. Please use localhost or HTTPS."
            );
        }

        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: "user",
                width: { ideal: 1280 },
                height: { ideal: 720 }
            },
            audio: false
        });

        video.srcObject = cameraStream;
        video.muted = true;
        video.playsInline = true;

        await video.play();

        cameraActive = true;
        screen.classList.add("camera-active");

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        if (!faceDetector) {
            await loadFaceDetector();
        }

        if (!cameraActive) return;

        setRecordingButton("ready");
        startFaceDetection();

        console.log("KHUMBULA camera activated.");

    } catch (error) {
        console.error("Camera startup error:", error);

        stopCamera();

        cameraButton.style.display = "flex";

        showCameraError(
            error.message ||
            "Unable to access the camera. Check your camera permissions."
        );
    }
}

// =========================================
// FACE DETECTION
// =========================================

function startFaceDetection() {
    if (!cameraActive || !faceDetector) return;

    function detect() {
        if (!cameraActive) return;

        if (
            video.readyState >= 2 &&
            video.currentTime !== lastVideoTime
        ) {
            lastVideoTime = video.currentTime;

            try {
                const results = faceDetector.detectForVideo(
                    video,
                    performance.now()
                );

                processFaceDetection(results);

            } catch (error) {
                console.error("Face detection error:", error);
            }
        }

        animationFrame = requestAnimationFrame(detect);
    }

    detect();
}

function processFaceDetection(results) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const detections = results.detections || [];

    if (detections.length > 0) {
        showMemoryCard();

        detections.forEach(detection => {
            drawHolographicCorners(detection.boundingBox);
        });

    } else {
        hideMemoryCard();
    }
}

// =========================================
// PURPLE HOLOGRAPHIC FACE TRACKING
// =========================================

function drawHolographicCorners(box) {
    if (!box) return;

    const x = box.originX;
    const y = box.originY;
    const width = box.width;
    const height = box.height;

    const cornerLength = Math.min(width, height, 55);

    ctx.save();

    ctx.strokeStyle = "#bd70ff";
    ctx.lineWidth = 2.5;
    ctx.shadowColor = "#a64dff";
    ctx.shadowBlur = 18;

    // TOP LEFT
    ctx.beginPath();
    ctx.moveTo(x, y + cornerLength);
    ctx.lineTo(x, y);
    ctx.lineTo(x + cornerLength, y);
    ctx.stroke();

    // TOP RIGHT
    ctx.beginPath();
    ctx.moveTo(x + width - cornerLength, y);
    ctx.lineTo(x + width, y);
    ctx.lineTo(x + width, y + cornerLength);
    ctx.stroke();

    // BOTTOM LEFT
    ctx.beginPath();
    ctx.moveTo(x, y + height - cornerLength);
    ctx.lineTo(x, y + height);
    ctx.lineTo(x + cornerLength, y + height);
    ctx.stroke();

    // BOTTOM RIGHT
    ctx.beginPath();
    ctx.moveTo(x + width - cornerLength, y + height);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x + width, y + height - cornerLength);
    ctx.stroke();

    // HOLOGRAPHIC PIXELS
    ctx.fillStyle = "#d9aaff";
    ctx.shadowBlur = 12;

    const pixels = [
        [x + 5, y + 5],
        [x + width - 5, y + 5],
        [x + 5, y + height - 5],
        [x + width - 5, y + height - 5]
    ];

    pixels.forEach(([px, py]) => {
        ctx.fillRect(px - 2, py - 2, 4, 4);
    });

    ctx.restore();
}

// =========================================
// START MANUAL AUDIO RECORDING
// =========================================

async function startAudioRecording() {
    try {
        hideCameraError();
        hideTranscript();

        if (!cameraActive) return;

        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error("Microphone access is unavailable.");
        }

        if (!window.MediaRecorder) {
            throw new Error("Audio recording is not supported by this browser.");
        }

        recordingControl.disabled = true;
        recordingText.textContent = "CONNECTING MICROPHONE";

        microphoneStream = await navigator.mediaDevices.getUserMedia({
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            }
        });

        if (!cameraActive) {
            microphoneStream.getTracks().forEach(track => track.stop());
            microphoneStream = null;
            return;
        }

        recordedChunks = [];

        let options = {};

        if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
            options.mimeType = "audio/webm;codecs=opus";
        } else if (MediaRecorder.isTypeSupported("audio/webm")) {
            options.mimeType = "audio/webm";
        } else if (MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")) {
            options.mimeType = "audio/ogg;codecs=opus";
        }

        mediaRecorder = new MediaRecorder(microphoneStream, options);

        mediaRecorder.ondataavailable = event => {
            if (event.data && event.data.size > 0) {
                recordedChunks.push(event.data);
            }
        };

        mediaRecorder.onerror = event => {
            console.error("Recording error:", event.error);
            showCameraError("There was a problem recording the conversation.");
        };

        mediaRecorder.onstop = async () => {
            const audioType = mediaRecorder?.mimeType || "audio/webm";

            const audioBlob = new Blob(recordedChunks, {
                type: audioType
            });

            if (microphoneStream) {
                microphoneStream.getTracks().forEach(track => track.stop());
                microphoneStream = null;
            }

            mediaRecorder = null;
            isRecording = false;
            recordedChunks = [];

            if (!cameraActive) return;

            if (audioBlob.size === 0) {
                setRecordingButton("ready");
                showCameraError("No audio was captured. Please try again.");
                return;
            }

            await sendAudioToWhisper(audioBlob);
        };

        mediaRecorder.start(1000);

        isRecording = true;

        setRecordingButton("recording");

        console.log("KHUMBULA recording started.");

    } catch (error) {
        console.error("Microphone error:", error);

        if (microphoneStream) {
            microphoneStream.getTracks().forEach(track => track.stop());
            microphoneStream = null;
        }

        mediaRecorder = null;
        isRecording = false;

        setRecordingButton("ready");

        showCameraError(
            error.message ||
            "Please allow microphone access to record conversations."
        );
    }
}

// =========================================
// STOP RECORDING MANUALLY
// =========================================

function stopAudioRecording() {
    if (!mediaRecorder || mediaRecorder.state === "inactive") {
        return;
    }

    console.log("Stopping recording...");

    setRecordingButton("transcribing");

    mediaRecorder.stop();
}

// =========================================
// SEND RECORDING TO WHISPER
// =========================================

async function sendAudioToWhisper(audioBlob) {
    if (isTranscribing) return;

    isTranscribing = true;

    setRecordingButton("transcribing");

    console.log("Sending audio to Whisper...");

    try {
        const formData = new FormData();

        const extension = audioBlob.type.includes("ogg")
            ? "ogg"
            : "webm";

        formData.append(
            "audio",
            audioBlob,
            `khumbula-conversation.${extension}`
        );

        const response = await fetch(WHISPER_API, {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            const errorText = await response.text();

            throw new Error(
                `Whisper server returned ${response.status}: ${errorText}`
            );
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(
                result.error || "Whisper could not transcribe the audio."
            );
        }

        const transcript = result.transcript?.trim();

        if (!transcript) {
            showTranscript("No speech was detected in this recording.");
            return;
        }

        // Display the transcription only.
        // Nothing is saved to Firestore.
        showTranscript(transcript);

        console.log("Transcription completed:", transcript);

    } catch (error) {
        console.error("Transcription failed:", error);

        showTranscript(
            "Transcription failed. Please check that your KHUMBULA Whisper server is running at localhost:3000."
        );

    } finally {
        isTranscribing = false;

        if (cameraActive) {
            setRecordingButton("ready");
        }
    }
}

// =========================================
// RECORDING BUTTON CLICK
// =========================================

recordingControl.addEventListener("click", async () => {
    if (isTranscribing) return;

    if (isRecording) {
        stopAudioRecording();
    } else {
        await startAudioRecording();
    }
});

// =========================================
// STOP CAMERA
// =========================================

function stopCamera() {
    cameraActive = false;

    if (animationFrame) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
    }

    // Cancel unfinished recording when leaving the page.
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.onstop = null;
        mediaRecorder.stop();
    }

    if (microphoneStream) {
        microphoneStream.getTracks().forEach(track => track.stop());
        microphoneStream = null;
    }

    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }

    if (video) {
        video.pause();
        video.srcObject = null;
    }

    mediaRecorder = null;
    isRecording = false;

    if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    screen.classList.remove("camera-active");

    hideMemoryCard();

    cameraButton.style.display = "flex";

    setRecordingButton("ready");
}

// =========================================
// BUTTON EVENTS
// =========================================

cameraButton.addEventListener("click", startCamera);

backButton.addEventListener("click", () => {
    stopCamera();
    window.location.href = "dashboard.html";
});

window.addEventListener("pagehide", stopCamera);

// =========================================
// INITIAL STATE
// =========================================

hideMemoryCard();
hideTranscript();
hideCameraError();

setRecordingButton("ready");

console.log("KHUMBULA Memory Assistant ready.");
