import {
  useState,
  useId,
  Children,
  isValidElement,
  cloneElement,
  useEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from "react";
import { X } from "lucide-react";

export function Button(props: ComponentProps<"button">) {
  return <button type="button" {...props} />;
}
export function Upload({ onChange, ...props }: ComponentProps<"input">) {
  const [error, setError] = useState("");
  return (
    <>
      <input
        {...props}
        type="file"
        onChange={async (e) => {
          const input = e.currentTarget;
          setError("");
          try {
            await onChange?.(e);
          } catch (err) {
            input.value = "";
            setError(
              err instanceof Error
                ? err.message
                : "Não foi possível carregar o arquivo.",
            );
          }
        }}
      />
      {error && <small role="alert">{error}</small>}
    </>
  );
}
export function RequiredNote() {
  return (
    <small className="requiredNote">
      <span aria-hidden="true">*</span> Campos obrigatórios.
    </small>
  );
}
type Control = HTMLInputElement | HTMLSelectElement;
function message(el: Control) {
  const v = el.validity;
  if (v.valid) return "";
  if (v.customError) return el.validationMessage;
  if (v.valueMissing) return "Campo obrigatório.";
  if (el instanceof HTMLInputElement && el.type === "url")
    return "Use um endereço iniciado por http:// ou https://.";
  if (v.badInput) return "Informe um número válido.";
  if (el instanceof HTMLInputElement) {
    if (v.rangeUnderflow) return "Valor mínimo de " + el.min + ".";
    if (v.rangeOverflow) return "Valor máximo de " + el.max + ".";
    if (v.tooShort) return "Use pelo menos " + el.minLength + " caracteres.";
    if (v.stepMismatch) return "Use incrementos de " + el.step + ".";
    if (v.patternMismatch) return el.title || "Revise o formato do campo.";
  }
  return "Informe um valor válido.";
}
export function Field({ children, ...props }: ComponentProps<"label">) {
  const id = useId(),
    [error, setError] = useState("");
  const items = Children.toArray(children);
  const index = items.findIndex(
    (c) => isValidElement(c) && (c.type === "input" || c.type === "select"),
  );
  const control = items[index];
  if (index < 1 || !isValidElement<any>(control))
    return <label {...props}>{children}</label>;
  const c = control.props as ComponentProps<"input">;
  const show =
    error && !c.disabled && (c.required || error !== "Campo obrigatório.");
  return (
    <label {...props}>
      <span id={id} className="fieldTitle">
        {items.slice(0, index)}
        {c.required && <span aria-hidden="true" className="requiredMark" />}
      </span>
      {cloneElement<ComponentProps<"input">>(
        control as React.ReactElement<ComponentProps<"input">>,
        {
          "aria-required": c.required || undefined,
          "aria-invalid": show ? true : c["aria-invalid"],
          "aria-labelledby":
            c["aria-labelledby"] ?? (c["aria-label"] ? undefined : id),
          "aria-describedby":
            [c["aria-describedby"], show ? id + "-error" : null]
              .filter(Boolean)
              .join(" ") || undefined,
          onBlur: (e) => {
            if (!c["aria-expanded"]) setError(message(e.currentTarget));
            c.onBlur?.(e);
          },
          onInvalid: (e) => {
            setError(message(e.currentTarget));
            c.onInvalid?.(e);
          },
          onChange: (e) => {
            const el = e.currentTarget;
            el.setCustomValidity("");
            if (error) setError(message(el));
            c.onChange?.(e);
          },
        },
      )}
      {items.slice(index + 1)}
      {show && (
        <small id={id + "-error"} role="alert">
          {error}
        </small>
      )}
    </label>
  );
}
export function validateFields(scope: HTMLElement) {
  const controls = Array.from(
    scope.querySelectorAll<Control>("input,select"),
  ).filter((el) => el.form === scope || scope.tagName !== "FORM");
  const first = controls.filter((el) => !el.checkValidity())[0];
  first?.focus();
  return !first;
}
export function ValidatedSection({ children }: { children: ReactNode }) {
  return (
    <section
      onClickCapture={(e) => {
        if (
          (e.target as Element).closest("button") &&
          !validateFields(e.currentTarget)
        )
          e.stopPropagation();
      }}
    >
      {children}
    </section>
  );
}
export function Form({ onSubmit, ...props }: ComponentProps<"form">) {
  return (
    <form
      {...props}
      noValidate
      onSubmit={(e) => {
        const form = e.currentTarget;
        const confirm = form.querySelector<HTMLInputElement>(
          'input[name="Confirmação"]',
        );
        if (confirm)
          confirm.setCustomValidity(
            confirm.value &&
              confirm.value !==
                form.querySelector<HTMLInputElement>('input[name="Senha"]')
                  ?.value
              ? "As senhas não coincidem."
              : "",
          );
        if (!validateFields(form)) {
          e.preventDefault();
          return;
        }
        onSubmit?.(e);
      }}
    />
  );
}
export function Modal({
  title,
  id,
  close,
  onSubmit,
  children,
  actions,
  error,
}: {
  title: string;
  id?: number;
  close: () => void;
  onSubmit: ComponentProps<"form">["onSubmit"];
  children: ReactNode;
  actions: ReactNode;
  error?: string;
}) {
  const header = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    header.current?.querySelector("button")?.focus();
    return () => previous?.focus();
  }, []);
  return (
    <div
      className="overlay"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <Form
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onSubmit={onSubmit}
      >
        <div ref={header} className="bar">
          <h2>
            {title} {id ? "#" + id : ""}
          </h2>
          <Button aria-label="Fechar" onClick={close}>
            <X />
          </Button>
        </div>
        <div className="modalBody">
          <RequiredNote />
          {children}
        </div>
        {error && <p role="alert">{error}</p>}
        <footer>{actions}</footer>
      </Form>
    </div>
  );
}
