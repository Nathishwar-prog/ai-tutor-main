
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env.local manually since we are running a script
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });
dotenv.config({ path: path.resolve(__dirname, '../.env') }); // Fallback

const KEY = process.env.AI_BRAIN_SERVICE_KEY;
const URL = process.env.AI_BRAIN_BASE_URL;

console.log('--- AI Brain Connection Verification ---');
console.log(`Base URL: ${URL}`);
console.log(`Service Key Present: ${!!KEY}`);
if (KEY) {
    console.log(`Service Key Length: ${KEY.length}`);
    console.log(`Service Key First 4 chars: ${KEY.substring(0, 4)}...`);
}

if (!KEY || !URL) {
    console.error('ERROR: Missing configuration.');
    process.exit(1);
}

async function testConnection() {
    const endpoint = `${URL.replace(/\/$/, '')}/api/resolve-user`;
    console.log(`Testing endpoint: ${endpoint}`);

    // Fake payload to test auth
    const payload = {
        clerkUserId: 'test-user',
        email: 'test@example.com'
    };

    try {
        const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-ai-brain-key': KEY as string
            },
            body: JSON.stringify(payload)
        });

        console.log(`Response Status: ${res.status}`);
        const text = await res.text();
        console.log(`Response Body: ${text.substring(0, 200)}`);

        if (res.status === 200) {
            console.log('SUCCESS: Connection authorized.');
        } else if (res.status === 401) {
            console.log('FAILURE: Unauthorized (401). Key might be incorrect.');
        } else if (res.status === 404) {
            console.log('FAILURE: Not Found (404). Endpoint URL might be wrong.');
        } else {
            console.log('FAILURE: Unexpected status.');
        }
    } catch (err) {
        console.error('Request Failed:', err);
    }
}

testConnection();
