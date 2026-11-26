import { z } from "zod";

import { emailOrGhanaPhone } from "@/lib/validation";

export const contactTopics = [
  { value: "new-school", label: "Bringing my school on board" },
  { value: "pricing", label: "Pricing and billing" },
  { value: "support", label: "Help with our school’s account" },
  { value: "partnership", label: "Partnerships" },
  { value: "media", label: "Press and media" },
  { value: "other", label: "Something else" },
] as const;

export type ContactTopic = (typeof contactTopics)[number]["value"];

const topicValues = contactTopics.map((topic) => topic.value) as [ContactTopic, ...ContactTopic[]];

export function isContactTopic(value: string | null): value is ContactTopic {
  return topicValues.includes(value as ContactTopic);
}

export const MESSAGE_MAX = 2_000;

export const contactSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your name.")
    .max(120, "Your name must be 120 characters or fewer."),
  replyTo: emailOrGhanaPhone("Enter an email address or phone number so we can reply."),
  schoolName: z.string().trim().max(160, "The school name must be 160 characters or fewer."),
  topic: z.enum(topicValues, { error: "Choose what your message is about." }),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more — at least 10 characters.")
    .max(MESSAGE_MAX, "Keep your message under 2,000 characters."),
});

export type ContactMessageInput = z.input<typeof contactSchema>;
export type ContactMessage = z.output<typeof contactSchema>;
export type ContactField = keyof ContactMessageInput;

/** Order of fields on the page — used for the error summary. */
export const contactFieldOrder: readonly ContactField[] = [
  "fullName",
  "replyTo",
  "schoolName",
  "topic",
  "message",
];

export const emptyContactMessage: ContactMessageInput = {
  fullName: "",
  replyTo: "",
  schoolName: "",
  // "" shows the "Choose…" placeholder; the schema rejects it.
  topic: "" as ContactTopic,
  message: "",
};
