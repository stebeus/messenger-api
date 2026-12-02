# Messenger API

This API provides user authentication, friendships, direct and group conversations, and real-time communication through REST operations and WebSocket events.

Users begin by signing up, so that they can find and befriend other users or discover and join groups where they aren't banned. After joining a group, they can exchange and manage their messages, and moderate the group when permitted by its owner.

Some of these operations coordinate multiple parts of the application. For example, banning a member removes their membership and messages while creating a ban to prevent them from rejoining the group. These are operated by REST endpoints, whose data gets emitted in events for the WebSocket chat rooms.

## Usage

Sign up through the [OpenAPI reference](https://registry.scalar.com/@stebeus/apis/messenger-rest-api-reference) and use the REST endpoints. Then, in the terminal, connect to a WebSocket chat room with your session cookie:

```sh
npx wscat -c 'wss://messenger-api-laxw.onrender.com/api/v1/conversations/<DM_OR_GROUP_ID>/ws' \
  -H 'Cookie: __Secure-better-auth.session_token=<YOUR_SESSION_COOKIE>'
```

## Local development

1. Install the project dependencies:

   ```sh
   pnpm install
   ```

2. Create two PostgreSQL databases for development and tests. The latter's name must match the former one, while suffixing it with `_test`. For example, use `messenger_api_test` for `messenger_api`.

3. Create `.env` from `env.example`, then fill in the required variables:
   - set `DATABASE_URL` to your development database,
   - generate `AUTH_SECRET` with `openssl rand -base64 32`,
   - set `STORAGE_SECRET` and `STORAGE_URL` to your Supabase secret and project URL,
   - and set `POSTHOG_HOST` and `POSTHOG_PROJECT_TOKEN` to the PostHog project host URL and token.

4. Migrate the database:

   ```sh
   # Development
   pnpm db:migrate

   # Tests
   DATABASE_URL='postgres://<USER>:<PASSWORD>@<HOST>:<PORT>/<DATABASE>_test' pnpm db:migrate
   ```

5. Start the server with Docker Compose:

   ```sh
   docker compose up
   ```

## Features

- **Authentication**: Register, sign in, and manage your account.
- **Social relationships:** Find, befriend, and message users
- **Groups:** Manage, discover, and moderate them.
- **Messaging:** Send, edit, and delete messages.
- **Real-time communication:** Connect to a chat room to receive its events.
- **Analytics:** Social actions are analyzed through [PostHog](https://posthog.com).

## WebSockets

WebSocket chat rooms receive events resulting from REST operations, and can disconnect the user when they are expelled from a group or when the conversation is deleted.

These events use the `resource.operation` format and are grouped by resource:

- `conversation.deleted`
- `group.updated`
- `member.`
  - `joined`
  - `left`
  - `updated`
  - `kicked`
  - `banned`
  - `unbanned`
- `message.`
  - `sent`
  - `edited`
  - `deleted`

## REST operations

They handle all API actions and can emit corresponding events to the connected chat rooms. Their [OpenAPI reference](https://registry.scalar.com/@stebeus/apis/messenger-rest-api-reference) shows how they validate, authenticate, and handle requests.

## Architecture

Validation schemas and their derived types form contracts for the application resources, as they're clear, maintainable, and reusable.

Alongside contracts, modules are organized by feature to separate them from infrastructure, such as third-party libraries. Each feature uses repositories for database operations, services for application logic, and routes for handling HTTP and WebSocket requests.

Only groups lack services. Instead, they retrieve data with queries and modify the database with commands, because group authorization involves multiple features.

## License

[MIT](LICENSE.txt)
