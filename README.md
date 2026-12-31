# MRV Instagram Publisher

This project is a small Node.js/Express API for publishing media to an Instagram professional account through the Meta Graph API. It currently supports organic image posts, reels, and carousels.

## What has been built

The implementation completed so far includes:

1. **Express application setup**
   - Creates an Express app in `src/app.js`.
   - Parses JSON request bodies up to 1 MB.
   - Provides a health-check route at `GET /`.
   - Returns JSON responses for unknown routes and malformed JSON.

2. **Post route**
   - Exposes `POST /posts` from `src/routes/post.routes.js`.
   - Applies API-key authentication when `API_KEY` is configured.
   - Allows requests without an API key only when `API_KEY` is empty.

3. **Request validation and normalization**
   - Supports `image`, `reel`, and `carousel` post types.
   - Requires one URL for an image or reel.
   - Requires 2–10 URLs for a carousel.
   - Accepts only valid `http://` and `https://` media URLs.
   - Validates `caption`, `content`, and `tags` types.
   - Normalizes tags so `design` and `#design` both become `#design`.
   - Combines `caption` (or the legacy `content` field) with tags.

4. **Instagram publishing service**
   - Uses the Meta Graph API at `https://graph.facebook.com/<version>`.
   - Creates an Instagram media container first.
   - Waits for Instagram to finish processing the media.
   - Publishes the processed container and returns the published media ID.
   - Supports image posts, reels, and mixed image/video carousels.
   - Uses a 30-second timeout for individual API requests and retries processing checks for up to five minutes.

5. **Publishing mode handling**
   - `organic` publishing is implemented.
   - `paid` publishing is intentionally not enabled yet and returns HTTP `501` with the next integration step.

## Project structure

```text
.
├── package.json                 # Root dependency declaration
├── package-lock.json
└── src/
    ├── .env                     # Local secrets; ignored by Git
    ├── app.js                   # Express app and global middleware
    ├── config.js                # Environment validation and configuration
    ├── server.js                # Loads .env and starts the server
    ├── controller/
    │   └── post.controller.js   # Validates requests and selects post type
    ├── middleware/
    │   └── auth.js              # Optional x-api-key authentication
    ├── routes/
    │   └── post.routes.js       # POST /posts route
    └── services/
        └── instagram.service.js # Meta Graph API integration
```

## Requirements

- Node.js 20 or newer is recommended. The server uses the built-in `fetch`, `AbortSignal.timeout`, and `process.loadEnvFile` APIs.
- An Instagram professional account connected to a Facebook Page.
- A Meta/Instagram access token with permission to publish media.
- A public HTTPS URL for every image or video. Instagram must be able to download the media directly.

## Configuration

Create or update `src/.env`:

```env
IG_ACCESS_TOKEN=your_meta_access_token
IG_USER_ID=your_instagram_professional_account_id
IG_API_VERSION=v26.0
PORT=3000

# Optional. If set, clients must send this value in x-api-key.
API_KEY=your_internal_api_key
```

`IG_ACCESS_TOKEN` and `IG_USER_ID` are required. The application fails during startup if either one is missing. `IG_API_VERSION` defaults to `v26.0`, and `PORT` defaults to `3000`.

Do not commit `src/.env`; it is already excluded by `.gitignore`.

## Install and run

From the project root:

```bash
npm install
node src/server.js
```

The API starts at `http://localhost:3000` unless `PORT` is changed.

The `src` folder also contains its own `package.json` and lock file, so this alternative works when dependencies are installed there:

```bash
cd src
npm install
npm start
```

## Check that the service is running

```bash
curl http://localhost:3000/
```

Expected response:

```json
{
  "ok": true,
  "service": "instagram-publisher"
}
```

## Publish an image

```bash
curl -X POST http://localhost:3000/posts \
  -H 'Content-Type: application/json' \
  -H 'x-api-key: your_internal_api_key' \
  -d '{
    "type": "image",
    "urls": ["https://example.com/project.jpg"],
    "caption": "Another space transformed by MRV Constructions and Interiors.",
    "tags": ["MRVConstructions", "InteriorDesign"]
  }'
```

If `API_KEY` is not configured, omit the `x-api-key` header.

## Publish a reel

```json
{
  "type": "reel",
  "urls": ["https://example.com/project.mp4"],
  "caption": "A quick look at the finished project",
  "tags": ["Construction", "HomeInteriors"]
}
```

The reel is created with `media_type=REELS` and `share_to_feed=true`.

## Publish a carousel

```json
{
  "type": "carousel",
  "urls": [
    "https://example.com/project-1.jpg",
    "https://example.com/project-2.jpg",
    "https://example.com/project-3.mp4"
  ],
  "content": "Project details from start to finish",
  "tags": ["MRVConstructions"]
}
```

Each URL becomes a carousel child container. `.mp4` and `.mov` URLs are treated as videos; other URLs are treated as images.

## Responses and errors

Successful publishing returns HTTP `201`:

```json
{
  "success": true,
  "mediaId": "published_instagram_media_id"
}
```

Common responses:

| Status | Meaning |
| --- | --- |
| `201` | Media was published successfully |
| `400` | Invalid JSON, post type, URL list, caption, content, or tags |
| `401` | Missing or invalid `x-api-key` when API-key protection is enabled |
| `404` | Unknown route |
| `501` | `publishingMode: "paid"` was requested, but paid publishing is not configured |
| `502` | Instagram/Meta API publishing failed |

## End-to-end request flow

```text
Client
  -> POST /posts
  -> optional x-api-key check
  -> controller validates and normalizes input
  -> Instagram service creates media container(s)
  -> service polls container status until FINISHED
  -> service calls media_publish
  -> API returns the published media ID
```

## Current limitations and next steps

- Paid publishing is only a guarded placeholder. It needs a Meta Marketing API campaign/ad integration.
- There are no automated tests yet; `src/package.json` still contains the default failing test script.
- There is no upload endpoint. Media must already be hosted at a public HTTP(S) URL.
- The default caption is hard-coded in `src/config.js` and is used when a request does not provide `caption` or `content`.
- The service currently logs publishing and processing information to the server console.
- Production hardening should add request rate limiting, structured logging, stronger media validation, and automated tests for validation and Instagram API failures.
