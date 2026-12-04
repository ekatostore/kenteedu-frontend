"use client";

import {
  ArrowDown,
  ArrowUp,
  Heading,
  Image as ImageIcon,
  Minus,
  MousePointerClick,
  Trash2,
  Type,
  Upload,
  type LucideIcon,
} from "lucide-react";
import { useState, type ChangeEvent } from "react";

import { cn } from "../lib/cn";
import {
  addBlock,
  BLOCK_TYPES,
  changeBlock,
  imageProblem,
  LIMITS,
  moveBlock,
  removeBlock,
  type Block,
  type BlockProblems,
  type BlockType,
  type NewsletterImage,
} from "../lib/newsletter";

import { Button } from "./button";
import { Field } from "./field";
import { Input } from "./input";
import { Textarea } from "./textarea";

const ICONS: Record<BlockType, LucideIcon> = {
  heading: Heading,
  text: Type,
  image: ImageIcon,
  button: MousePointerClick,
  divider: Minus,
};

export interface BlockEditorProps {
  blocks: Block[];
  onChange: (blocks: Block[]) => void;
  /** Pictures already uploaded, by id (for the thumbnails). */
  images: Record<string, NewsletterImage>;
  /** Uploads a picture; resolves with it, or rejects with a message to show. */
  onUpload: (file: File) => Promise<NewsletterImage & { id: string }>;
  problems?: BlockProblems;
  disabled?: boolean;
}

function AddRow({
  label,
  onAdd,
  disabled,
}: {
  label: string;
  onAdd: (type: BlockType) => void;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      {BLOCK_TYPES.map(({ type, label: name }) => {
        const Icon = ICONS[type];
        return (
          <Button
            key={type}
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => onAdd(type)}
          >
            <Icon aria-hidden="true" /> {name}
          </Button>
        );
      })}
    </div>
  );
}

