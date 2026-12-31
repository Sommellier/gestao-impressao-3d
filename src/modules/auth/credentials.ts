export const userFields = {
  Nome: {
    minLength: 2,
    maxLength: 100,
    pattern: ".*\\S.*\\S.*",
    title: "Informe um nome com pelo menos dois caracteres.",
  },
  Login: {
    minLength: 3,
    maxLength: 50,
    pattern: "[a-zA-Z0-9_.\\-]{3,50}",
    title: "Use de 3 a 50 letras, números, pontos, traços ou sublinhados.",
  },
  Senha: { minLength: 12, maxLength: 128 },
};
