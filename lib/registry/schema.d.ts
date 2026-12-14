import { z } from 'zod';
import type { AssetTier, AssetTierLabel } from '../core/types.js';
export declare const TIER_RANK: Record<AssetTier, number>;
export declare const TIER_TO_LABEL: Record<AssetTier, AssetTierLabel>;
export declare const AuthorSchema: z.ZodObject<{
    name: z.ZodString;
    handle: z.ZodString;
    url: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const ParamDefSchema: z.ZodObject<{
    type: z.ZodEnum<{
        string: "string";
        number: "number";
        boolean: "boolean";
        color: "color";
        select: "select";
    }>;
    label: z.ZodString;
    default: z.ZodUnion<readonly [z.ZodNumber, z.ZodBoolean, z.ZodString]>;
    min: z.ZodOptional<z.ZodNumber>;
    max: z.ZodOptional<z.ZodNumber>;
    step: z.ZodOptional<z.ZodNumber>;
    options: z.ZodOptional<z.ZodArray<z.ZodString>>;
    description: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const AssetMetaSchema: z.ZodObject<{
    id: z.ZodString;
    slug: z.ZodString;
    name: z.ZodString;
    summary: z.ZodString;
    category: z.ZodString;
    subcategory: z.ZodString;
    tier: z.ZodEnum<{
        S: "S";
        A: "A";
        B: "B";
    }>;
    tierLabel: z.ZodEnum<{
        showcase: "showcase";
        verified: "verified";
        community: "community";
    }>;
    complexity: z.ZodEnum<{
        L1: "L1";
        L2: "L2";
        L3: "L3";
    }>;
    style: z.ZodEnum<{
        photoreal: "photoreal";
        editorial: "editorial";
        minimalist: "minimalist";
        industrial: "industrial";
        cinematic: "cinematic";
    }>;
    renderModes: z.ZodArray<z.ZodEnum<{
        realtime: "realtime";
        pathtraced: "pathtraced";
    }>>;
    defaultStudio: z.ZodEnum<{
        "apple-keynote": "apple-keynote";
        "warm-gallery": "warm-gallery";
        "cyber-studio": "cyber-studio";
        "daylight-clean": "daylight-clean";
    }>;
    normalization: z.ZodEnum<{
        "unit-1m": "unit-1m";
        "stage-scale": "stage-scale";
    }>;
    estimatedTriangles: z.ZodNumber;
    license: z.ZodEnum<{
        MIT: "MIT";
        "CC0-1.0": "CC0-1.0";
        "Apache-2.0": "Apache-2.0";
    }>;
    tags: z.ZodArray<z.ZodString>;
    author: z.ZodObject<{
        name: z.ZodString;
        handle: z.ZodString;
        url: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    cameraPreset: z.ZodOptional<z.ZodObject<{
        position: z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber], null>;
        target: z.ZodTuple<[z.ZodNumber, z.ZodNumber, z.ZodNumber], null>;
        fov: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>>;
    paramsSchema: z.ZodRecord<z.ZodString, z.ZodObject<{
        type: z.ZodEnum<{
            string: "string";
            number: "number";
            boolean: "boolean";
            color: "color";
            select: "select";
        }>;
        label: z.ZodString;
        default: z.ZodUnion<readonly [z.ZodNumber, z.ZodBoolean, z.ZodString]>;
        min: z.ZodOptional<z.ZodNumber>;
        max: z.ZodOptional<z.ZodNumber>;
        step: z.ZodOptional<z.ZodNumber>;
        options: z.ZodOptional<z.ZodArray<z.ZodString>>;
        description: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const AssetProvenanceSchema: z.ZodObject<{
    schema: z.ZodLiteral<"openassets-3d-provenance-v1">;
    assetId: z.ZodString;
    createdAt: z.ZodString;
    author: z.ZodObject<{
        name: z.ZodString;
        handle: z.ZodString;
        url: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    tools: z.ZodArray<z.ZodString>;
    promptSummary: z.ZodString;
    promptFile: z.ZodOptional<z.ZodString>;
    designNotes: z.ZodString;
    iterations: z.ZodArray<z.ZodObject<{
        round: z.ZodNumber;
        note: z.ZodString;
    }, z.core.$strip>>;
    references: z.ZodArray<z.ZodObject<{
        path: z.ZodOptional<z.ZodString>;
        url: z.ZodOptional<z.ZodString>;
        caption: z.ZodString;
        license: z.ZodString;
    }, z.core.$strip>>;
    licenseDeclaration: z.ZodString;
}, z.core.$strip>;
export declare const TaxonomySchema: z.ZodObject<{
    schema: z.ZodLiteral<"openassets-3d-taxonomy-v1">;
    version: z.ZodString;
    tiers: z.ZodArray<z.ZodObject<{
        id: z.ZodEnum<{
            S: "S";
            A: "A";
            B: "B";
        }>;
        label: z.ZodEnum<{
            showcase: "showcase";
            verified: "verified";
            community: "community";
        }>;
        rank: z.ZodNumber;
        title: z.ZodString;
        description: z.ZodString;
    }, z.core.$strip>>;
    complexities: z.ZodArray<z.ZodObject<{
        id: z.ZodEnum<{
            L1: "L1";
            L2: "L2";
            L3: "L3";
        }>;
        label: z.ZodString;
        title: z.ZodString;
        description: z.ZodString;
    }, z.core.$strip>>;
    categories: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        description: z.ZodString;
        subcategories: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            title: z.ZodString;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type Taxonomy = z.infer<typeof TaxonomySchema>;
