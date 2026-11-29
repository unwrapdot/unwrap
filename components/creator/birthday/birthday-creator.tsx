
"use client";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  Heart,
  ImagePlus,
  Monitor,
  Sparkles,
  Smartphone,
} from "lucide-react";


type Template = {
  id: string;
  name: string;
  description: string;
  background: string;
  card: string;
  accent: string;
  text: string;
  style: string;
};

const templates: Template[] = [
  {
    id: "scrapbook",
    name: "Scrapbook",
    description: "A collection of little moments and memories.",
    background: "#F8E9E5",
    card: "#FFFAF5",
    accent: "#D99DA0",
    text: "#654D49",
    style: "Romantic & nostalgic",
  },
  {
    id: "editorial",
    name: "Editorial",
    description: "Simple, elegant, and timeless.",
    background: "#EAE5DB",
    card: "#F9F7F1",
    accent: "#A18C70",
    text: "#39352F",
    style: "Minimal & elegant",
  },
  {
    id: "playful",
    name: "Playful",
    description: "Colorful, cheerful, and full of surprises.",
    background: "#FCE8B8",
    card: "#FFF9E9",
    accent: "#E68D68",
    text: "#543F35",
    style: "Fun & energetic",
  },
  {
    id: "midnight",
    name: "Midnight",
    description: "A dreamy experience under the stars.",
    background: "#171C36",
    card: "#242B4B",
    accent: "#B7A7F4",
    text: "#F6F1FF",
    style: "Dreamy & cinematic",
  },
];

const steps = [
  "Template",
  "Details",
  "Memories",
  "Surprises",
  "Letter",
  "Preview",
];

