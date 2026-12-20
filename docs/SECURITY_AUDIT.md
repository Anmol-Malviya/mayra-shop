# Security Audit — MAYRA ETHNIC (Phase 6.1)

## Verified Controls
- **Payment Signature Verification**: HMAC-SHA256 verified with `crypto.timingSafeEqual` against `orderId|paymentId` and `RAZORPAY_KEY_SECRET`.
- **Webhook Signature Verification**: HMAC-SHA256 verified with `crypto.timingSafeEqual` against exact raw `Buffer` request body and `RAZORPAY_WEBHOOK_SECRET`.
- **Authoritative Reconciliation**: `POST /payments/verify` fetches the payment from Razorpay server-side and validates order ID, amount (paise), currency, and status before marking an order `captured`.
- **State Machine Protection**: `canApplyPaymentEvent` blocks `payment.failed` and duplicate `payment.captured` from downgrading `captured`, `partially_refunded`, `refunded`, or `disputed` orders.
- **Order Ownership & Cancellation**: `POST /payments/create-order` and `POST /payments/verify` enforce `order.userId === userId` and reject `cancelled` orders (`409 ORDER_CANCELLED`).
- **Frontend Integrity**: Checkout never trusts callback payload alone; it validates the verification response contract and refreshes authoritative order status from `GET /orders/:id`.
- **Secrets Handling**: No live Razorpay credentials or secrets committed or logged.

## Remaining Items
- Interactive Razorpay test-mode payment and live webhook delivery roundtrip still required before production launch.
- Rate limiting and alerting on repeated `WEBHOOK_PROCESSING_ERROR` or `ORDER_STATE_CONFLICT` responses should be configured in production monitoring.
