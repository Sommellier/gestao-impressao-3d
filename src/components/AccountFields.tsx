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
      <label>
        CNPJ (opcional)
        <input
          maxLength={30}
          value={o.cnpj}
          onChange={(e) => change({ ...o, cnpj: e.target.value })}
        />
      </label>
      <label>
        Contato (opcional)
        <input
          maxLength={150}
          value={o.contact}
          onChange={(e) => change({ ...o, contact: e.target.value })}
        />
      </label>
    </>
  ) : (
    <>
      <label>
        Moeda
        <select
          value={o.currency}
          onChange={(e) => change({ ...o, currency: e.target.value })}
        >
          {currencies.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <label>
        Unidade de massa preferida
        <select
          value={o.unit}
          onChange={(e) => change({ ...o, unit: e.target.value })}
        >
          <option value="g">Gramas</option>
          <option value="kg">Quilogramas</option>
        </select>
      </label>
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
        <label>
          Arquivo de backup
          <input
            type="file"
            accept=".db,.g3backup"
            onChange={(e) => F(e.target.files?.[0])}
          />
        </label>
      )}
      <label>
        Chave do backup (se necessário)
        <input
          type="password"
          value={key}
          onChange={(e) => K(e.target.value)}
        />
      </label>
      {!first && (
        <label>
          Senha atual
          <input
            type="password"
            value={password}
            onChange={(e) => P(e.target.value)}
          />
        </label>
      )}
      <button
        type="button"
        disabled={busy || (!native && !backup)}
        onClick={async () => {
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
