import { buildMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site-config";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import { PageHero } from "@/components/site/page-hero";
import { Container, Section } from "@/components/layout/container";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = buildMetadata({
  title: "Contact Trading From Zero Academy",
  description: "How to contact Trading From Zero Academy about content, your account or our products.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "Home", path: "/" }, { name: "Contact", path: "/contact" }]} />
      <PageHero eyebrow="Contact" title="Get in touch" description="We read every message, but we cannot give personal trading or financial advice." />
      <Section>
        <Container className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>General enquiries</CardTitle>
              <CardDescription>Questions about the platform, partnerships or editorial corrections.</CardDescription>
            </CardHeader>
            <CardContent>
              <a className="break-all font-medium text-navy-950 underline underline-offset-4" href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Support</CardTitle>
              <CardDescription>Account, purchase or technical problems. Once accounts are live, include your registered email address.</CardDescription>
            </CardHeader>
            <CardContent>
              <a className="break-all font-medium text-navy-950 underline underline-offset-4" href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>
            </CardContent>
          </Card>
        </Container>
        <Container className="mt-10 max-w-3xl">
          <p className="text-sm leading-relaxed text-slate-500">
            Note: the mailboxes above are configured in the project plan but are not yet active. A web contact form will be added once
            the email service is connected. Please do not send account or payment details by email.
          </p>
        </Container>
      </Section>
    </>
  );
}
