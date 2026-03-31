import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { google, youtube_v3 } from "googleapis";
import { authenticate } from "@google-cloud/local-auth";

type PrivacyStatus = "public" | "private" | "unlisted";

interface UploadOptions {
    filePath: string;
    title: string;
    description?: string;
    tags?: string[];
    categoryId?: string;
    privacyStatus?: PrivacyStatus;
}

const SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
];

const CREDENTIALS_PATH = path.resolve("oauth2.keys.json");
const TOKEN_PATH = path.resolve("youtube-token.json");

async function getAuthenticatedClient() {
    const auth = await authenticate({
        keyfilePath: CREDENTIALS_PATH,
        scopes: SCOPES,
    });

    // local-auth returns an OAuth2 client ready to use.
    // It also stores tokens for reuse.
    if ("credentials" in auth && auth.credentials) {
        fs.writeFileSync(TOKEN_PATH, JSON.stringify(auth.credentials, null, 2));
    }

    return auth;
}

export async function uploadVideo(options: UploadOptions) {
    const {
        filePath,
        title,
        description = "",
        tags = [],
        categoryId = "22",
        privacyStatus = "private",
    } = options;

    if (!fs.existsSync(filePath)) {
        throw new Error(`File not found: ${filePath}`);
    }

    const auth = await getAuthenticatedClient();
    const youtube = google.youtube({
        version: "v3",
        auth,
    });

    const fileSize = fs.statSync(filePath).size;

    const response = await youtube.videos.insert(
        {
            part: ["snippet", "status"],
            notifySubscribers: false,
            requestBody: {
                snippet: {
                    title,
                    description,
                    tags,
                    categoryId,
                },
                status: {
                    privacyStatus,
                },
            },
            media: {
                body: fs.createReadStream(filePath),
            },
        },
        {
            onUploadProgress: (evt) => {
                const progress = evt.bytesRead
                    ? Math.round((evt.bytesRead / fileSize) * 100)
                    : 0;

                readline.clearLine(process.stdout, 0);
                readline.cursorTo(process.stdout, 0);
                process.stdout.write(`Upload progress: ${progress}%`);
            },
        }
    );

    process.stdout.write("\n");

    return response.data;
}

// Simple CLI usage:
// npx tsx upload.ts ./video.mp4 "My Title" "My description"
async function main() {
    const [, , filePath, title, description] = process.argv;

    if (!filePath || !title) {
        console.error(
            'Usage: npx tsx upload.ts <filePath> <title> [description]'
        );
        process.exit(1);
    }

    try {
        const result = await uploadVideo({
            filePath,
            title,
            description,
            privacyStatus: "private",
        });

        console.log("Upload complete:");
        console.log(JSON.stringify(result, null, 2));
    } catch (error) {
        console.error("Upload failed:", error);
        process.exit(1);
    }
}

if (require.main === module) {
    void main();
}
