import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useLocale } from "../../i18n/LocaleContext";
import { useSectionTextReveal } from "../../hooks/useSectionTextReveal";
import Container from "../Container/Container";
import Icon from "../Icon/Icon";
import ThankYouDialog from "./ThankYouDialog";
import styles from "./FinalCta.module.css";

function attachedLabel(
  count: number,
  copy: { attachedNone: string; attachedOne: string; attachedMany: string },
) {
  if (count <= 0) return copy.attachedNone;
  if (count === 1) return copy.attachedOne;
  return copy.attachedMany.replace("{count}", String(count));
}

export default function FinalCta() {
  const { locale, messages } = useLocale();
  const copy = messages.contact;
  const sectionRef = useRef<HTMLElement>(null);
  useSectionTextReveal(sectionRef, "editorial-display", "contact");
  const [fileCount, setFileCount] = useState(0);
  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [contactError, setContactError] = useState("");
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  const submitting = status === "submitting";

  const closeThankYou = useCallback(() => {
    setStatus("idle");
    submitRef.current?.focus();
  }, []);

  const resizeDescription = (element: HTMLTextAreaElement) => {
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  };

  useLayoutEffect(() => {
    if (descriptionRef.current) resizeDescription(descriptionRef.current);
  }, [locale]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const form = event.currentTarget;
    const contact = form.elements.namedItem("contact");
    const value =
      contact instanceof HTMLInputElement ? contact.value.trim() : "";

    if (!value) {
      setContactError(copy.contactRequired);
      setStatus("idle");
      if (contact instanceof HTMLInputElement) contact.focus();
      return;
    }

    const descriptionField = form.elements.namedItem("description");
    const description =
      descriptionField instanceof HTMLTextAreaElement
        ? descriptionField.value.trim()
        : "";
    const honeypotField = form.elements.namedItem("website");
    const website =
      honeypotField instanceof HTMLInputElement ? honeypotField.value : "";
    const projectType = Array.from(
      form.querySelectorAll<HTMLInputElement>('input[name="projectType"]:checked'),
    ).map((input) => input.value);
    const attachmentsField = form.elements.namedItem("attachments");
    const attachments =
      attachmentsField instanceof HTMLInputElement && attachmentsField.files
        ? Array.from(attachmentsField.files).map((file) => file.name)
        : [];

    setContactError("");
    setStatus("submitting");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contact: value,
          description,
          projectType,
          attachments,
          locale,
          pageUrl: window.location.href,
          website,
        }),
      });

      if (!response.ok) {
        setStatus("error");
        return;
      }

      form.reset();
      setFileCount(0);
      if (descriptionRef.current) resizeDescription(descriptionRef.current);
      setStatus("success");
    } catch {
      setStatus("error");
    }
  };

  return (
    <section id="contact" aria-labelledby="contact-title" ref={sectionRef}>
      <Container className={styles.container}>
        <div className={styles.card}>
          <div className={styles.invitation}>
            <h2
              key={`contact-title-${locale}`}
              id="contact-title"
              className={styles.title}
              data-reveal-heading=""
            >
              {copy.titleBefore}
              <em>{copy.titleAccent}</em>
            </h2>
            <p className={styles.description} data-reveal-copy="">
              {copy.description}
            </p>
            <ul
              className={styles.contacts}
              role="list"
              aria-label={copy.contactsLabel}
            >
              <li>
                <a href="mailto:teemolchasha@gmail.com">
                  Email <Icon name="arrow-up-right" size={21} />
                </a>
              </li>
              <li>
                <a
                  href="https://t.me/mo1chashaaaa"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Telegram <Icon name="arrow-up-right" size={21} />
                </a>
              </li>
            </ul>
          </div>

          <form
            className={styles.form}
            aria-labelledby="enquiry-title"
            onSubmit={onSubmit}
            noValidate
            aria-busy={submitting}
          >
            <div className={styles.honeypot} aria-hidden="true">
              <label htmlFor="company-website">Website</label>
              <input
                id="company-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
              />
            </div>
            <h3 id="enquiry-title" className={styles.formTitle} data-reveal-form-heading="">
              {copy.formTitle}
            </h3>

            <fieldset className={styles.projectTypes}>
              <legend className={styles.label} data-reveal-label="">
                {copy.projectType}{" "}
                <span className={styles.hint}>{copy.optional}</span>
              </legend>
              <div className={styles.chips}>
                {copy.projectTypes.map((type) => (
                  <label className={styles.chip} key={type.id}>
                    <input type="checkbox" name="projectType" value={type.id} />
                    <span>{type.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="project-description" data-reveal-label="">
                {copy.taskLabel}{" "}
                <span className={styles.hint}>{copy.optional}</span>
              </label>
              <div className={styles.descriptionField}>
                <textarea
                  ref={descriptionRef}
                  id="project-description"
                  name="description"
                  className={styles.textarea}
                  placeholder={copy.taskPlaceholder}
                  rows={1}
                  onInput={(event) => resizeDescription(event.currentTarget)}
                />
                <label className={styles.attachment}>
                  <Icon name="attachment" size={17} />
                  {copy.attach}
                  <input
                    className={styles.hiddenInput}
                    type="file"
                    name="attachments"
                    multiple
                    onChange={(event) => {
                      setFileCount(event.currentTarget.files?.length ?? 0);
                    }}
                  />
                </label>
                <p className={styles.fileStatus} aria-live="polite">
                  {attachedLabel(fileCount, copy)}
                </p>
              </div>
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="contact-details" data-reveal-label="">
                {copy.contactLabel}
              </label>
              <input
                id="contact-details"
                name="contact"
                type="text"
                className={styles.input}
                placeholder={copy.contactPlaceholder}
                autoCapitalize="none"
                spellCheck={false}
                required
                aria-invalid={contactError ? "true" : undefined}
                aria-describedby={contactError ? "contact-error" : undefined}
                onChange={() => {
                  if (contactError) setContactError("");
                }}
              />
              {contactError ? (
                <p id="contact-error" className={styles.error} role="alert">
                  {contactError}
                </p>
              ) : null}
            </div>

            <button
              ref={submitRef}
              type="submit"
              className={styles.submit}
              disabled={submitting}
            >
              {submitting ? copy.submitting : copy.submit}
            </button>

            {status === "error" ? (
              <p className={styles.error} role="alert">
                {copy.error}
              </p>
            ) : null}
          </form>
        </div>
      </Container>

      <ThankYouDialog
        open={status === "success"}
        title={copy.successTitle}
        body={copy.successBody}
        closeLabel={copy.successClose}
        onClose={closeThankYou}
      />
    </section>
  );
}
