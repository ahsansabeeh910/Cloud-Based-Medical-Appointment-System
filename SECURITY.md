# Security Policy

## Supported Versions

| Version / Branch | Status | Security Updates |
| :--- | :--- | :--- |
| `main` (`v4-ui-pro-max` / Latest) | Active | Supported |
| `v3-enterprise` | Maintenance | Critical fixes only |
| `v2-nextlevel` | Archived | No longer maintained |
| `v1-college-report` | Academic Snapshot | Frozen reference |

## Built-In Security Architecture

MediConnect incorporates defense-in-depth protections for clinical healthcare data:
- **Two-Tier VPC Isolation:** MongoDB port `27017` is restricted via AWS Security Groups to accept inbound traffic strictly from the Tier-1 Web Server's Private IPv4 CIDR (`/32`).
- **Private Amazon S3 Storage:** Block Public Access is enforced on the S3 bucket; all uploaded prescriptions, generated digital E-Prescriptions, and patient lab reports are retrieved exclusively through **1-hour (3600s) Pre-Signed URLs** (`@aws-sdk/s3-request-presigner`).
- **Scoped AWS IAM Credentials:** Backend programmatic keys are scoped strictly to S3 object operations on the application bucket.
- **Stateless Auth & RBAC:** Passwords are salted and hashed with `bcryptjs` (12 salt rounds), authenticated via JWT Bearer tokens, and enforced by role-based middleware guards (`patient`, `doctor`, `admin`).
- **ABDM / DPDP Consent & Audit Logging:** Doctors cannot inspect a patient's S3 Lab Reports Vault or longitudinal vitals unless the patient explicitly grants consent. Every access and consent event is recorded in `AuditLog`.

## Secret Hygiene Guidelines

- **Never commit** `.env`, `*.pem`, `*.key`, or AWS credential `.csv` files.
- Always configure secrets via `server/.env` (using `server/.env.example` as a template) or AWS IAM Instance Roles.
- Rotate IAM keys immediately if accidental exposure is suspected.

## Reporting a Vulnerability

If you discover a security vulnerability in MediConnect, please **do not** open a public GitHub issue. Instead, report it privately via GitHub Security Advisories on this repository or contact the maintainer (`@ahsansabeeh910`) directly with:
1. A clear description of the vulnerability and affected endpoint/component.
2. Steps to reproduce or proof-of-concept details.
3. Suggested remediation (if known).

We aim to acknowledge reports within 48 hours and release a fix promptly.
