const AUTH_ERROR_MESSAGES: Record<string, string> = {
  INVALID_ORIGIN:
    "Origem da requisição não autorizada para autenticação.",
  USER_ALREADY_EXISTS:
    "Já existe uma conta cadastrada com este e-mail.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "Já existe uma conta cadastrada com este e-mail.",
  INVALID_EMAIL_OR_PASSWORD:
    "E-mail ou senha inválidos.",
  PASSWORD_TOO_SHORT:
    "A senha deve ter pelo menos 8 caracteres.",
  INVALID_EMAIL:
    "Informe um endereço de e-mail válido.",
  FAILED_TO_CREATE_USER:
    "Não foi possível criar sua conta. Tente novamente.",
};

export function formatAuthErrorMessage(
  error?: { code?: string; message?: string } | null,
  fallback = "Não foi possível concluir a autenticação."
): string {
  if (!error) {
    return fallback;
  }
  if (error.code && AUTH_ERROR_MESSAGES[error.code]) {
    return AUTH_ERROR_MESSAGES[error.code];
  }
  return error.message || fallback;
}
