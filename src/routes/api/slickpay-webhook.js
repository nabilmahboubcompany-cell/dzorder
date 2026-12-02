import { createFileRoute } from "@tanstack/react-router";
import { secrets } from "base44:runtime";
import { getSlickpayInvoice } from "@/lib/slickpay.server";
import { activatePaidSubscription } from "@/lib/subscription.server";

export const Route = createFileRoute("/api/slickpay-webhook")({
  server: {
    handlers: {
      POST: async ({ request, context }) => {
        const raw = await request.text();
        const secret = String(secrets.get("SLICKPAY_SECRET_KEY") || "").trim();
        const signature = request.headers.get("x-slickpay-signature") || request.headers.get("x-signature");
        const token = new URL(request.url).searchParams.get("token") || "";

        let payload = {};
        try {
          payload = JSON.parse(raw || "{}");
        } catch {
          return Response.json({ success: false, message: "invalid payload" }, { status: 400 });
        }

        // A webhook is trusted only when it proves knowledge of the shared
        // secret: the token we put in the webhook URL, an HMAC of the body, or
        // the `webhook_signature` SlickPay echoes back with the invoice.
        let verified = !secret;
        if (secret && token && token === secret) verified = true;

        if (!verified && secret && signature) {
          const key = await crypto.subtle.importKey(
            "raw",
            new TextEncoder().encode(secret),
            { name: "HMAC", hash: "SHA-256" },
            false,
            ["sign"],
          );
          const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw));
          const expected = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
          verified = expected === signature.trim().toLowerCase().replace(/^sha256=/, "");
        }

        if (!verified && secret) {
          const echoed = payload?.webhook_signature || payload?.signature || payload?.data?.webhook_signature;
          if (echoed && String(echoed) === secret) verified = true;
        }

        if (!verified) {
          return Response.json({ success: false, message: "invalid signature" }, { status: 401 });
        }

        const data = typeof payload.data === "string" ? safeParse(payload.data) : payload.data || {};
        const invoiceId = payload.id ?? payload.invoice ?? data?.id ?? payload.invoice_id;
        if (!invoiceId) return Response.json({ success: false, message: "missing invoice" }, { status: 400 });

        // The webhook body is never trusted: the invoice is re-read from SlickPay.
        const invoice = await getSlickpayInvoice(invoiceId).catch(() => null);
        if (!invoice?.paid) return Response.json({ success: true, paid: false });

        const db = context.getBase44().asServiceRole.entities;
        const orders = await db.Order.filter({ payment_reference: String(invoiceId) });
        const order = (Array.isArray(orders) ? orders : orders?.items ?? [])[0];
        if (!order) {
          // Not an order: it may be a seller subscription invoice.
          const records = await db.PaymentRecord.filter({ reference: String(invoiceId) });
          const payment = (Array.isArray(records) ? records : records?.items ?? [])[0];
          if (!payment) return Response.json({ success: true, matched: false });
          if (payment.status !== "approved") {
            await activatePaidSubscription(db, payment, {
              note: "دفع إلكتروني مؤكد",
              base44: context.getBase44(),
            });
          }
          return Response.json({ success: true, paid: true, subscription: true });
        }
        if (order.payment_status === "paid") return Response.json({ success: true, paid: true });

        await db.Order.update(order.id, {
          payment_status: "paid",
          payment_provider: "slickpay",
          paid_at: new Date().toISOString(),
        });
        await db.Notification.create({
          store_id: order.store_id,
          title: "تم استلام دفع إلكتروني",
          message: `الطلب ${order.order_number} دُفع عبر CIB / الذهبية`,
          type: "payment_verified",
          link: `/orders/${order.id}`,
        });

        return Response.json({ success: true, paid: true });
      },
    },
  },
});

function safeParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}