export function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "https://beyondlgtm.najjarammar.workers.dev";
}

export function JsonLd({ data }: { data: unknown }) {
  const jsonLd = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />;
}

export interface JsonLdOrganization {
  "@context"?: string;
  "@type": string;
  name: string;
  url?: string;
  logo?: string;
  sameAs?: string[];
  description?: string;
}

export interface JsonLdWebSite {
  "@context": string;
  "@type": string;
  name: string;
  url: string;
}

export interface JsonLdCourse {
  "@context": string;
  "@type": string;
  name: string;
  description: string;
  provider: JsonLdOrganization;
  courseMode: string;
  educationalLevel: string;
}
