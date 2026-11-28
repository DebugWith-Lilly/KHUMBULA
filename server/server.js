
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { randomUUID } = require("crypto");

const app = express();
const PORT = 3000;

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 50 * 1024 * 1024
    }
});

app.use(cors({
    origin: [
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:5501",
        "http://127.0.0.1:5501",
        "https://khumbula-144db.web.app",
        "https://khumbula-144db.firebaseapp.com"
    ]
}));

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "KHUMBULA Whisper server is running."
    });
});

app.post("/api/transcribe", upload.single("audio"), async (req, res) => {

    if (!req.file) {
        return res.status(400).json({
            success: false,
            error: "No audio file received."
        });
    }

    console.log("----------------------------------");
    console.log("KHUMBULA RECEIVED AUDIO");
    console.log("File type:", req.file.mimetype);
    console.log("File size:", req.file.size, "bytes");

    const extension = req.file.mimetype.includes("ogg")
        ? ".ogg"
        : req.file.mimetype.includes("mp4")
        ? ".mp4"
        : ".webm";

    const audioPath = path.join(
        os.tmpdir(),
        `khumbula-${randomUUID()}${extension}`
    );

    const pythonScript = path.join(
        __dirname,
        "whisper_transcribe.py"
    );

    const pythonExecutable = path.join(
        __dirname,
        "whisper-env",
        "bin",
        "python"
    );

    try {
        fs.writeFileSync(audioPath, req.file.buffer);

        console.log("Starting Python Whisper process...");

        const result = await new Promise((resolve, reject) => {

            const python = spawn(pythonExecutable, [
                pythonScript,
                audioPath
            ]);

            let output = "";
            let errors = "";

            python.stdout.on("data", data => {
                output += data.toString();
            });

            python.stderr.on("data", data => {
                errors += data.toString();
                console.log("[WHISPER]", data.toString().trim());
            });

            python.on("error", error => {
                reject(error);
            });

            python.on("close", code => {

                let response;

                try {
                    response = JSON.parse(output);
                } catch (error) {
                    reject(new Error(
                        "Could not read Python response. " +
                        (errors || output || error.message)
                    ));
                    return;
                }

                if (code !== 0 || !response.success) {
                    reject(new Error(
                        response.error ||
                        errors ||
                        "Whisper transcription failed."
                    ));
                    return;
                }

                resolve(response);
            });
        });

        console.log("TRANSCRIPTION SUCCESSFUL");
        console.log("Transcript:", result.transcript);
        console.log("----------------------------------");

        res.json({
            success: true,
            transcript: result.transcript
        });

    } catch (error) {

        console.error("----------------------------------");
        console.error("WHISPER TRANSCRIPTION ERROR:");
        console.error(error);
        console.error("----------------------------------");

        res.status(500).json({
            success: false,
            error: error.message || "Unable to transcribe audio."
        });

    } finally {

        if (fs.existsSync(audioPath)) {
            fs.unlinkSync(audioPath);
        }
    }
});

app.listen(PORT, () => {
    console.log("----------------------------------");
    console.log("KHUMBULA WHISPER SERVER");
    console.log(`Running at http://localhost:${PORT}`);
    console.log("----------------------------------");
});
