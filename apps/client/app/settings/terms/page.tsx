import type { Metadata } from "next";
import { getCompanyDetails } from "@meninges/db/server";
import { LegalDocument } from "../legal-document";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  const company = getCompanyDetails();
  const entity = company.legalName || "Meninges Labs";
  const jurisdiction = company.jurisdiction || "India";

  return (
    <LegalDocument
      title="Terms & Conditions"
      updated="1 December 2026"
      intro={`These terms govern your use of the ${entity} client workspace at app.meningeslabs.com and of the services offered through it. By signing in or using the workspace you agree to these terms. Paid engagements are additionally governed by the specific offer and signed project agreement.`}
    >
      <h2>1. About these terms</h2>
      <p>
        The workspace is operated by {entity}
        {company.address ? `, ${company.address}` : ""}. These terms form a binding agreement
        between you (and the business you represent) and {entity}. If you are accepting on behalf
        of a business, you confirm you have authority to bind that business.
      </p>

      <h2>2. The service</h2>
      <p>
        The workspace lets authorised client users review offers, sign agreements, follow projects,
        manage payments and subscriptions, and contact {entity}. The workspace is a client-management
        interface; the scope of any paid engagement is defined in its accepted offer and executed
        agreement, and those documents prevail over these terms in the event of conflict.
      </p>

      <h2>3. Eligibility and accounts</h2>
      <ul>
        <li>You must provide accurate account and business information and keep it current.</li>
        <li>You are responsible for activity performed through your account and for protecting access to your email and devices.</li>
        <li>You confirm that you are authorised to accept offers and sign agreements for your business.</li>
        <li>Workspace access may be limited to members of the relevant business account.</li>
        <li>You must be at least 18 years old to enter into a paid engagement.</li>
      </ul>

      <h2>4. Offers, agreements and scope</h2>
      <p>
        Offers describe scope, pricing, revision limits and timelines. An offer is accepted only when
        recorded by the platform, and a project begins only after the required agreement is executed
        and the verified advance payment is received. Material changes require a new version or a
        written change order. Once signed, an agreement version is immutable.
      </p>

      <h2>5. Payments, taxes and refunds</h2>
      <ul>
        <li>Amounts are stated in Indian Rupees. Applicable GST and other taxes are shown separately where required.</li>
        <li>Payments are processed by Razorpay and verified server-side. A payment is successful only when the verified record is updated.</li>
        <li>Advance, balance and recurring fees are due as described in the offer and agreement.</li>
        <li>Undisputed overdue amounts may result in suspension after notice, as described in the agreement.</li>
      </ul>
      <p>
        <strong>Refunds.</strong> Advance payments reserve capacity and are generally non-refundable
        once work has begun. Where a project is cancelled before work starts, any refund is at the
        discretion of {entity} and is processed to the original payment method through Razorpay,
        less any third-party costs already incurred. Fees for work completed are not refundable.
        Requests can be sent to the support contact below.
      </p>

      <h2>6. Recurring and subscription services</h2>
      <p>
        Subscriptions for AI agents and other managed services renew at the interval and price shown
        in the workspace. Renewal reminders appear before expiry. Non-payment may result in the
        service entering a grace period, expiring, or being suspended. You may cancel a subscription
        from the workspace before its next renewal; cancellation stops future renewals but does not
        refund the current period.
      </p>

      <h2>7. Service availability</h2>
      <p>
        We aim to keep the workspace available and accurate but do not warrant uninterrupted access.
        Maintenance, provider outages and events beyond reasonable control may affect availability.
        Live project, payment and call information requires an internet connection; offline access is
        limited to the application shell and an explanatory fallback page.
      </p>

      <h2>8. Acceptable use</h2>
      <ul>
        <li>Do not attempt to access another client&apos;s data or interfere with the platform&apos;s security.</li>
        <li>Do not use the service for unlawful, deceptive or harmful activity.</li>
        <li>Do not upload malicious code or content you do not have the right to share.</li>
        <li>Do not misuse AI voice or messaging services, including for spam or unlawful automated calls.</li>
      </ul>

      <h2>9. Your content and intellectual property</h2>
      <p>
        You retain ownership of the business information and materials you upload, and grant {entity}
        a licence to use them to provide the services. Ownership of project deliverables is set out
        in the executed project agreement. The platform, brand, reusable components and underlying
        technology remain the property of {entity} or its licensors.
      </p>

      <h2>10. Third-party services</h2>
      <p>
        The workspace relies on third-party providers for hosting, authentication, payments, AI and
        communications. Their availability and terms are outside our control. Where a third-party
        outage affects the service, we will make reasonable efforts to restore it.
      </p>

      <h2>11. Suspension and termination</h2>
      <p>
        We may suspend or terminate workspace access for material breach, unlawful use, security risk
        or non-payment, following notice where reasonable. You may request cancellation of a service
        as described in the applicable agreement. Fees for completed work and committed third-party
        costs remain payable after termination.
      </p>

      <h2>12. Disclaimers</h2>
      <p>
        Except as expressly stated in an executed agreement, the workspace is provided on an
        &quot;as is&quot; and &quot;as available&quot; basis. We do not warrant that the workspace will
        be error-free or that any AI-generated output will be accurate or suitable for a particular
        purpose; AI outputs are drafts that require human review.
      </p>

      <h2>13. Limitation of liability</h2>
      <p>
        To the extent permitted by law, {entity} is not liable for indirect or consequential loss, or
        for loss of profit, data or goodwill. Liability for a paid engagement is limited as set out in
        its executed agreement. Nothing in these terms excludes liability that cannot lawfully be
        excluded.
      </p>

      <h2>14. Indemnity</h2>
      <p>
        You agree to indemnify {entity} against claims arising from your breach of these terms, your
        content, or your unlawful use of the service, to the extent permitted by law.
      </p>

      <h2>15. Governing law and disputes</h2>
      <p>
        These terms are governed by the laws of India. Subject to any mandatory consumer protections,
        the courts at {jurisdiction} have exclusive jurisdiction. Before commencing proceedings, the
        parties will attempt in good faith to resolve any dispute through discussion.
      </p>

      <h2>16. Changes to these terms</h2>
      <p>
        We may update these terms; material changes will be reflected with a revised date. Continued
        use of the workspace after an update means you accept the revised terms.
      </p>

      <h2>17. Contact</h2>
      <p>
        Questions about these terms can be sent to{" "}
        {company.supportEmail ? (
          <a href={`mailto:${company.supportEmail}`}>{company.supportEmail}</a>
        ) : (
          "the support contact listed in Settings"
        )}
        {company.supportPhone ? ` or ${company.supportPhone}` : ""}.
      </p>
    </LegalDocument>
  );
}
