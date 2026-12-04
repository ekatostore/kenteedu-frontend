import { Mail, Phone, PhoneOff } from "lucide-react";

import { smsLength } from "@/lib/sms";
import { cn } from "@/lib/utils";

import { PhoneFrame } from "./device-frames";

const keypad = [
  ["1", ""],
  ["2", "abc"],
  ["3", "def"],
  ["4", "ghi"],
  ["5", "jkl"],
  ["6", "mno"],
  ["7", "pqrs"],
  ["8", "tuv"],
  ["9", "wxyz"],
  ["*", "+"],
  ["0", "␣"],
  ["#", "⇧"],
] as const;

/** Raised plastic key. */
const keyClasses =
  "bg-linear-to-b from-[#45433d] to-[#26251f] shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_2px_3px_rgb(0_0_0/0.55)]";

function SignalBars() {
  return (
    <span className="flex items-end gap-[1.5px]" aria-hidden="true">
      {[3, 5, 7, 9].map((height) => (
        <span key={height} className="w-[2.5px] bg-current" style={{ height }} />
      ))}
    </span>
  );
}

function BatteryIcon() {
  return (
    <span className="flex items-center" aria-hidden="true">
      <span className="flex h-[8px] w-[16px] items-center border border-current p-[1px]">
        <span className="h-full w-[70%] bg-current" />
      </span>
      <span className="h-[3px] w-[1.5px] bg-current" />
    </span>
  );
}

/**
 * A basic "feature phone" (candybar) showing one SMS on its screen. The message itself is real
 * text for screen readers; the body, keys and status icons are decorative.
 */
