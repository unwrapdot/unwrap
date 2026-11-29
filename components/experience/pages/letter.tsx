"use client";

import { Mail } from "lucide-react";
import {
  definePage,
  fill,
  type EditorProps,
  type ViewProps,
} from "@/lib/experience";
import { Field, PageFrame, displayClass, inputClass } from "../ui";

type Content = {
  greeting: string;
  body: string;
  signoff: string;
};

function Editor({ content, onChange }: EditorProps<Content>) {
  return (
    <div className="space-y-4">
      <Field label="Greeting" hint="Writing [their name] fills in their name for you.">
        <input
          className={inputClass}
          value={content.greeting}
          onChange={(e) => onChange({ ...content, greeting: e.target.value })}
        />
      </Field>

      <Field label="Your message">
        <textarea
          rows={10}
          className={`${inputClass} resize-none`}
          value={content.body}
          onChange={(e) => onChange({ ...content, body: e.target.value })}
        />
      </Field>

      <Field label="Closing line" hint="Your name is added underneath for you.">
        <input
          className={inputClass}
          value={content.signoff}
          onChange={(e) => onChange({ ...content, signoff: e.target.value })}
        />
      </Field>
    </div>
  );
}

function View({ content, theme, meta }: ViewProps<Content>) {
  return (
    <PageFrame theme={theme} align="left">
      <Mail size={22} style={{ color: theme.colors.accent }} />

      <p className={`mt-5 text-2xl italic ${displayClass(theme)}`}>
        {fill(content.greeting, meta)}
      </p>

      <p className="mt-4 whitespace-pre-wrap text-sm leading-7 opacity-85">
        {fill(content.body, meta)}
      </p>

      <div className="mt-8 text-right">
        <p className={`text-sm italic ${displayClass(theme)}`}>
          {content.signoff}
        </p>
        <p className={`text-xl ${displayClass(theme)}`}>
          {meta.sender || "Someone who loves you"}
        </p>
      </div>
    </PageFrame>
  );
}

export const letterPage = definePage<Content>({
  type: "letter",
  label: "Letter",
  description: "A heartfelt message, in their theme's handwriting.",
  icon: Mail,
  defaultContent: () => ({
    greeting: "Dear [their name],",
    body: "Another year, another chapter, and so many memories still waiting to happen. I hope your day is as wonderful as you are.",
    signoff: "With love,",
  }),
  Editor,
  View,
});