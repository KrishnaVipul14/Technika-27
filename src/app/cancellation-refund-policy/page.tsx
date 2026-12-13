import { BreadcrumbsSchema } from "@/components/structured-data";
import { festivalContact } from "@/lib/festival-contact";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/cancellation-refund-policy");

export default function CancellationRefundPolicyPage() {
  return (
    <div className="inner-page legal-page">
      <BreadcrumbsSchema path="/cancellation-refund-policy" />
      <div className="shell legal-shell">
        <header className="inner-hero centered">
          <h1>Cancellation &amp; Refund Policy</h1>
          <p>Technika ’27 · BIT Patna</p>
        </header>
        <article className="legal-card parchment-sheet">
          <p>The Razorpay merchant for Technika ’27 is <strong>{festivalContact.merchantName}</strong>.</p>

          <h2>Completed registrations</h2>
          <p>Completed registrations are <strong>non-refundable</strong>, including if you cancel or cannot attend.</p>

          <h2>Duplicate charges</h2>
          <p>If you were charged twice for the same registration, contact us so we can verify both transactions. An eligible refund should reach your original payment method within <strong>5–7 business days from refund initiation</strong>.</p>

          <h2>Failed payments</h2>
          <p>If your account was debited and no order was generated, the debit is expected to reverse within <strong>5–7 business days from the transaction date</strong>. Contact support if the reversal has not appeared after that period.</p>

          <h2>Payment support</h2>
          <p>Email <a href={`mailto:${festivalContact.email}`}>{festivalContact.email}</a> or call {festivalContact.supportName} at <a href={festivalContact.supportPhoneHref}>{festivalContact.supportPhone}</a>. Include your registration email, transaction date and amount, Razorpay payment and order IDs if available, and the bank transaction reference or UPI UTR. For duplicate charges, include the references for both debits.</p>
        </article>
      </div>
    </div>
  );
}
