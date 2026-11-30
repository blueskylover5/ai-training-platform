# ADR 0009: Member accounts with an email address and a password

- **Status:** Accepted, amended 2026-12-01 (expert logins; see the amendment at the end)
- **Date:** 2026-11-30
- **Design reference:** system design v3.2, §6 (`ACC-01` to `ACC-07`), §10 (`SEC-01`, `SEC-04`, `SEC-05`)

## Context

The owner asked for a page where visitors chat with experts, and for registration and login before anyone can chat. The design planned sign-in by magic link or passkey (`SEC-01`). A magic link needs email delivery to any address, and Resend can only send to the owner's own address until our domain is verified (§13). Asked on 30 November 2026, the owner chose **email and password**, which works without any outside setup.

## Decision

- **Sign-up (`ACC-01`):** name, email and password. The email is stored lowercased and must be unique. A hidden field turns bots away, as on the contact form.
- **Passwords (`ACC-02`):** 10 to 128 characters, stored only as salted scrypt hashes from Node's own `crypto` (cost 2^15, block size 8). Each hash records its settings, so the cost can rise later without breaking older hashes. No new dependency.
- **Sessions (`ACC-03`):** database sessions, as the Next.js authentication guide recommends. The cookie (`atre_session`: HttpOnly, SameSite=Lax, Secure in production) holds a random 256-bit token; the database keeps only its SHA-256 hash. A session lasts 30 days from logging in. Logging out deletes it.
- **Reading the session:** one function, `currentUser()` in `src/accounts/current.ts`, read once per request. Every page, Server Action and route handler that shows or changes private data calls it itself. With Cache Components, reading the cookie happens behind `<Suspense>`: the header's account links stream in while the rest of each page stays static.
- **Limits (`ACC-04`):** in any 15 minutes, at most 5 wrong passwords for one account and 10 from one network address; at most 5 new accounts per address per hour. Network addresses and emails in `auth_attempts` are stored only as hashes mixed with `CONTACT_HASH_SECRET`. A wrong email and a wrong password get the same answer and take about as long.
- **Forgotten passwords (`ACC-06`):** until reset emails exist, the owner sets a temporary password on `/admin/accounts` and sends it privately. Setting one signs the person out everywhere.
- **Not yet (`ACC-07`):** email verification, reset emails and deleting your own account. They need email delivery to any address (Resend with a verified domain) and a privacy policy (`SEC-05`).

## Consequences

- We now hold personal data: names, email addresses and password hashes. The privacy policy (§13) must cover them before the site is promoted.
- Without email verification, anyone can sign up with an address that isn't theirs. Nothing is sent to that address, so the harm is limited to a wrong name in an expert's inbox.
- A forgotten password needs the owner's help until reset emails exist.
- Sessions can't be stolen from a copy of the database, because only token hashes are stored.

## Amendment (2026-12-01): the owner creates expert logins

At the owner's request, experts don't sign up. On `/admin/accounts` the owner picks an expert, types an email, and types a password or leaves it empty to have one made up (shown once). The account is created as that expert's login straight away (`ACC-08`). The expert logs in on `/login` like anyone else and lands on their Messages page. Linking an existing account to an expert still works.

On 1 December 2026 the owner chose to allow passwords as short as 4 characters for these expert logins (`accountConfig.expertPasswordMinChars`), to use one simple password for the experts. Members signing up still need 10. **Risk, accepted by the owner:** a short password is easy to guess, and an expert's login can read all of that expert's chats with members. The limit of 5 wrong passwords per account per 15 minutes (`ACC-04`) slows guessing but doesn't stop a guess as common as `1234`. Raising `expertPasswordMinChars` and setting new passwords on `/admin/accounts` undoes it.
