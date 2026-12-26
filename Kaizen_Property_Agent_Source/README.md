# Kaizen Property Agent

Shriya’s standalone development workspace for the Kaizen Property Agent role. The management portal uses React, Next.js App Router and TypeScript. One Java 25 Spring Boot application owns the local workflows. PostgreSQL 17 persists records through Flyway migrations. Next.js proxies browser requests to the REST API so login and CSRF use the same origin.

- [Property Agent requirements and competitor benchmark](docs/Property_Agent_Requirements.md)
- [Kaizen integration guide](docs/Integration.md)
- [Windows setup and acceptance walkthrough](#windows-setup)

The ZIP includes source, migrations, synthetic Doha and Dubai records, OpenAPI client types, and a reproducible API smoke test. Workflows connecting to the wider Kaizen application use local fixtures or read-only projections. The local accounts share the password Shriya chooses. This is a loopback-only development setup.

## Windows setup

### 1. Install prerequisites

| Prerequisite | Check in PowerShell |
|---|---|
| JDK 25, for example Eclipse Temurin | `java -version` and `javac -version` |
| Apache Maven 3.9.x | `mvn -v` should report Java 25 |
| Node.js 24 LTS (npm included) | `node -v` and `npm -v` |
| Docker Desktop with the Compose plugin **or** PostgreSQL 17 already installed | `docker compose version` or open pgAdmin |
| VS Code and Spring Tool Suite 4 | Optional editors |
| Python 3.10+ | Optional API smoke test |

Set Windows user variable `JAVA_HOME` to the JDK directory and add `%JAVA_HOME%\bin` to Path. Open a new terminal afterward. Run `where.exe java` if the terminal still uses an old JDK and place the JDK 25 entry above it. Confirm Maven also detects JDK 25.

Extract the ZIP and open the `kaizen-property-agent` folder, which contains `compose.yaml`.

### 2. Start PostgreSQL

**Option A. Docker Desktop**

Open Docker Desktop. In a PowerShell window at the project root:

```powershell
Copy-Item .env.example .env
notepad .env
docker compose up -d --wait postgres
docker compose ps
```

Replace the DB password in `.env` before the first start. Docker listens on `127.0.0.1:5434`. The named volume persists between starts. Changing `.env` after the first start requires changing the existing database user's password in PostgreSQL as well.

**Option B. Existing PostgreSQL 17**

In pgAdmin, connect as the PostgreSQL administrator and open Query Tool against the default `postgres` database. Run these statements individually. Choose a local password, escaping any single quote by doubling it in SQL.

```sql
CREATE ROLE kaizen_agent WITH LOGIN PASSWORD 'your-local-database-password';
CREATE DATABASE kaizen_agent OWNER kaizen_agent;
```

Set the backend JDBC URL to port `5432` if that is the port shown in pgAdmin. The application's account must own this dedicated database for Flyway to create the schema.

### 3. Start Spring Boot

In PowerShell at the project root, configure the settings for the terminal running Spring Boot.

```powershell
$env:SPRING_PROFILES_ACTIVE = "demo"
$env:KAIZEN_DB_URL = "jdbc:postgresql://127.0.0.1:5434/kaizen_agent"
$env:KAIZEN_DB_USER = "kaizen_agent"
$env:KAIZEN_DB_PASSWORD = "your-local-database-password"
$env:KAIZEN_DEMO_PASSWORD = "choose-a-local-demo-password"
Set-Location backend\kaizen-api
mvn spring-boot:run
```

Use the same DB password as Step 2. Choose a demo password of at least 12 characters. PowerShell environment variables are per terminal. The first startup downloads Maven dependencies and Flyway creates and seeds the tables. Wait until Spring reports it has started on port `8081`.

For STS4, import `backend/kaizen-api` using **Existing Maven Projects**. In **Run Configurations → Spring Boot App → Environment**, set the five variables above. Select JDK 25 and run `com.kaizen.pma.KaizenApplication`. Avoid committing IDE run configurations with passwords.

### 4. Start Next.js

In a new PowerShell window at the project root:

```powershell
Set-Location apps\management-portal
Copy-Item .env.local.example .env.local
npm ci
npm run dev
```

Open [the Property Agent portal](http://127.0.0.1:3001). Use username **shriya** and the demo password chosen in Step 3. Start here rather than the deployed prototype. Use `127.0.0.1` consistently so the browser uses the expected session cookie.

| URL | Purpose |
|---|---|
| [127.0.0.1:3001](http://127.0.0.1:3001) | Next.js workspace |
| [127.0.0.1:8081/swagger-ui.html](http://127.0.0.1:8081/swagger-ui.html) | Interactive Spring API documentation |
| [127.0.0.1:8081/v3/api-docs](http://127.0.0.1:8081/v3/api-docs) | Raw OpenAPI document |

Swagger can show the authenticated endpoints and their payloads. For authenticated local requests, the smoke test below handles the session and CSRF exchange. When a DTO or endpoint changes, start Spring Boot and run `npm run api:types` to regenerate the TypeScript contract, then run `npm run typecheck`.

### 5. Optional local AI with Ollama

The assistant works immediately with English and Arabic templates. To enable generation with a local model, install Ollama and pull a model:

```powershell
ollama pull qwen2.5:3b
ollama list
```

Keep Ollama running. In the Spring Boot terminal, stop the app with Ctrl+C, set the variables and relaunch it:

```powershell
$env:KAIZEN_OLLAMA_URL = "http://127.0.0.1:11434"
$env:KAIZEN_OLLAMA_MODEL = "qwen2.5:3b"
mvn spring-boot:run
```

The AI panel labels the response as an Ollama draft, a template, or a fallback after model failure. Model files require disk space and inference speed depends on the laptop. The default map uses online OpenStreetMap tiles for local evaluation. Set `NEXT_PUBLIC_MAP_TILE_URL=` for map pins on a plain background, or configure an approved tile service and matching attribution. Restart Next.js after any change.

### 6. Acceptance walkthrough

1. Sign in as `shriya`. Open **Property Explorer**. Focus Doha / Lusail or Dubai, change bedroom and portfolio filters, click a card and a pin, save a property, and open its full details.
2. Open **Broker Directory**. Search by licence, agent or agency. Check owner and tenant ratings independently. View the offered owner mandate and accept it.
3. In **Vacancy Reduction**, complete a vacant unit's cleaning, MEP and inspection checklist. Verify that occupancy stays vacant.
4. In **Leasing & Onboarding**, create and qualify an enquiry for `WB-0904` at West Bay Residences. Schedule a viewing linked to the enquiry. Record the outcome, then submit an offer. A signed-in owner must accept the offer through the review API before onboarding can move to the leasing handoff.
5. For a listing, create a draft for `WB-0904` and submit it to Company Admin. The sample owner mandate, checklist and advertisement review reference for that property allow the handoff. A signed-in company admin approves publication to the local register. The shared public listing channel is a separate integration.
6. Open **AI Assistant**, choose a property and task, switch output to Arabic and generate a draft. Edit or copy the result. Check that generating a draft leaves the linked workflow unchanged.
7. Open **Notifications** and mark a due item read. Reload to confirm persistence.
8. Sign out and try `omar` to see a different assigned portfolio. The `pending` account can submit a licence and is blocked from creating a property until a company admin verifies a current licence.

**Reproducible API test**

Run against a disposable demo database with its original fixtures. It adds test records. Keep Spring Boot running and run this from the project root in a third PowerShell terminal:

```powershell
$env:KAIZEN_DEMO_PASSWORD = "the-same-password-as-the-backend"
py -3 scripts\smoke.py
```

To test the browser proxy too, run Next.js and set `$env:KAIZEN_SMOKE_ORIGIN = "http://127.0.0.1:3001"` before running the same script. A second run adds another set of test records. Review calls in the script sign in separately as agent, owner and admin. The owner and admin accounts are API fixtures and use the same local demo password.

## Everyday commands

```powershell
# With the API terminal open in backend\kaizen-api
mvn clean package
java -jar target\kaizen-api-1.0.0.jar

# In apps\management-portal
npm run typecheck
npm run build
npm run start

# From the project root, stop the database while retaining its data
docker compose stop postgres
```

| Symptom | What to check |
|---|---|
| Sign-in page says API unavailable | Start Spring Boot and confirm port 8081. If you changed it, update `KAIZEN_API_ORIGIN` in `.env.local` and restart Next. |
| API login works but browser reports a 403 | Use the matching loopback host and scheme. Keep `KAIZEN_SECURE_COOKIE` false for local HTTP. The client fetches a fresh CSRF token for every write. |
| `release version 25 not supported` | `mvn -v` is using the wrong JDK. Fix `JAVA_HOME`, reopen the terminal and check STS's run JRE separately. |
| Flyway connection refused | Check that PostgreSQL is running and that port 5434 for Docker or the pgAdmin port matches the JDBC URL. |
| Database password authentication fails | Check terminal variables. An existing Docker volume keeps the PostgreSQL role password originally created. |
| Port 3001 is busy | Run `npx next dev --hostname 127.0.0.1 --port 3002` and open the new URL. |
| Map appears without roads | The map pins and cards can work without network tiles. Check the tile provider URL, connectivity and attribution. |
| Assistant uses templates | This is the default. Enable Ollama and confirm the exact model name in `ollama list`. |
| Some portal labels remain English in RTL mode | Arabic navigation and draft output are included. Product-wide Arabic content and QA are part of the integration backlog. |
