import { Field, Upload, validateFields } from "./Forms.tsx";
import { useState } from "react";
import { currencies } from "../config/program.ts";
export function Code({ value }: any) {
  return (
    <>
      <p>
        Guarde este código de recuperação em local privado fora do computador.
        Ele substitui qualquer código anterior e só pode ser usado uma vez.
      </p>
      <code>{value}</code>
    </>
  );
}
export function Company({ o, change, contact }: any) {
  return contact ? (
    <>
      <Field>
        CNPJ (opcional)
        <input
          maxLength={30}
          value={o.cnpj}
          onChange={(e) => change({ ...o, cnpj: e.target.value })}
        />
      </Field>
      <Field>
        Contato (opcional)
        <input
          maxLength={150}
          value={o.contact}
          onChange={(e) => change({ ...o, contact: e.target.value })}
        />
      </Field>
    </>
  ) : (
    <>
      <Field>
        Moeda
        <select
          value={o.currency}
          onChange={(e) => change({ ...o, currency: e.target.value })}
        >
          {currencies.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </Field>
      <Field>
        Unidade de massa preferida
        <select
          value={o.unit}
          onChange={(e) => change({ ...o, unit: e.target.value })}
        >
          <option value="g">Gramas</option>
          <option value="kg">Quilogramas</option>
        </select>
      </Field>
    </>
  );
}
export function Restore({ native, file, api, first = false }: any) {
  const [key, K] = useState(""),
    [password, P] = useState(""),
    [backup, F] = useState<File>(),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  return (
    <details>
      <summary>
        {first
          ? "Migrar instalação ou restaurar backup"
          : "Restaurar backup completo"}
      </summary>
      <p>
        Use apenas um arquivo próprio .db ou .g3backup.{" "}
        {first
          ? "Sua conta original será mantida."
          : "Uma cópia de segurança será criada antes da substituição. Depois, entre com os dados da conta restaurada."}
      </p>
      {!native && (
        <Field>
          Arquivo de backup
          <span className="requiredMark" aria-hidden="true" />
          <Upload
            aria-required="true"
            accept=".db,.g3backup"
            onChange={(e) => F(e.target.files?.[0])}
          />
        </Field>
      )}
      <Field>
        Chave do backup (se necessário)
        <input
          type="password"
          value={key}
          onChange={(e) => K(e.target.value)}
        />
      </Field>
      {!first && (
        <Field>
          Senha atual
          <input
            type="password"
            required
            value={password}
            onChange={(e) => P(e.target.value)}
          />
        </Field>
      )}
      <button
        type="button"
        disabled={busy || (!native && !backup)}
        onClick={async (e) => {
          if (!validateFields(e.currentTarget.closest("details"))) return;
          if (
            !first &&
            !confirm("Substituir os registros desta instalação pelos da cópia?")
          )
            return;
          B(true);
          try {
            await api("restore", {
              password,
              key,
              file: backup ? (await file(backup)).split(",")[1] : "",
            });
            location.reload();
          } catch (e) {
            E(e.message);
          } finally {
            B(false);
          }
        }}
      >
        {native ? "Escolher arquivo e restaurar" : "Restaurar"}
      </button>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
