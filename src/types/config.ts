import { z } from "zod";
import { parseSchedule } from "../core/scheduler";
import {
  DEFAULT_MERGE_CAP,
  DEFAULT_PRUNE_OLDER_THAN_DAYS,
  DEFAULT_PRUNE_SCORE_THRESHOLD,
  DEFAULT_EXPORT_SCHEDULE,
  DEFAULT_MAINTENANCE_SCHEDULE,
  DEFAULT_LOG_LEVEL,
  DEFAULT_CLAUDE_MEM_DB,
  DEFAULT_KEEP_TAGS,
  DEFAULT_ACCESS_WINDOW_MONTHS,
  DEFAULT_CONTRIBUTION_RETENTION_DAYS,
} from "../core/constants";

export const ScoringWeightsSchema = z.object({
  typeWeight: z.number().min(0).max(1).default(0.3),
  recencyWeight: z.number().min(0).max(1).default(0.2),
  thirdWeight: z.number().min(0).max(1).default(0.5),
});

export const EvictionSchema = z.object({
  strategy: z.enum(["hook", "passive"]).default("passive"),
  accessWindowMonths: z.number().int().positive().default(DEFAULT_ACCESS_WINDOW_MONTHS),
  scoring: ScoringWeightsSchema.default({}),
});

export const ExportConfigSchema = z.object({
  types: z.array(z.string()).default([]),
  keywords: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  schedule: z.string().default(DEFAULT_EXPORT_SCHEDULE),
});

export const RemoteConfigSchema = z.object({
  type: z.enum(["github", "gitlab", "bitbucket"]).default("github"),
  repo: z.string().min(1),
  branch: z.string().default("main"),
  autoMerge: z.boolean().default(true),
  host: z.string().optional(),
  protocol: z.enum(["https", "ssh"]).default("https"),
});

export const ProjectConfigSchema = z.object({
  enabled: z.boolean().default(true),
  memProject: z.string().optional(),
  remote: RemoteConfigSchema,
  export: ExportConfigSchema.default({}),
  eviction: EvictionSchema.optional(),
});

export const ProfilesConfigSchema = z.object({
  enabled: z.boolean().default(false),
  anonymizeOthers: z.boolean().default(true),
});

export const DistillationConfigSchema = z.object({
  enabled: z.boolean().default(false),
  provider: z.enum(["anthropic", "github-copilot"]).default("github-copilot"),
  model: z.string().default("claude-sonnet-4-20250514"),
  schedule: z.enum(["after-merge", "weekly", "manual"]).default("after-merge"),
  excludeTypes: z.array(z.string()).default([]),
  minObservations: z.number().int().positive().default(20),
  reviewers: z.array(z.string()).default([]),
  maxTokenBudget: z.number().int().positive().default(100000),
  allowExternalApi: z.boolean().default(false),
});

export const GlobalConfigSchema = z.object({
  devName: z.string().min(1),
  evictionStrategy: z.enum(["hook", "passive"]).default("passive"),
  evictionKeepTagged: z.array(z.string()).default(DEFAULT_KEEP_TAGS),
  maintenanceSchedule: z.enum(["weekly", "biweekly", "monthly"]).default(DEFAULT_MAINTENANCE_SCHEDULE),
  maintenancePruneOlderThanDays: z.number().int().positive().default(DEFAULT_PRUNE_OLDER_THAN_DAYS),
  maintenancePruneScoreThreshold: z.number().min(0).max(1).default(DEFAULT_PRUNE_SCORE_THRESHOLD),
  mergeCapPerProject: z.number().int().positive().default(DEFAULT_MERGE_CAP),
  exportSchedule: z
    .string()
    .default(DEFAULT_EXPORT_SCHEDULE)
    .superRefine((value, ctx) => {
      try {
        parseSchedule(value);
      } catch (err) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: (err as Error).message });
      }
    }),
  exportMode: z.enum(["snapshot", "delta"]).default("snapshot"),
  logLevel: z.enum(["debug", "info", "warn", "error"]).default(DEFAULT_LOG_LEVEL),
  claudeMemDbPath: z.string().default(DEFAULT_CLAUDE_MEM_DB),
  autoDiscover: z.boolean().default(false),
  /** remote/export settings for auto-discovered projects; default: copy the first enabled project */
  discoverTemplate: ProjectConfigSchema.pick({ remote: true, export: true }).optional(),
  contributionRetentionDays: z.number().int().positive().default(DEFAULT_CONTRIBUTION_RETENTION_DAYS),
  profiles: ProfilesConfigSchema.default({}),
  distillation: DistillationConfigSchema.default({}),
});

export const ConfigSchema = z.object({
  $schema: z.string().optional(),
  global: GlobalConfigSchema,
  projects: z.record(z.string(), ProjectConfigSchema),
});

export type ScoringWeights = z.infer<typeof ScoringWeightsSchema>;
export type EvictionConfig = z.infer<typeof EvictionSchema>;
export type ExportConfig = z.infer<typeof ExportConfigSchema>;
export type RemoteConfig = z.infer<typeof RemoteConfigSchema>;
export type ProjectConfig = z.infer<typeof ProjectConfigSchema>;
export type ProfilesConfig = z.infer<typeof ProfilesConfigSchema>;
export type DistillationConfig = z.infer<typeof DistillationConfigSchema>;
export type GlobalConfig = z.infer<typeof GlobalConfigSchema>;
export type Config = z.infer<typeof ConfigSchema>;
