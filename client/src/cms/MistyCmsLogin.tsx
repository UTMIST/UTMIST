import Link from "next/link";

export function MistyCmsLogin() {
  return (
    <section>
      <h1>Website CMS</h1>
      <p>Sign in to your website account and link Misty from your profile. Ask your team VP for a CMS role, then open the CMS again.</p>
      <Link href="/profile">Open my profile</Link>
    </section>
  );
}
