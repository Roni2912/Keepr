.PHONY: dev stop clean db-up db-down logs help

PORT ?= 3000

help:
	@echo "make dev      - free the port, clear .next cache, start Postgres, run the app"
	@echo "make stop     - kill whatever is listening on PORT (default 3000)"
	@echo "make clean    - remove the .next build cache"
	@echo "make db-up    - start Postgres (docker-compose)"
	@echo "make db-down  - stop Postgres"
	@echo "make logs     - tail the Next.js dev server log"

# Full startup flow: stop anything on the port -> clear stale cache ->
# make sure Postgres (the "backend") is up -> run Next.js (frontend + API
# routes, one process) in the foreground so its logs stream to this shell.
dev: stop clean db-up
	@echo "==> [4/4] Starting Keepr on port $(PORT) (frontend + API)"
	npm run dev -- -p $(PORT)

stop:
	@echo "==> [1/4] Checking port $(PORT)"
	@PID=$$(ss -ltnp "sport = :$(PORT)" 2>/dev/null | grep -oP 'pid=\K[0-9]+' | head -1); \
	if [ -n "$$PID" ]; then \
		echo "    Port $(PORT) is in use by PID $$PID - stopping it."; \
		kill -9 $$PID; \
		sleep 1; \
	else \
		echo "    Port $(PORT) is free."; \
	fi

clean:
	@echo "==> [2/4] Clearing .next cache"
	@rm -rf .next
	@echo "    Done."

db-up:
	@echo "==> [3/4] Starting Postgres"
	@docker compose --env-file .env.local up -d postgres

db-down:
	@docker compose down

logs:
	@tail -f .next/dev/logs/next-development.log
