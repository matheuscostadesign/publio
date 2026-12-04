import { describe, expect, it } from "vitest";
import { formatAuthErrorMessage } from "@/modules/auth/error-messages";

describe("auth error messages", () => {
  it("traduz códigos conhecidos do Better Auth para português", () => {
    expect(
      formatAuthErrorMessage({ code: "INVALID_ORIGIN" })
    ).toBe("Origem da requisição não autorizada para autenticação.");

    expect(
      formatAuthErrorMessage({ code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" })
    ).toBe("Já existe uma conta cadastrada com este e-mail.");

    expect(
      formatAuthErrorMessage({ code: "INVALID_EMAIL_OR_PASSWORD" })
    ).toBe("E-mail ou senha inválidos.");
  });

  it("usa fallback quando o erro é desconhecido ou vazio", () => {
    expect(formatAuthErrorMessage(null, "Erro padrão")).toBe("Erro padrão");
    expect(
      formatAuthErrorMessage({ code: "UNKNOWN", message: "Detalhe" }, "Erro padrão")
    ).toBe("Detalhe");
  });
});
