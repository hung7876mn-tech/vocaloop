# Vocabulary API

NestJS backend for the vocabulary learning app.

## Local Development

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env` and fill in the values.

3. Start the API:

```bash
npm run start:dev
```

The local API listens on `http://localhost:3000` by default.

## Production

Build command:

```bash
npm install && npm run build
```

Start command:

```bash
npm run start:prod
```

Required environment variables are listed in `.env.example`. `MEGALLM_API_KEY` is required in production so the AI features can start correctly.

For the first Render deploy, `DB_SYNCHRONIZE=true` lets TypeORM create tables automatically. After the schema is created and the app is stable, consider setting it to `false` and using migrations for safer production changes.
