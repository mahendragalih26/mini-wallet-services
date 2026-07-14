# API & Swagger

Open interactive docs after `npm run start:dev`:

**http://localhost:3000/docs**

Click **Authorize**, paste `Bearer <accessToken>` (or just the token depending on Swagger UI version).

## Endpoints

| Method | Path | Auth | Role | Purpose |
|--------|------|------|------|---------|
| POST | `/auth/register` | public | - | create USER |
| POST | `/auth/login` | public | - | JWT pair |
| POST | `/auth/refresh` | public | - | rotate tokens |
| POST | `/wallets` | JWT | USER/ADMIN | create wallet |
| GET | `/wallets/me` | JWT | USER/ADMIN | list my wallets |
| GET | `/wallets/:id/balance` | JWT | owner/ADMIN | cached balance |
| POST | `/wallets/:id/deposit` | JWT | owner | top up |
| POST | `/wallets/:id/withdraw` | JWT | owner | withdraw |
| POST | `/transfers` | JWT | USER/ADMIN | ACID transfer |
| GET | `/transactions` | JWT | USER/ADMIN | history |
| GET | `/admin/wallets` | JWT | ADMIN | all wallets |

## Happy-path curl

```bash
# 1) Register
curl -s -X POST localhost:3000/auth/register \
  -H 'content-type: application/json' \
  -d '{"email":"alice@example.com","password":"Password123!"}'

# 2) Create wallet (paste accessToken)
TOKEN=...
curl -s -X POST localhost:3000/wallets \
  -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{"currency":"IDR"}'

# 3) Deposit
WALLET=...
curl -s -X POST localhost:3000/wallets/$WALLET/deposit \
  -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{"amount":"10000.00","idempotencyKey":"dep-001","description":"salary"}'

# 4) Transfer
curl -s -X POST localhost:3000/transfers \
  -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{"fromWalletId":"...","toWalletId":"...","amount":"1500.00","idempotencyKey":"trf-001"}'
```

## Error shape

Domain errors map to HTTP via `DomainExceptionFilter`:

```json
{
  "statusCode": 400,
  "code": "INSUFFICIENT_FUNDS",
  "message": "Insufficient wallet balance"
}
```

Useful codes: `NOT_FOUND`, `CONFLICT`, `UNAUTHORIZED`, `FORBIDDEN`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `OPTIMISTIC_LOCK`.

## DTOs + validation

Presentation DTOs use `class-validator` + Swagger decorators. Global `ValidationPipe` with `whitelist: true` strips unknown fields — practice this on every Nest API.
