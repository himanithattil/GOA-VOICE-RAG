import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createContext(role: "admin" | "user"): TrpcContext {
  return {
    user: { id: 4, openId: "test-user", email: "test@example.com", name: "Test User", loginMethod: "manus", role, createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: () => undefined } as TrpcContext["res"],
  };
}

describe("knowledge base administrator access", () => {
  it("rejects a non-administrator before the database mutation runs", async () => {
    const caller = appRouter.createCaller(createContext("user"));
    await expect(caller.knowledge.create({
      title: "Unauthorized edit",
      content: "This should not reach the database because the caller is not an administrator.",
      language: "English",
      sourceLabel: "test",
      isActive: true,
    })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
