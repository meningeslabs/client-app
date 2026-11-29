import type { Metadata } from "next";
import { getCompanyDetails } from "@meninges/db/server";
import { LegalDocument } from "../legal-document";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  const company = getCompanyDetails();
  return (
    <LegalDocument
      title="Terms & Conditions"
      updated="29 November 2026"
      intro="These terms govern use of the Meninges Labs client workspace at app.meninges.com. Paid projects are additionally governed by the specific offer and signed project agreement."
    >
      <h2>1. The service</h2>
      <p>
        The workspace lets authorised client users review offers, sign agreements, follow projects,
        manage payments and service subscriptions, and contact Meninges Labs. The workspace is a
        client-management interface; the scope of any paid engagement is defined in its accepted
        offer and executed agreement.
      </p>

      <h2>2. Accounts and authority</h2>
      <ul>
        <li>You must provide accurate account and business information and keep it current.</li>
        <li>You are responsible for activity performed through your account and for protecting access to your email and devices.</li>
        <li>You confirm that you are authorised to accept offers and sign agreements for your business.</li>
        <li>Workspace access may be limited to members of the relevant business account.</li>
      </ul>

      <h2>3. Offers, agreements and scope</h2>
      <p>
        Offers describe scope, pricing, revision limits and timelines. An offer is accepted only when
        recorded by the platform, and a project begins only after the required agreement is executed
        and the verified advance payment is received. Material changes require a new version or a
        written change order.
      </p>

      <h2>4. Payments and taxes</h2>
      <ul>
        <li>Amounts are stated in Indian Rupees. Applicable GST and other taxes are shown separately where required.</li>
        <li>Payments are processed by Razorpay and verified server-side. A payment is successful only when the verified record is updated.</li>
        <li>Advance, balance and recurring fees are due as described in the offer and agreement.</li>
        <li>Undisputed overdue amounts may result in suspension after notice, as described in the agreement.</li>
      </ul>

      <h2>5. Recurring services</h2>
      <p>
        Subscriptions for AI agents and other managed services renew at the interval and price shown
        in the workspace. Renewal reminders appear before expiry. Non-payment may result in the
        service entering a grace period, expiring, or being suspended. Deployment controls are
        performed by backend systems, not directly from the browser.
      </p>

      <h2>6. Service availability</h2>
      <p>
        We aim to keep the workspace available and accurate but do not warrant uninterrupted access.
        Maintenance, provider outages and events beyond reasonable control may affect availability.
        Live project, payment and call information requires an internet connection; offline access is
        limited to the application shell and an explanatory fallback page.
      </p>

      <h2>7. Acceptable use</h2>
      <ul>
        <li>Do not attempt to access another client&apos;s data or interfere with the platform&apos;s security.</li>
        <li>Do not use the service for unlawful, deceptive or harmful activity.</li>
        <li>Do not upload malicious code or content you do not have the right to share.</li>
        <li>Do not misuse AI voice or messaging services, including for spam or unlawful automated calls.</li>
      </ul>

      <h2>8. Intellectual property</h2>
      <p>
        Ownership of project deliverables is set out in the executed project agreement. The platform,
        brand, reusable components and underlying technology remain the property of Meninges Labs or
        its licensors.
      </p>

      <h2>9. Suspension and cancellation</h2>
      <p>
        We may suspend or terminate workspace access for material breach, unlawful use, security risk
        or non-payment, following notice where reasonable. You may request cancellation of a service
        as described in the applicable agreement. Fees for completed work and committed third-party
        costs remain payable.
      </p>

      <h2>10. Liability</h2>
      <p>
        To the extent permitted by law, Meninges Labs is not liable for indirect or consequential loss.
        Liability for a paid engagement is limited as set out in its executed agreement. Nothing in
        these terms excludes liability that cannot lawfully be excluded.
      </p>

      <h2>11. Governing law</h2>
      <p>
        These terms are governed by the laws of India, subject to any mandatory consumer protections.
        Jurisdiction and dispute-resolution details must be completed in the contract configuration
        before agreements are published.
      </p>

      <h2>12. Changes and contact</h2>
      <p>
        We may update these terms; material changes will be reflected with a revised date. Questions
        can be sent to the support contact in Settings
        {company.supportEmail ? (
          <> or <a href={`mailto:${company.supportEmail}`}>{company.supportEmail}</a></>
        ) : null}.
      </p>
      <p className="text-[11px] text-muted-foreground">
        These terms are a structured draft and require review under applicable Indian law, including
        contract, electronic-record, consumer-protection and tax requirements, before being relied on
        as final.
      </p>
    </LegalDocument>
  );
}
