"use client";

import { useState } from "react";
import { resetDesignSettings, saveDesignSettings } from "@/actions/admin/settings";
import { ActionForm } from "@/components/ui/action-form";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { SelectField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { COLOR_PRESETS, TYPOGRAPHY_PRESETS, type DesignSettings } from "@/lib/settings-schema";
import { themeStyle } from "@/lib/theme";

const COLOR_FIELDS: Array<{ key: keyof DesignSettings["colors"]; label: string }> = [
  { key: "background", label: "Background" },
  { key: "backgroundAlt", label: "Secondary background" },
  { key: "text", label: "Primary text" },
  { key: "textMuted", label: "Secondary text" },
  { key: "accent", label: "Accent" },
  { key: "border", label: "Borders" },
  { key: "surface", label: "Surface (cards, inputs)" },
];

export function DesignForm({ initial }: { initial: DesignSettings }) {
  const [design, setDesign] = useState(initial);
  const set = <K extends keyof DesignSettings>(key: K, value: DesignSettings[K]) => setDesign((d) => ({ ...d, [key]: value }));
  const setColor = (key: keyof DesignSettings["colors"], value: string) => setDesign((d) => ({ ...d, colors: { ...d.colors, [key]: value } }));

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_420px]">
      <ActionForm action={saveDesignSettings} className="space-y-6">
        <section className="rounded-site border border-line bg-paper p-5">
          <h2 className="text-sm font-medium">Colour palette</h2>
          <p className="mt-0.5 text-xs text-muted">Start from a curated preset, then fine-tune. Keep contrast between background and text high.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {Object.entries(COLOR_PRESETS).map(([key, preset]) => (
              <button key={key} type="button" onClick={() => setDesign((d) => ({ ...d, colors: { ...preset.colors } }))} className="flex items-center gap-2 border border-line px-3 py-2 text-xs hover:border-ink">
                <span className="flex">
                  {[preset.colors.background, preset.colors.text, preset.colors.accent].map((c) => (
                    <span key={c} className="-ml-1 h-4 w-4 rounded-full border border-white first:ml-0" style={{ background: c }} />
                  ))}
                </span>
                {preset.label}
              </button>
            ))}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {COLOR_FIELDS.map((f) => (
              <label key={f.key} className="flex items-center gap-3">
                <input type="color" value={design.colors[f.key]} onChange={(e) => setColor(f.key, e.target.value.toUpperCase())} className="h-10 w-12 cursor-pointer border border-line bg-transparent p-0.5" aria-label={f.label} />
                <span className="flex-1">
                  <span className="block text-xs text-muted">{f.label}</span>
                  <input name={f.key} value={design.colors[f.key]} onChange={(e) => setColor(f.key, e.target.value)} className="w-full border-0 border-b border-line bg-transparent py-0.5 font-mono text-sm focus:border-ink focus:outline-none" />
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="grid gap-5 rounded-site border border-line bg-paper p-5 sm:grid-cols-2">
          <h2 className="text-sm font-medium sm:col-span-2">Typography</h2>
          <SelectField label="Font pairing" name="typography" value={design.typography} onChange={(e) => set("typography", e.target.value as DesignSettings["typography"])} options={Object.entries(TYPOGRAPHY_PRESETS).map(([value, p]) => ({ value, label: p.label }))} className="sm:col-span-2" />
          <SelectField label="Body text size" name="baseFontSize" value={String(design.baseFontSize)} onChange={(e) => set("baseFontSize", Number(e.target.value))} options={[15, 16, 17, 18].map((n) => ({ value: String(n), label: `${n}px${n === 16 ? " (default)" : ""}` }))} />
          <SelectField label="Heading scale" name="headingScale" value={design.headingScale} onChange={(e) => set("headingScale", e.target.value as DesignSettings["headingScale"])} options={[{ value: "compact", label: "Compact" }, { value: "default", label: "Default" }, { value: "dramatic", label: "Dramatic" }]} />
        </section>

        <section className="grid gap-5 rounded-site border border-line bg-paper p-5 sm:grid-cols-2">
          <h2 className="text-sm font-medium sm:col-span-2">Components & layout</h2>
          <SelectField label="Button style" name="buttonStyle" value={design.buttonStyle} onChange={(e) => set("buttonStyle", e.target.value as DesignSettings["buttonStyle"])} options={[{ value: "solid", label: "Solid" }, { value: "outline", label: "Outline" }, { value: "underline", label: "Underlined text" }]} />
          <SelectField label="Corner radius" name="radius" value={design.radius} onChange={(e) => set("radius", e.target.value as DesignSettings["radius"])} options={[{ value: "none", label: "Square" }, { value: "subtle", label: "Subtle (4px)" }, { value: "soft", label: "Soft (10px) — default" }, { value: "round", label: "Round (18px)" }]} />
          <SelectField label="Header layout" name="headerLayout" value={design.headerLayout} onChange={(e) => set("headerLayout", e.target.value as DesignSettings["headerLayout"])} options={[{ value: "classic", label: "Classic — logo left, menu right" }, { value: "centered", label: "Centered — logo above menu" }]} />
          <SelectField
            label="Animations"
            name="motion"
            value={design.motion}
            onChange={(e) => set("motion", e.target.value as DesignSettings["motion"])}
            options={[
              { value: "full", label: "Full — scroll reveals, parallax, opening book" },
              { value: "subtle", label: "Subtle — gentle fade-ins only" },
              { value: "off", label: "Off — no animation" },
            ]}
            className="sm:col-span-2"
          />
          <SelectField label="Footer layout" name="footerLayout" value={design.footerLayout} onChange={(e) => set("footerLayout", e.target.value as DesignSettings["footerLayout"])} options={[{ value: "columns", label: "Columns with newsletter" }, { value: "minimal", label: "Minimal centered" }]} />
        </section>

        <div className="flex items-center gap-6">
          <SubmitButton>Save design</SubmitButton>
          <ConfirmButton action={resetDesignSettings} title="Reset design?" description="Colours, fonts and layout return to the default cream theme." confirmLabel="Reset">
            Reset to default
          </ConfirmButton>
        </div>
      </ActionForm>

      <div className="xl:sticky xl:top-8 xl:self-start">
        <p className="field-label">Live preview</p>
        <div style={themeStyle(design)} data-button={design.buttonStyle} className="overflow-hidden border border-line">
          <div className="bg-canvas p-6 text-ink" style={{ fontSize: design.baseFontSize }}>
            <div className="flex items-center justify-between border-b border-line pb-4">
              <span className="font-serif text-lg">Site name</span>
              <span className="text-[0.65rem] uppercase tracking-[0.16em] text-muted">Journal · Books</span>
            </div>
            <p className="eyebrow mt-6">Featured essay</p>
            <p className="display-md mt-3">The quiet hours before dawn</p>
            <p className="mt-3 text-sm text-muted">Body text in the secondary colour, set in the chosen sans-serif at a comfortable reading size.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <span className="btn-primary px-5 py-2.5">Primary</span>
              <span className="btn-secondary px-5 py-2.5">Secondary</span>
            </div>
            <div className="mt-6 border border-line bg-canvas-alt p-4 text-sm" style={{ borderRadius: "var(--radius)" }}>
              Secondary background block
            </div>
            <input className="field mt-4 text-sm" placeholder="Input field" readOnly />
          </div>
        </div>
      </div>
    </div>
  );
}
