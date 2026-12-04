import { z } from "zod";

export const contentAnalysisSchema = z.object({
  mainSubject: z.string().trim().min(1),
  centralIdeas: z.array(z.string().trim().min(1)).min(1).max(8),
  arguments: z.array(z.string().trim().min(1)).max(8),
  keyFacts: z.array(z.string().trim().min(1)).max(10),
  targetAudience: z.string().trim().min(1),
  tone: z.string().trim().min(1),
  possibleCtas: z.array(z.string().trim().min(1)).max(5),
  originalStructure: z.string().trim().min(1),
});

export type ContentAnalysis = z.infer<typeof contentAnalysisSchema>;
