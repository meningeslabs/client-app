# Contract & legal review checklist

Use this checklist before treating any agreement or legal page as final. The application produces a reviewable template; it is not a substitute for legal advice.

## Company identity
- [ ] Registered legal name confirmed and entered in `COMPANY_LEGAL_NAME`.
- [ ] Registered office / contract address confirmed in `COMPANY_ADDRESS`.
- [ ] GSTIN verified (if applicable) in `COMPANY_GSTIN`.
- [ ] Jurisdiction for courts confirmed in `COMPANY_JURISDICTION`.
- [ ] Support/notice email confirmed in `COMPANY_SUPPORT_EMAIL`.
- [ ] Authorised signatory name confirmed in `COMPANY_SIGNATORY_NAME`.
- [ ] Authority of the person(s) publishing agreements documented.

## Contract mechanics
- [ ] Offer scope, deliverables, exclusions and acceptance criteria reviewed.
- [ ] Advance/balance split, GST treatment, invoicing and refund wording reviewed.
- [ ] Revision rounds, additional revision fee, definition, submission and response targets reviewed.
- [ ] New-feature vs revision vs defect handling reviewed.
- [ ] Maintenance, support hours, usage limits, third-party costs and suspension reviewed.
- [ ] IP ownership/licence wording reviewed.
- [ ] Confidentiality, data protection, liability, force majeure and dispute clauses reviewed.
- [ ] Governing law and jurisdiction confirmed.
- [ ] Electronic execution wording reviewed.

## Electronic signatures
- [ ] Reading the full agreement and two explicit consents are required (implemented).
- [ ] Server-generated UTC timestamp is authoritative (implemented).
- [ ] Signature is bound to the contract version and SHA-256 content hash (implemented).
- [ ] Inserted company signature image is clearly distinguished from a verified e-signature (implemented).
- [ ] Client signature uses an authenticated session (`authenticated_session`), not a claimed biometric event (implemented).
- [ ] Decide whether Indian law / the counterparty / value requires a stronger e-signature or Aadhaar eSign provider.
- [ ] Confirm audit-record retention and evidentiary needs with counsel.
- [ ] Confirm whether an IP address or additional device evidence should be recorded, and disclose it.
- [ ] Confirm consent to electronic delivery and records.

## Privacy & data
- [ ] Privacy Policy matches actual processing, subprocessors and retention.
- [ ] Call recording/transcript handling and consent documented per deployment.
- [ ] Data-principal request and grievance contact defined.
- [ ] Cross-border processing reviewed.
- [ ] Applicable Indian data-protection requirements reviewed.

## Consumer, tax and platform terms
- [ ] Consumer-protection implications reviewed (if serving consumers).
- [ ] GST invoicing and place-of-supply treatment reviewed.
- [ ] Terms of use, acceptable use, suspension and cancellation reviewed.
- [ ] Email/notification consent reviewed.

## Sign-off
- [ ] Reviewed by qualified Indian legal counsel.
- [ ] Version/date recorded and published in the admin portal.
- [ ] Re-review scheduled when services, pricing or law change.
