import { planList } from "@/config/pricing";
import { siteConfig } from "@/config/site";
import { isPlaceholder, mailtoHref, phoneHref } from "@/lib/contact";
import { absoluteUrl } from "@/lib/seo";

/**
 * schema.org structured data for the marketing pages. Placeholder values from siteConfig
 * ("[Phone number]") are left out, so nothing unconfirmed reaches search engines.
 */

type SchemaNode = Record<string, unknown>;

export interface FaqEntry {
  question: string;
  answer: string;
}

const ORGANIZATION_ID = absoluteUrl("/#organization");
const WEBSITE_ID = absoluteUrl("/#website");

function graph(...nodes: SchemaNode[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}

function real(value: string): string | undefined {
  return isPlaceholder(value) ? undefined : value;
}

export function organizationNode(): SchemaNode {
  const { phone, email, address, city } = siteConfig.contact;
  const telephone = phoneHref(phone)?.replace(/^tel:/, "");
  const contactEmail = mailtoHref(email) ? email : undefined;

  return {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: siteConfig.name,
    legalName: real(siteConfig.company.legalName),
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icons/icon-512.png"),
    description: siteConfig.description,
    areaServed: { "@type": "Country", name: "Ghana" },
    address: {
      "@type": "PostalAddress",
      streetAddress: real(address),
      addressLocality: city,
      addressCountry: "GH",
    },
    contactPoint:
      telephone || contactEmail
        ? [
            {
              "@type": "ContactPoint",
              contactType: "sales",
              telephone,
              email: contactEmail,
              areaServed: "GH",
              availableLanguage: ["en"],
            },
          ]
        : undefined,
  };
}

function websiteNode(): SchemaNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: absoluteUrl("/"),
    name: siteConfig.name,
    inLanguage: siteConfig.lang,
    publisher: { "@id": ORGANIZATION_ID },
  };
}

function softwareNode(): SchemaNode {
  return {
    "@type": "SoftwareApplication",
    name: siteConfig.name,
    description: siteConfig.description,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: absoluteUrl("/"),
    provider: { "@id": ORGANIZATION_ID },
    offers: planList.map((plan) => ({
      "@type": "Offer",
      name: plan.name,
      price: plan.pricePerStudent,
      priceCurrency: "GHS",
      url: absoluteUrl("/pricing"),
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: plan.pricePerStudent,
        priceCurrency: "GHS",
        unitText: `per student per ${plan.period}`,
      },
    })),
  };
}

function faqNode(faqs: readonly FaqEntry[]): SchemaNode {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

function webPageNode(type: string, path: string, name: string): SchemaNode {
  return {
    "@type": type,
    url: absoluteUrl(path),
    name,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ORGANIZATION_ID },
  };
}

export const homeJsonLd = (faqs: readonly FaqEntry[]) =>
  graph(organizationNode(), websiteNode(), softwareNode(), faqNode(faqs));

export const pricingJsonLd = () => graph(softwareNode());

export const aboutPageJsonLd = () =>
  graph(webPageNode("AboutPage", "/about", `About ${siteConfig.name}`), organizationNode());

export const contactPageJsonLd = () =>
  graph(webPageNode("ContactPage", "/contact", `Contact ${siteConfig.name}`), organizationNode());
