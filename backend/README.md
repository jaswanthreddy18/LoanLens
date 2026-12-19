# LoanLens API

LoanLens backend uses Express and JavaScript with MongoDB through Mongoose. `src/server.js` contains the Express setup, CORS configuration, MongoDB connection startup, authentication middleware, and API route wiring. Controllers handle each feature; EMI and amortization calculations live in `src/services/loan.service.js`.

## Run locally

1. Copy `.env.example` to `.env` and set `MONGODB_URI` and `JWT_ACCESS_SECRET`.
2. Install dependencies and start MongoDB.
3. Run:

```sh
npm install
npm run dev
```

The API listens on port `3001` by default. Set `PORT` to change it and `FRONTEND_ORIGIN` to change the allowed browser origin. The frontend's Vite server proxies `/api` requests to this API.
