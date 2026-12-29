import {
  argon2Sync,
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { ensure, schemas } from "../domain/model.ts";
const digest = (text: string) => createHash("sha256").update(text).digest();
function hash(value: string, salt: string) {
  return argon2Sync("argon2id", {
    message: value,
    nonce: salt,
    parallelism: 1,
    tagLength: 32,
    memory: 65536,
    passes: 3,
  });
}
function validate(password: string, confirmation: string) {
  ensure(
    typeof password === "string" &&
      password.length >= 12 &&
      password.length <= 128 &&
      password === confirmation,
    "Confira a confirmação e use uma senha de 12 a 128 caracteres.",
  );
}
export function accounts(db: DatabaseSync) {
  const find = (login: string) =>
    db.prepare("select * from accounts where login=?").get(login) as any;
  function add({ Nome, Login, Senha, Confirmação, Perfil }: any) {
    validate(Senha, Confirmação);
    ensure(
      typeof Nome === "string" && Nome.trim().length >= 2 && Nome.length <= 100,
      "Informe o nome completo.",
    );
    ensure(
      typeof Login === "string" &&
        /^[a-zA-Z0-9_.-]{3,50}$/.test(Login) &&
        schemas.Usuários.Perfil.includes(Perfil),
      "Usuário ou perfil inválido. Use de 3 a 50 letras sem acento, números, ponto, hífen ou sublinhado.",
    );
    const salt = randomBytes(24).toString("hex");
    db.prepare(
      "insert into accounts(login,role,fullname,salt,hash,algorithm) values(?,?,?,?,?,'argon2id')",
    ).run(Login, Perfil, Nome.trim(), salt, hash(Senha, salt));
  }
  function verify(Login: string, Senha: string) {
    ensure(
      typeof Senha === "string" &&
        Senha.length <= 128 &&
        typeof Login === "string",
      "Credenciais inválidas",
    );
    const a = find(Login);
    const stored =
      a?.algorithm === "scrypt"
        ? scryptSync(Senha, a.salt, 64)
        : hash(Senha, a?.salt || "unknown-login-salt");
    ensure(
      a && a.hash.length === stored.length && timingSafeEqual(a.hash, stored),
      "Credenciais inválidas",
    );
    if (a.algorithm === "scrypt")
      db.prepare(
        "update accounts set hash=?,algorithm='argon2id' where login=?",
      ).run(hash(Senha, a.salt), Login);
    return a;
  }
  function issue(Login: string) {
    const key = randomBytes(24).toString("hex");
    db.prepare("update accounts set recovery=? where login=?").run(
      digest(key),
      Login,
    );
    return key;
  }
  function recover({ Login, Senha, Confirmação, code }: any) {
    validate(Senha, Confirmação);
    const a = find(Login);
    ensure(
      typeof code === "string" &&
        a?.recovery?.length === 32 &&
        timingSafeEqual(a.recovery, digest(code.trim())),
      "Código de recuperação ou usuário inválido.",
    );
    const salt = randomBytes(24).toString("hex");
    db.prepare(
      "update accounts set salt=?,hash=?,algorithm='argon2id',recovery=NULL where login=?",
    ).run(salt, hash(Senha, salt), Login);
    return issue(Login);
  }
  return { add, issue, verify, recover };
}
