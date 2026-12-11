# Thin wrappers around the npm scripts in package.json.
.PHONY: install dev lint format typecheck test build check audit preview db-migrate-local

install:
	npm ci

dev:
	npm run dev

lint:
	npm run lint

format:
	npm run format

typecheck:
	npm run typecheck

test:
	npm test

build:
	npm run build

check:
	npm run check

audit:
	npm run audit:gate

preview: build
	npm run preview

db-migrate-local:
	npm run db:migrate:local
