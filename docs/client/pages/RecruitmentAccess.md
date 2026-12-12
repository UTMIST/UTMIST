# Recruitment access

Reviewers need website admin access, an active Misty member link, and an
explicit Misty grant for each hiring department they review. The server uses
the linked Misty person ID from the signed-in session and checks grants on
every list, detail, notes, and resume request. Misty admin level, executive
membership, and feature flags confer no review permission.

## Department and posting contract

The website owns `recruitment_departments`. Use permanent lowercase ASCII IDs
of up to 64 characters (letters, digits, and single hyphens between segments).
Keep an ID stable when its display name changes. Retire IDs without reusing them.
Posting management in [#378](https://github.com/UTMIST/UTMIST/issues/378)
should assign this ID to `Jobs.department_id` on every new hiring posting.
The legacy column is nullable so the migration preserves existing postings
without assigning applicant visibility by guesswork. Applicants inherit the
department through their existing Jobs foreign key. Applications without an
assigned posting department are withheld from staff review.

The browser roles cannot access Applicants directly, edit Jobs, manage grants,
or read review attachments. The staff view and notes function are available to
the website's server key. The list query scopes results before counting and
paginating. The notes update checks the posting department in the same
transaction as the write. A requested application in another department is
indistinguishable from a missing one.

## Assign or revoke access

1. Confirm the website's exact department ID and the reviewer's linked Discord
   account. Misty administrators with the `superuser` level manage assignments.
2. Run `/recruitment-access grant user:<member> department:<id>` in Discord.
   Run `/recruitment-access revoke user:<member> department:<id>` to remove the
   grant. Both commands reply privately. [Misty directory contract](https://github.com/UTMIST/Misty/blob/staging/services/team-tracking/docs/API.md#recruitment-access)
3. Set or confirm website admin separately through the platform's existing
   operator process. The migration protects the website admin field against
   browser writes.

## Verify in an isolated environment

Apply the website migration to an isolated copy of the reviewed schema.
Configure the matching Misty gateway environment and add `recruitment:read`
to the existing website backend key. Seed synthetic applicants in two
departments and grant the test reviewer one department. Verify the list, counts,
detail, notes, and resume. Repeat with the other department, an ordinary website
member, and a revoked grant. [Gateway provisioning](https://github.com/UTMIST/Misty/blob/staging/services/gateway/docs/DEPLOYMENT.md#website-recruitment-access)

The resume endpoint streams PDFs from the private `recruitment-resumes`
bucket through the same authorization check. A trusted upload process can
record a key of the form `<application-id>/<file-uuid>.pdf` on its application.
Use that contract for the upload/linking work in
[#388](https://github.com/UTMIST/UTMIST/issues/388).

Run the policy regression test against a blank throwaway Postgres database
with `psql -v ON_ERROR_STOP=1 -f client/supabase/tests/recruitment_access.sql`.
The script builds a synthetic legacy schema and checks browser denial, isolated
file policy, scoped reads and updates, and preservation of unassigned rows.
W1 and Platform review the migration and guards before rollout.
