import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SetupStep } from "@/features/setup/setup-pages";
import { STEPS, stepBySlug } from "@/features/setup/steps";

interface Props {
  params: Promise<{ step: string }>;
}

export function generateStaticParams() {
  return STEPS.map((step) => ({ step: step.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const step = stepBySlug((await params).step);
  return { title: step ? `${step.label} · School setup` : "School setup" };
}

export default async function Page({ params }: Props) {
  const step = stepBySlug((await params).step);
  if (!step) notFound();
  return <SetupStep step={step.key} />;
}
