import { COOKIE_NAME } from "@shared/const";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import * as db from "./db";
import { createChunkId, previewQuestion, refreshRagIndex } from "./rag/service";
import { SUPPORTED_LANGUAGES } from "./rag/types";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";

const languageSchema = z.enum(SUPPORTED_LANGUAGES);
const chunkInput = z.object({
  title: z.string().trim().min(3).max(220),
  content: z.string().trim().min(20).max(12000),
  language: languageSchema,
  sourceLabel: z.string().trim().min(2).max(220),
  sourceUrl: z.string().url().max(500).nullable().optional(),
  isActive: z.boolean().default(true),
});

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  rag: router({
    fastAnswer: publicProcedure
      .input(z.object({ question: z.string().trim().min(2).max(800), language: languageSchema }))
      .mutation(async ({ input }) => previewQuestion(input)),
  }),
  knowledge: router({
    list: adminProcedure.query(() => db.listKnowledgeChunks()),
    create: adminProcedure.input(chunkInput).mutation(async ({ input, ctx }) => {
      await db.createKnowledgeChunk({
        id: createChunkId(),
        title: input.title,
        content: input.content,
        language: input.language,
        sourceLabel: input.sourceLabel,
        sourceUrl: input.sourceUrl ?? null,
        isActive: input.isActive ? 1 : 0,
        createdBy: ctx.user.id,
      });
      await refreshRagIndex();
      return { success: true } as const;
    }),
    update: adminProcedure
      .input(z.object({ id: z.string().min(4), values: chunkInput }))
      .mutation(async ({ input }) => {
        await db.updateKnowledgeChunk(input.id, {
          ...input.values,
          sourceUrl: input.values.sourceUrl ?? null,
          isActive: input.values.isActive ? 1 : 0,
        });
        await refreshRagIndex();
        return { success: true } as const;
      }),
    delete: adminProcedure.input(z.object({ id: z.string().min(4) })).mutation(async ({ input }) => {
      await db.deleteKnowledgeChunk(input.id);
      await refreshRagIndex();
      return { success: true } as const;
    }),
  }),
});

export type AppRouter = typeof appRouter;