function FeaturePhoneBody({ sender, time, text }: { sender: string; time: string; text: string }) {
  return (
    <div className="relative w-[15.5rem] shrink-0">
      <div className="relative rounded-t-[2.75rem] rounded-b-[3.5rem] bg-linear-to-b from-[#3b3a35] via-[#1f1e1a] to-[#141310] px-4 pt-5 pb-7 shadow-[0_45px_70px_-30px_rgb(0_0_0/0.85),inset_0_1px_0_rgb(255_255_255/0.16),inset_0_-3px_6px_rgb(0_0_0/0.5)] ring-1 ring-black/50">
        {/* Glossy edge highlight */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-10 left-1.5 w-1 rounded-full bg-linear-to-b from-white/0 via-white/15 to-white/0"
        />

        {/* Earpiece */}
        <span
          aria-hidden="true"
          className="mx-auto mb-4 block h-1.5 w-16 rounded-full bg-black/70 shadow-[inset_0_1px_2px_rgb(0_0_0/0.9),0_1px_0_rgb(255_255_255/0.08)]"
        />

        {/* Screen: bezel, then a small colour display */}
        <div className="rounded-[0.9rem] bg-black p-[7px] shadow-[inset_0_2px_6px_rgb(0_0_0/0.95),0_1px_0_rgb(255_255_255/0.07)]">
          <div className="flex h-[15.75rem] flex-col overflow-hidden rounded-[0.45rem] bg-linear-to-b from-[#f4f7fa] to-[#e3eaf0] text-[#0f1b26]">
            <div
              aria-hidden="true"
              className="flex items-center justify-between bg-[#0f1b26] px-2 py-[3px] text-[0.5625rem] font-bold text-white tabular-nums"
            >
              <SignalBars />
              <span>{time}</span>
              <BatteryIcon />
            </div>
            <div className="flex items-center gap-1.5 bg-[#1f5a8a] px-2 py-1 text-[0.6875rem] font-bold text-white">
              <Mail aria-hidden="true" className="size-3" />
              Message
            </div>
            <div className="border-b border-[#0f1b26]/15 px-2 pt-1.5 pb-1 text-[0.625rem] leading-tight">
              <p>
                <span className="text-[#0f1b26]/75">From: </span>
                <span className="font-bold">{sender}</span>
              </p>
              <p className="text-[#0f1b26]/75 tabular-nums">18/11/2026 {time}</p>
            </div>
            <p className="min-h-0 flex-1 overflow-hidden px-2 pt-1.5 text-[0.75rem] leading-[1.38] break-words">
              {text}
            </p>
            <div
              aria-hidden="true"
              className="flex justify-between bg-[#d5dde5] px-2 py-[3px] text-[0.625rem] font-bold"
            >
              <span>Options</span>
              <span>Back</span>
            </div>
          </div>
        </div>

        {/* Keys (decorative) */}
        <div aria-hidden="true" className="mt-4 flex flex-col gap-2.5">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5">
            <div className="flex flex-col gap-2">
              <span className={cn("h-5 rounded-[0.6rem_0.3rem_0.3rem_0.6rem]", keyClasses)} />
              <span
                className={cn("flex h-6 items-center justify-center rounded-[0.7rem]", keyClasses)}
              >
                <Phone className="size-3.5 text-[#5fd17a]" />
              </span>
            </div>
            {/* D-pad with OK in the middle */}
            <span
              className={cn(
                "relative flex size-[4.25rem] items-center justify-center rounded-full",
                keyClasses,
              )}
            >
              <span className="absolute top-1.5 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[4px] border-b-[5px] border-x-transparent border-b-white/45" />
              <span className="absolute bottom-1.5 left-1/2 h-0 w-0 -translate-x-1/2 border-x-[4px] border-t-[5px] border-x-transparent border-t-white/45" />
              <span className="absolute top-1/2 left-1.5 h-0 w-0 -translate-y-1/2 border-y-[4px] border-r-[5px] border-y-transparent border-r-white/45" />
              <span className="absolute top-1/2 right-1.5 h-0 w-0 -translate-y-1/2 border-y-[4px] border-l-[5px] border-y-transparent border-l-white/45" />
              <span className="flex size-7 items-center justify-center rounded-full bg-linear-to-b from-[#56544d] to-[#2e2d28] text-[0.5rem] font-bold text-white/70 shadow-[inset_0_1px_0_rgb(255_255_255/0.2)]">
                OK
              </span>
            </span>
            <div className="flex flex-col gap-2">
              <span className={cn("h-5 rounded-[0.3rem_0.6rem_0.6rem_0.3rem]", keyClasses)} />
              <span
                className={cn("flex h-6 items-center justify-center rounded-[0.7rem]", keyClasses)}
              >
                <PhoneOff className="size-3.5 text-[#ff7a6b]" />
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-x-2 gap-y-1.5">
            {keypad.map(([digit, letters]) => (
              <span
                key={digit}
                className={cn(
                  "flex h-[1.9rem] items-baseline justify-center gap-1 rounded-[0.85rem] pt-[0.35rem]",
                  keyClasses,
                )}
              >
                <span className="text-[0.8125rem] leading-none font-bold text-white/90">
                  {digit}
                </span>
                <span className="text-[0.4375rem] leading-none font-bold tracking-wider text-white/45 uppercase">
                  {letters}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** The same SMS arriving on a smartphone lock screen. Decorative: the copy is identical. */
function LockScreen({ sender, time, text }: { sender: string; time: string; text: string }) {
  return (
    <PhoneFrame
      statusBarClassName="text-white"
      screenClassName="bg-linear-to-b from-[#1d4d36] via-[#123b2a] to-[#0b231a] text-white"
      className="w-[14.5rem]"
      time=""
    >
      <div className="flex flex-1 flex-col items-center px-3 pt-4">
        <span className="text-[0.625rem] font-semibold text-white/75">Monday 18 November</span>
        <span className="font-display text-[3rem] leading-none font-bold tabular-nums">{time}</span>
        <div className="mt-6 w-full rounded-2xl bg-white/85 p-2.5 text-ink shadow-lg">
          <div className="flex items-center justify-between text-[0.5625rem] text-muted">
            <span className="inline-flex items-center gap-1 font-bold tracking-wide uppercase">
              <span className="inline-flex size-3.5 items-center justify-center rounded-[4px] bg-[#34c759] text-white">
                <Mail className="size-2.5" />
              </span>
              Messages
            </span>
            <span>now</span>
          </div>
          <p className="mt-1 text-[0.6875rem] font-bold">{sender}</p>
          <p className="line-clamp-4 text-[0.625rem] leading-snug">{text}</p>
        </div>
      </div>
    </PhoneFrame>
  );
}

/** A basic phone with the SMS, a smartphone showing it too, and the message length. */
export function FeaturePhone({
  sender,
  time,
  text,
}: {
  sender: string;
  time: string;
  text: string;
}) {
  const { characters, parts } = smsLength(text);

  return (
    <figure className="flex flex-col items-center gap-5">
      <div className="relative flex items-end justify-center">
        {/* Smartphone behind, on wide screens: "any phone" in one picture. */}
        <div
          aria-hidden="true"
          className="absolute top-10 left-[68%] hidden rotate-[7deg] xl:block"
        >
          <LockScreen sender={sender} time={time} text={text} />
        </div>
        <div className="relative xl:-translate-x-20">
          <FeaturePhoneBody sender={sender} time={time} text={text} />
        </div>
      </div>
      <figcaption className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-caption text-on-dark tabular-nums ring-1 ring-white/15">
        <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
        {parts === 1 ? "1 SMS" : `${parts} SMS`} · {characters} characters
      </figcaption>
    </figure>
  );
}
