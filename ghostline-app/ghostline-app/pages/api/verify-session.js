import Stripe from "stripe";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const { session_id } = req.query;
  if (!session_id) return res.status(400).json({ error: "Missing session_id." });

  if (!process.env.STRIPE_SECRET_KEY) {
    return res.status(500).json({ error: "Billing isn't configured yet." });
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

  try {
    const session = await stripe.checkout.sessions.retrieve(session_id);
    const paid = session.payment_status === "paid" || session.status === "complete";
    return res.status(200).json({ paid: Boolean(paid) });
  } catch (err) {
    console.error("verify-session error:", err);
    return res.status(200).json({ paid: false });
  }
}
