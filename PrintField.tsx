import React, { useState } from "react";
import { Download, Printer } from "lucide-react";

export function PrintField({ product, set, edit, open }: any) {
  const [busy, B] = useState(false),
    [message, M] = useState("");
  const saved = product.id && product.Arquivo;
  const pending = product.upload;
  const active = saved && !product.removeFile && !pending;
  async function launch() {
    B(true);
    M("");
    try {
      await open();
      M(
        "Abertura solicitada. Confira o modelo e a impressora no Bambu Studio antes de imprimir.",
      );
    } catch (e) {
      M(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <section className="printField">
      <label>
        Arquivo para impressão
        <input
          type="file"
          disabled={!edit}
          accept=".stl,.3mf"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            M("");
            if (!f) return;
            if (
              !/\.(stl|3mf)$/i.test(f.name) ||
              !f.size ||
              f.size > 104857600
            ) {
              M("Selecione um STL ou 3MF de até 100 MB.");
              return;
            }
            set({ ...product, upload: f, removeFile: false });
          }}
        />
      </label>
      <p>
        {pending
          ? pending.name + " • Salve o produto para usar o novo arquivo."
          : product.removeFile
            ? "O arquivo será removido ao salvar."
            : saved
              ? saved.nome +
                " · " +
                (saved.tamanho / 1048576).toLocaleString("pt-BR", {
                  maximumFractionDigits: 2,
                }) +
                " MB"
              : "STL ou 3MF • até 100 MB"}
      </p>
      <div className="bar">
        {active && (
          <a download={saved.nome} href={"/arquivo/" + product.id}>
            <Download size={16} /> Baixar arquivo
          </a>
        )}
        {edit && active && (
          <button
            type="button"
            onClick={() => set({ ...product, removeFile: true })}
          >
            Remover arquivo
          </button>
        )}
        {(pending || product.removeFile) && (
          <button
            type="button"
            onClick={() => set({ ...product, upload: null, removeFile: false })}
          >
            Desfazer alteração
          </button>
        )}
        <button
          type="button"
          disabled={!active || busy || !edit}
          onClick={launch}
        >
          <Printer />
          Imprimir no Bambu Studio
        </button>
      </div>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