export default function BirthdayCreator() {
  const [activeStep, setActiveStep] = useState(0);
  const [selectedTemplate, setSelectedTemplate] = useState("scrapbook");
  const [showMobilePreview, setShowMobilePreview] = useState(false);

  const [recipient, setRecipient] = useState("");
  const [nickname, setNickname] = useState("");
  const [age, setAge] = useState("");
  const [birthday, setBirthday] = useState("");
  const [sender, setSender] = useState("");

  const [photos, setPhotos] = useState<File[]>([]);
  const [surprises, setSurprises] = useState<string[]>([
    "mini-game",
  ]);
  const [letter, setLetter] = useState("");

  const theme =
    templates.find((item) => item.id === selectedTemplate) ??
    templates[0];

  const toggleSurprise = (value: string) => {
    setSurprises((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  };

  const nextStep = () => {
    setActiveStep((current) => Math.min(current + 1, 5));
    setShowMobilePreview(false);
  };

  const previousStep = () => {
    setActiveStep((current) => Math.max(current - 1, 0));
    setShowMobilePreview(false);
  };

  const handlePhotos = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    setPhotos((current) => [...current, ...selected].slice(0, 10));
    event.target.value = "";
  };

  const removePhoto = (index: number) => {
    setPhotos((current) => current.filter((_, i) => i !== index));
  };

  const renderEditor = () => {
    switch (activeStep) {
      case 0:
        return (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C58D8D]">
                Step 01
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-[#292724]">
                Choose your template
              </h1>
              <p className="mt-2 text-sm text-[#827B74]">
                Start with a design that matches the feeling you want
                to create.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {templates.map((item) => {
                const selected = selectedTemplate === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedTemplate(item.id)}
                    className={`overflow-hidden rounded-2xl border text-left transition ${
                      selected
                        ? "border-[#C58D8D] ring-2 ring-[#D99DA0]/30"
                        : "border-[#EAE5DF] hover:border-[#D9B5B3]"
                    }`}
                  >
                    <div
                      className="relative flex h-36 items-center justify-center p-5"
                      style={{ backgroundColor: item.background }}
                    >
                      <div
                        className="flex h-full w-3/4 flex-col items-center justify-center rounded-xl p-3 shadow-sm"
                        style={{
                          backgroundColor: item.card,
                          color: item.text,
                        }}
                      >
                        <Heart
                          size={18}
                          style={{ color: item.accent }}
                        />
                        <p className="mt-2 text-center font-serif text-xl">
                          Happy Birthday
                        </p>
                        <div
                          className="mt-2 h-1 w-12 rounded-full"
                          style={{ backgroundColor: item.accent }}
                        />
                        <p className="mt-2 text-[9px]">
                          A little something for you
                        </p>
                      </div>

                      {selected && (
                        <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#C58D8D] text-white">
                          <Check size={15} />
                        </span>
                      )}
                    </div>

                    <div className="bg-white p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-[#292724]">
                          {item.name}
                        </h3>
                        {selected && (
                          <span className="text-xs font-medium text-[#C58D8D]">
                            Selected
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#A29A91]">
                        {item.style}
                      </p>
                      <p className="mt-2 text-sm text-[#827B74]">
                        {item.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 1:
        return (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C58D8D]">
                Step 02
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-[#292724]">
                The birthday person
              </h1>
              <p className="mt-2 text-sm text-[#827B74]">
                Tell us a little about the person you're celebrating.
              </p>
            </div>

            <div className="space-y-4">
              <Field label="Their name">
                <input
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="e.g. Alex"
                  className="creator-input"
                />
              </Field>

              <Field label="Nickname (optional)">
                <input
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="e.g. Lex"
                  className="creator-input"
                />
              </Field>

              <Field label="Age (optional)">
                <input
                  type="number"
                  min="0"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="e.g. 25"
                  className="creator-input"
                />
              </Field>

              <Field label="Birthday date (optional)">
                <input
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="creator-input"
                />
              </Field>

              <Field label="Your name">
                <input
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  placeholder="Who is this from?"
                  className="creator-input"
                />
              </Field>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C58D8D]">
                Step 03
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-[#292724]">
                Add your memories
              </h1>
              <p className="mt-2 text-sm text-[#827B74]">
                Add up to 10 photos that make this experience personal.
              </p>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E3D5D0] bg-[#FAF6F2] px-5 py-10 text-center transition hover:border-[#C58D8D]">
              <ImagePlus size={30} className="text-[#C58D8D]" />
              <span className="mt-3 text-sm font-semibold text-[#292724]">
                Upload your photos
              </span>
              <span className="mt-1 text-xs text-[#A29A91]">
                JPG, PNG, or WebP · Up to 10 photos
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotos}
                className="hidden"
              />
            </label>

            {photos.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-[#292724]">
                  Selected photos ({photos.length}/10)
                </p>
                {photos.map((photo, index) => (
                  <div
                    key={`${photo.name}-${index}`}
                    className="flex items-center justify-between rounded-xl border border-[#EAE5DF] bg-white p-3"
                  >
                    <span className="truncate text-sm text-[#827B74]">
                      {photo.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => removePhoto(index)}
                      className="ml-3 text-xs text-red-500"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C58D8D]">
                Step 04
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-[#292724]">
                Add some surprises
              </h1>
              <p className="mt-2 text-sm text-[#827B74]">
                Make the experience interactive with little surprises.
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  id: "mini-game",
                  title: "Mini-game",
                  description: "Let them play a little birthday game.",
                },
                {
                  id: "quiz",
                  title: "Personalized quiz",
                  description: "Create questions about your memories together.",
                },
                {
                  id: "hidden-message",
                  title: "Hidden messages",
                  description: "Hide special notes for them to discover.",
                },
              ].map((item) => {
                const selected = surprises.includes(item.id);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleSurprise(item.id)}
                    className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
                      selected
                        ? "border-[#C58D8D] bg-[#FAF2F0]"
                        : "border-[#EAE5DF] bg-white"
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        selected
                          ? "bg-[#EBD5D2] text-[#A66E70]"
                          : "bg-[#F4F0EB] text-[#827B74]"
                      }`}
                    >
                      <Sparkles size={19} />
                    </span>
                    <span className="flex-1">
                      <span className="block text-sm font-semibold text-[#292724]">
                        {item.title}
                      </span>
                      <span className="mt-1 block text-xs text-[#827B74]">
                        {item.description}
                      </span>
                    </span>
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        selected
                          ? "border-[#C58D8D] bg-[#C58D8D] text-white"
                          : "border-[#D9D1CA]"
                      }`}
                    >
                      {selected && <Check size={12} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C58D8D]">
                Step 05
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-[#292724]">
                Write your letter
              </h1>
              <p className="mt-2 text-sm text-[#827B74]">
                Say something meaningful. This is your space.
              </p>
            </div>

            <Field label="Your birthday message">
              <textarea
                value={letter}
                onChange={(e) => setLetter(e.target.value)}
                placeholder="Dear Alex,&#10;&#10;I just wanted to take a moment to..."
                rows={10}
                className="creator-input resize-none"
              />
            </Field>
            <p className="text-xs text-[#A29A91]">
              Don't worry about making it perfect. You can edit this later.
            </p>
          </div>
        );

      case 5:
        return (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C58D8D]">
                Step 06
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-[#292724]">
                Almost ready!
              </h1>
              <p className="mt-2 text-sm text-[#827B74]">
                Review your experience before publishing.
              </p>
            </div>

            <div className="rounded-2xl border border-[#EAE5DF] bg-white p-5">
              <ReviewRow label="Template" value={theme.name} />
              <ReviewRow
                label="Birthday person"
                value={recipient || "Not added"}
              />
              <ReviewRow
                label="Your name"
                value={sender || "Not added"}
              />
              <ReviewRow
                label="Photos"
                value={`${photos.length} selected`}
              />
              <ReviewRow
                label="Surprises"
                value={`${surprises.length} selected`}
              />
              <ReviewRow
                label="Birthday letter"
                value={letter ? "Written" : "Not added"}
              />
            </div>

            <div className="rounded-xl bg-[#F8F0EC] p-4">
              <p className="text-sm font-medium text-[#654D49]">
                Your experience is still a draft.
              </p>
              <p className="mt-1 text-xs text-[#827B74]">
                Publishing and generating your shareable link will be
                connected in a later step.
              </p>
            </div>
          </div>
        );
    }
  };

  return (
    <main className="min-h-screen bg-[#FCFBF9] text-[#292724]">
      <style jsx global>{`
        .creator-input {
          width: 100%;
          border: 1px solid #eae5df;
          border-radius: 12px;
          background: white;
          padding: 13px 15px;
          font-size: 14px;
          color: #292724;
          outline: none;
          transition: border-color 150ms;
        }

        .creator-input:focus {
          border-color: #c58d8d;
        }

        .creator-input::placeholder {
          color: #b4aea7;
        }
      `}</style>

      {/* Header */}
      <header className="flex h-16 items-center justify-between border-b border-[#EEEAE5] px-5 md:px-10">
        <a href="/dashboard" className="text-xl font-bold tracking-[0.15em]">
          UNWRAP
        </a>

        <span className="text-xs text-[#A29A91]">
          Birthday Creator
        </span>

        <button
          type="button"
          onClick={() => setShowMobilePreview((value) => !value)}
          className="flex items-center gap-2 rounded-full border border-[#EAE5DF] px-3 py-2 text-xs md:hidden"
        >
          <Eye size={14} />
          {showMobilePreview ? "Edit" : "Preview"}
        </button>
      </header>

      {/* Progress */}
      <div className="mx-auto max-w-7xl px-5 pt-7 md:px-10">
        <div className="flex items-center justify-between gap-2">
          {steps.map((step, index) => (
            <button
              key={step}
              type="button"
              onClick={() => setActiveStep(index)}
              className="flex min-w-0 flex-1 flex-col items-center gap-2"
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition ${
                  index === activeStep
                    ? "bg-[#C58D8D] text-white"
                    : index < activeStep
                    ? "bg-[#EAD6D3] text-[#925F61]"
                    : "bg-[#F0EDE8] text-[#A29A91]"
                }`}
              >
                {index < activeStep ? <Check size={14} /> : index + 1}
              </span>
              <span
                className={`hidden text-xs sm:block ${
                  index === activeStep
                    ? "font-semibold text-[#292724]"
                    : "text-[#A29A91]"
                }`}
              >
                {step}
              </span>
            </button>
          ))}
        </div>

        <div className="mt-5 h-1 overflow-hidden rounded-full bg-[#F0EDE8]">
          <div
            className="h-full rounded-full bg-[#C58D8D] transition-all duration-300"
            style={{ width: `${((activeStep + 1) / steps.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Main editor */}
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 md:grid-cols-2 md:px-10 lg:gap-16">
        <section
          className={`min-w-0 ${
            showMobilePreview ? "hidden md:block" : "block"
          }`}
        >
          <div className="min-h-[570px]">{renderEditor()}</div>

          <div className="mt-10 flex items-center justify-between border-t border-[#EEEAE5] pt-5">
            <button
              type="button"
              onClick={previousStep}
              disabled={activeStep === 0}
              className="flex items-center gap-2 rounded-full px-4 py-3 text-sm text-[#827B74] transition hover:bg-[#F4F0EB] disabled:invisible"
            >
              <ArrowLeft size={16} />
              Back
            </button>

            {activeStep < 5 ? (
              <button
                type="button"
                onClick={nextStep}
                className="flex items-center gap-2 rounded-full bg-[#292724] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#45413D]"
              >
                Continue
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="flex cursor-not-allowed items-center gap-2 rounded-full bg-[#D8D2CB] px-6 py-3 text-sm font-medium text-white"
              >
                Publish (coming soon)
                <Sparkles size={15} />
              </button>
            )}
          </div>
        </section>

        {/* Live preview */}
        <aside
          className={`min-w-0 md:sticky md:top-8 md:block md:self-start ${
            showMobilePreview ? "block" : "hidden"
          }`}
        >
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A29A91]">
                Live preview
              </p>
              <p className="mt-1 text-sm text-[#827B74]">
                This is how your experience will look.
              </p>
            </div>
            <div className="hidden items-center gap-2 text-[#A29A91] md:flex">
              <Monitor size={16} />
              <Smartphone size={16} />
            </div>
          </div>

          <div
            className="flex min-h-[540px] items-center justify-center overflow-hidden rounded-3xl p-6 transition-colors duration-300"
            style={{ backgroundColor: theme.background }}
          >
            <div
              className="w-full max-w-sm rounded-2xl p-7 text-center shadow-lg transition-colors duration-300"
              style={{
                backgroundColor: theme.card,
                color: theme.text,
              }}
            >
              <Heart
                size={25}
                className="mx-auto"
                style={{ color: theme.accent }}
              />

              <p
                className="mt-5 text-xs uppercase tracking-[0.25em]"
                style={{ color: theme.accent }}
              >
                A special day for
              </p>

              <h2 className="mt-3 font-serif text-4xl">
                {recipient || "Someone special"}
              </h2>

              {nickname && (
                <p className="mt-2 text-sm opacity-70">
                  Also known as {nickname}
                </p>
              )}

              <div
                className="mx-auto my-6 h-px w-16"
                style={{ backgroundColor: theme.accent }}
              />

              <p className="font-serif text-xl">
                Happy Birthday{age ? `, ${age}!` : "!"}
              </p>

              <p className="mt-3 text-sm leading-6 opacity-75">
                {letter ||
                  "A little experience made with love, just for you."}
              </p>

              <div className="mt-7 flex justify-center gap-2">
                {[1, 2, 3].map((item) => (
                  <span
                    key={item}
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: theme.accent }}
                  />
                ))}
              </div>

              <p className="mt-7 text-xs opacity-60">
                Made with love{sender ? ` by ${sender}` : ""}
              </p>
            </div>
          </div>

          <p className="mt-3 text-center text-xs text-[#A29A91]">
            Template: {theme.name}
          </p>
        </aside>
      </div>
    </main>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-[#514C46]">
        {label}
      </span>
      {children}
    </label>
  );
}

function ReviewRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-[#F0EDE8] py-3 last:border-0">
      <span className="text-sm text-[#827B74]">{label}</span>
      <span className="text-right text-sm font-medium text-[#292724]">
        {value}
      </span>
    </div>
  );
}
