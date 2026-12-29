// Lets a conductor select or remove an optional attachment for a demo report.
import { useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@busbox/ui";

interface SupportAttachmentProps {
  label: string;
  buttonLabel: string;
  emptyText: string;
  fileName: string;
  imageOnly?: boolean;
  icon?: ReactNode;
  onChange: (name: string) => void;
}

/** Keeps only the selected filename with the draft report. */
export function SupportAttachment({ label, buttonLabel, emptyText, fileName, imageOnly, icon, onChange }: SupportAttachmentProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  return (
    <fieldset className="support-attachment">
      <legend>{label}</legend>
      <div className="support-input-row">
        <span className="support-field-value" aria-live="polite">{fileName || emptyText}</span>
        <input
          ref={input}
          type="file"
          accept={imageOnly ? "image/*" : "image/*,.pdf,.doc,.docx"}
          hidden
          aria-label={label}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const valid = file.type.startsWith("image/") || (!imageOnly && /\.(pdf|docx?)$/i.test(file.name));
            setError(valid ? "" : imageOnly ? "Choose an image file." : "Choose an image, PDF, or Word document.");
            if (valid) onChange(file.name);
            event.target.value = "";
          }}
        />
        <Button type="button" variant={imageOnly ? "outline" : "secondary"} icon={icon} aria-describedby={id} onClick={() => input.current?.click()}>
          {buttonLabel}
        </Button>
        {fileName && <Button type="button" variant="ghost" onClick={() => { onChange(""); setError(""); }}>Remove</Button>}
      </div>
      <p className="trip-muted" id={id}>Only the filename is saved with the report.</p>
      {error && <p className="support-error" role="alert">{error}</p>}
    </fieldset>
  );
}