function PictureBlock({
  block,
  image,
  onPatch,
  onUpload,
  problems,
  disabled,
}: {
  block: Block;
  image: NewsletterImage | undefined;
  onPatch: (patch: Partial<Block>) => void;
  onUpload: BlockEditorProps["onUpload"];
  problems: Partial<Record<keyof Block, string>>;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const inputId = `block-${block.id}-file`;

  function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const wrong = imageProblem(file);
    setProblem(wrong);
    if (wrong) return;
    setBusy(true);
    onUpload(file)
      .then((uploaded) => onPatch({ image: uploaded.id }))
      .catch((failure: unknown) =>
        setProblem(
          failure instanceof Error ? failure.message : "The picture couldn’t be uploaded.",
        ),
      )
      .finally(() => setBusy(false));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-accent-line bg-surface-subtle p-4">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.url}
            alt=""
            width={image.width}
            height={image.height}
            className="h-20 w-auto max-w-40 rounded-lg object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-14 items-center justify-center rounded-lg bg-accent-soft text-accent-ink"
          >
            <Upload className="size-5" />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col font-sans">
          <span className="text-body font-bold text-ink">
            {image ? "Picture added" : "Add a picture"}
          </span>
          <span className="text-caption text-muted">JPEG or PNG up to 5 MB</span>
        </div>
        <label
          htmlFor={inputId}
          className={cn(
            "hover-tint inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-field bg-surface-raised px-4 font-sans text-body-sm font-bold text-ink",
            "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-success",
          )}
        >
          {busy ? "Uploading…" : image ? "Replace" : "Upload"}
          <input
            id={inputId}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            className="sr-only"
            disabled={busy || disabled}
            onChange={choose}
          />
        </label>
      </div>
      {(problem || problems.image) && (
        <p role="alert" className="font-sans text-body-sm text-danger-ink">
          {problem || problems.image}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id={`block-${block.id}-alt`}
          label="Description"
          hint="Read out to people who can’t see pictures."
          optional
          error={problems.alt}
        >
          {(props) => (
            <Input
              {...props}
              maxLength={LIMITS.alt}
              value={block.alt ?? ""}
              disabled={disabled}
              onChange={(event) => onPatch({ alt: event.target.value })}
            />
          )}
        </Field>
        <Field id={`block-${block.id}-caption`} label="Caption" optional error={problems.caption}>
          {(props) => (
            <Input
              {...props}
              maxLength={LIMITS.caption}
              value={block.caption ?? ""}
              disabled={disabled}
              onChange={(event) => onPatch({ caption: event.target.value })}
            />
          )}
        </Field>
      </div>
      <Field id={`block-${block.id}-link`} label="Link when tapped" optional error={problems.link}>
        {(props) => (
          <Input
            {...props}
            type="url"
            inputMode="url"
            placeholder="https://"
            maxLength={LIMITS.url}
            value={block.link ?? ""}
            disabled={disabled}
            onChange={(event) => onPatch({ link: event.target.value })}
          />
        )}
      </Field>
    </div>
  );
}

function BlockFields({
  block,
  images,
  onPatch,
  onUpload,
  problems,
  disabled,
}: {
  block: Block;
  images: Record<string, NewsletterImage>;
  onPatch: (patch: Partial<Block>) => void;
  onUpload: BlockEditorProps["onUpload"];
  problems: Partial<Record<keyof Block, string>>;
  disabled?: boolean;
}) {
  if (block.type === "heading") {
    return (
      <Field id={`block-${block.id}-text`} label="Heading" error={problems.text}>
        {(props) => (
          <Input
            {...props}
            className="font-bold"
            maxLength={LIMITS.heading}
            value={block.text ?? ""}
            disabled={disabled}
            onChange={(event) => onPatch({ text: event.target.value })}
          />
        )}
      </Field>
    );
  }
  if (block.type === "text") {
    return (
      <Field
        id={`block-${block.id}-text`}
        label="Text"
        error={problems.text}
        hint="A blank line starts a new paragraph. **bold**, [words](https://…) for a link, and lines starting with - for a list."
      >
        {(props) => (
          <Textarea
            {...props}
            rows={6}
            maxLength={LIMITS.text}
            value={block.text ?? ""}
            disabled={disabled}
            onChange={(event) => onPatch({ text: event.target.value })}
          />
        )}
      </Field>
    );
  }
  if (block.type === "button") {
    return (
      <div className="grid gap-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        <Field id={`block-${block.id}-label`} label="Button text" error={problems.label}>
          {(props) => (
            <Input
              {...props}
              maxLength={LIMITS.label}
              value={block.label ?? ""}
              disabled={disabled}
              onChange={(event) => onPatch({ label: event.target.value })}
            />
          )}
        </Field>
        <Field id={`block-${block.id}-url`} label="Link" error={problems.url}>
          {(props) => (
            <Input
              {...props}
              type="url"
              inputMode="url"
              placeholder="https://"
              maxLength={LIMITS.url}
              value={block.url ?? ""}
              disabled={disabled}
              onChange={(event) => onPatch({ url: event.target.value })}
            />
          )}
        </Field>
      </div>
    );
  }
  if (block.type === "image") {
    return (
      <PictureBlock
        block={block}
        image={block.image ? images[block.image] : undefined}
        onPatch={onPatch}
        onUpload={onUpload}
        problems={problems}
        disabled={disabled}
      />
    );
  }
  return <hr className="border-line" />;
}

/** The newsletter builder: stacked blocks with move, remove and add. */
export function BlockEditor({
  blocks,
  onChange,
  images,
  onUpload,
  problems = {},
  disabled,
}: BlockEditorProps) {
  const full = blocks.length >= LIMITS.blocks;
  return (
    <div className="flex flex-col gap-4">
      {blocks.length === 0 && (
        <p className="rounded-xl border border-dashed border-line bg-surface-subtle p-6 text-center font-sans text-body-sm text-muted">
          Start with a heading, some text or a picture.
        </p>
      )}
      <ol className="flex flex-col gap-4">
        {blocks.map((block, index) => {
          const name = BLOCK_TYPES.find((item) => item.type === block.type)?.label ?? "Block";
          const Icon = ICONS[block.type];
          const wrong = problems[block.id] ?? {};
          return (
            <li
              key={block.id}
              className={cn(
                "rounded-2xl border bg-surface-raised p-4 sm:p-5",
                Object.keys(wrong).length > 0 ? "border-danger" : "border-line",
              )}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="inline-flex items-center gap-2 font-sans text-label font-bold tracking-wide text-muted uppercase">
                  <Icon aria-hidden="true" className="size-4" />
                  {`${index + 1}. ${name}`}
                </p>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={disabled || index === 0}
                    onClick={() => onChange(moveBlock(blocks, index, -1))}
                  >
                    <ArrowUp aria-hidden="true" />
                    <span className="sr-only">{`Move block ${index + 1} up`}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={disabled || index === blocks.length - 1}
                    onClick={() => onChange(moveBlock(blocks, index, 1))}
                  >
                    <ArrowDown aria-hidden="true" />
                    <span className="sr-only">{`Move block ${index + 1} down`}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-danger-ink"
                    disabled={disabled}
                    onClick={() => onChange(removeBlock(blocks, index))}
                  >
                    <Trash2 aria-hidden="true" />
                    <span className="sr-only">{`Remove block ${index + 1}`}</span>
                  </Button>
                </div>
              </div>
              <BlockFields
                block={block}
                images={images}
                onPatch={(patch) => onChange(changeBlock(blocks, index, patch))}
                onUpload={onUpload}
                problems={wrong}
                disabled={disabled}
              />
            </li>
          );
        })}
      </ol>
      {full ? (
        <p className="font-sans text-body-sm text-muted">{`A newsletter can have up to ${LIMITS.blocks} blocks.`}</p>
      ) : (
        <AddRow
          label="Add a block"
          disabled={disabled}
          onAdd={(type) => onChange(addBlock(blocks, type))}
        />
      )}
    </div>
  );
}
