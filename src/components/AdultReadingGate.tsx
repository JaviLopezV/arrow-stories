"use client";
import Link from "next/link";
import { useFormStatus } from "react-dom";
import { useLanguage } from "@/i18n/LanguageProvider";

function ContinueButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="button primary" type="submit" disabled={pending}>
      {label}
    </button>
  );
}

export default function AdultReadingGate({
  title,
  confirm,
}: {
  title: string;
  confirm: (formData: FormData) => Promise<void>;
}) {
  const { t } = useLanguage();
  return (
    <main className="legal-page adult-reading">
      <h1>{title}</h1>
      <p>{t.adultReadingNotice}</p>
      <form action={confirm}>
        <label>
          <input
            type="checkbox"
            name="adultConsent"
            value="accepted"
            required
          />
          {t.adultReadingConsent}
        </label>
        <div className="book-actions">
          <ContinueButton label={t.adultReadingContinue} />
          <Link href="/#biblioteca">{t.library}</Link>
        </div>
      </form>
    </main>
  );
}
