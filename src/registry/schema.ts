import { z } from 'zod';
import type { AssetTier, AssetTierLabel } from '../core/types.js';

export const TIER_RANK: Record<AssetTier, number> = {
  S: 3,
  A: 2,
  B: 1,
};

export const TIER_TO_LABEL: Record<AssetTier, AssetTierLabel> = {
  S: 'showcase',
  A: 'verified',
  B: 'community',
};

export const AuthorSchema = z.object({
  name: z.string().min(1),
  handle: z.string().min(1),
  url: z.string().url().optional(),
});

export const ParamDefSchema = z.object({
  type: z.enum(['number', 'boolean', 'color', 'select', 'string']),
  label: z.string().min(1),
  default: z.union([z.number(), z.boolean(), z.string()]),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().optional(),
  options: z.array(z.string()).optional(),
  description: z.string().optional(),
});

export const AssetMetaSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'id must be lowercase kebab-case'),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug must be lowercase kebab-case'),
  name: z.string().min(2).max(100),
  summary: z.string().min(12).max(320),
  category: z.string().min(2),
  subcategory: z.string().min(2),
  tier: z.enum(['S', 'A', 'B']),
  tierLabel: z.enum(['showcase', 'verified', 'community']),
  complexity: z.enum(['L1', 'L2', 'L3']),
  style: z.enum(['photoreal', 'editorial', 'minimalist', 'industrial', 'cinematic']),
  renderModes: z.array(z.enum(['realtime', 'pathtraced'])).min(1),
  defaultStudio: z.enum(['apple-keynote', 'warm-gallery', 'cyber-studio', 'daylight-clean']),
  normalization: z.enum(['unit-1m', 'stage-scale']),
  estimatedTriangles: z.number().int().positive(),
  license: z.enum(['MIT', 'CC0-1.0', 'Apache-2.0']),
  tags: z.array(z.string().min(1)).min(2).max(16),
  author: AuthorSchema,
  cameraPreset: z
    .object({
      position: z.tuple([z.number(), z.number(), z.number()]),
      target: z.tuple([z.number(), z.number(), z.number()]),
      fov: z.number().min(15).max(90).optional(),
    })
    .optional(),
  paramsSchema: z.record(z.string(), ParamDefSchema),
});

export const AssetProvenanceSchema = z.object({
  schema: z.literal('openassets-3d-provenance-v1'),
  assetId: z.string().min(1),
  createdAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'createdAt must be YYYY-MM-DD'),
  author: AuthorSchema,
  tools: z.array(z.string().min(1)).min(1),
  promptSummary: z.string().min(10).max(500),
  promptFile: z.string().optional(),
  designNotes: z.string().min(8).max(1000),
  iterations: z
    .array(
      z.object({
        round: z.number().int().positive(),
        note: z.string().min(4),
      }),
    )
    .min(1),
  references: z.array(
    z.object({
      path: z.string().optional(),
      url: z.string().url().optional(),
      caption: z.string().min(2),
      license: z.string().min(2),
    }),
  ),
  licenseDeclaration: z.string().min(10),
});

export const TaxonomySchema = z.object({
  schema: z.literal('openassets-3d-taxonomy-v1'),
  version: z.string(),
  tiers: z.array(
    z.object({
      id: z.enum(['S', 'A', 'B']),
      label: z.enum(['showcase', 'verified', 'community']),
      rank: z.number().int(),
      title: z.string(),
      description: z.string(),
    }),
  ),
  complexities: z.array(
    z.object({
      id: z.enum(['L1', 'L2', 'L3']),
      label: z.string(),
      title: z.string(),
      description: z.string(),
    }),
  ),
  categories: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string(),
      subcategories: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
        }),
      ),
    }),
  ),
});

export type Taxonomy = z.infer<typeof TaxonomySchema>;
