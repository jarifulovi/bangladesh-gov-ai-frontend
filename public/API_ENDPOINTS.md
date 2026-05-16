# API Endpoints Documentation

## Health

### `GET /health`
- **Response:**
  ```json
  {"status": "ok", "db": "ok"}
  ```

---

## Authentication

### `POST /auth/register`
- **Request:**
  ```json
  {"email": "user@example.com", "password": "secret123", "full_name": "Optional Name"}
  ```
- **Response:** (`201`)
  ```json
  {"user_id": "...", "session_id": "..."}
  ```

### `POST /auth/login`
- **Request:**
  ```json
  {"email": "user@example.com", "password": "secret123"}
  ```
- **Response:**
  ```json
  {"user_id": "...", "session_id": "..."}
  ```

### `GET /auth/me`
- **Headers:**
  - `X-Session-Id: <session_id>`
- **Response:**
  ```json
  {"user_id": "...", "email": "user@example.com", "full_name": "...", "session_id": "..."}
  ```

### `POST /auth/logout`
- **Headers:**
  - `X-Session-Id: <session_id>`
- **Response:**
  - `204 No Content`

---

## Chat

### `POST /chat`
- **Headers:**
  - `X-Session-Id: <session_id>`
- **Request:**
  ```json
  {"message": "How do I apply for a passport?", "thread_id": "optional"}
  ```
- **Response:**
  ```json
  {"response": "...", "session_id": "...", "thread_id": "..."}
  ```
- **Notes:**
  - If `thread_id` is missing, a new thread is created.
  - History is pulled from that thread and capped by `BG_ASSISTANT_MAX_HISTORY_MESSAGES` (default: 6).

---

## History (Threads & Messages)

### `POST /history/threads`
- **Headers:**
  - `X-Session-Id: <session_id>`
- **Request:**
  ```json
  {"title": "Optional title"}
  ```
- **Response:** (`201`)
  ```json
  {"id": "...", "title": "Optional title", "created_at": "..."}
  ```

### `GET /history/threads`
- **Headers:**
  - `X-Session-Id: <session_id>`
- **Response:**
  ```json
  [
    {"id": "...", "title": "...", "created_at": "..."}
  ]
  ```

### `PATCH /history/threads/{thread_id}`
- **Headers:**
  - `X-Session-Id: <session_id>`
- **Request:**
  ```json
  {"title": "New title"}
  ```
- **Response:**
  ```json
  {"id": "...", "title": "New title", "created_at": "..."}
  ```

### `GET /history/threads/{thread_id}`
- **Headers:**
  - `X-Session-Id: <session_id>`
- **Response:**
  ```json
  [
    {"id": "...", "user_message": "...", "assistant_response": "...", "created_at": "..."}
  ]
  ```

---

## Notes
- All `/chat` and `/history` endpoints require a valid `X-Session-Id` header.
- Chat history context is capped by `BG_ASSISTANT_MAX_HISTORY_MESSAGES` (default: 6 exchanges).
- Model and LoRA adapter are loaded as per environment/config settings.

