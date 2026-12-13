/**
 * Multi-dimensional registry query & tier-priority ranking engine.
 * Ranks Showcase (S) > Verified (A) > Community (B) by default while combining
 * exact slug/category/tag/summary/provenance relevance scores.
 */
export function searchRegistryAssets(assets, filter = {}) {
    const tokens = (filter.query ?? '')
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .filter(Boolean);
    const scored = [];
    for (const entry of assets) {
        if (filter.category && entry.category !== filter.category)
            continue;
        if (filter.subcategory && entry.subcategory !== filter.subcategory)
            continue;
        if (filter.tier && entry.tier !== filter.tier)
            continue;
        if (filter.complexity && entry.complexity !== filter.complexity)
            continue;
        if (filter.style && entry.style !== filter.style)
            continue;
        if (filter.renderMode && !entry.renderModes.includes(filter.renderMode))
            continue;
        if (typeof filter.maxTriangles === 'number' && entry.estimatedTriangles > filter.maxTriangles)
            continue;
        if (filter.hasProvenance && !entry.provenance?.promptSummary)
            continue;
        // Tier baseline priority: S=30, A=20, B=10
        let score = entry.tierRank * 10;
        if (tokens.length > 0) {
            const haySlug = entry.slug.toLowerCase();
            const hayName = entry.name.toLowerCase();
            const hayTags = entry.tags.join(' ').toLowerCase();
            const hayCat = `${entry.category} ${entry.subcategory} ${entry.style} ${entry.complexity}`.toLowerCase();
            const hayDesc = `${entry.summary} ${entry.provenance.promptSummary}`.toLowerCase();
            let matchedTokens = 0;
            for (const tok of tokens) {
                let tokScore = 0;
                if (haySlug === tok)
                    tokScore += 120;
                else if (haySlug.includes(tok))
                    tokScore += 60;
                if (hayName.includes(tok))
                    tokScore += 45;
                if (hayTags.includes(tok))
                    tokScore += 35;
                if (hayCat.includes(tok))
                    tokScore += 25;
                if (hayDesc.includes(tok))
                    tokScore += 15;
                if (tokScore > 0) {
                    matchedTokens += 1;
                    score += tokScore;
                }
            }
            if (matchedTokens === 0)
                continue;
            // Full-token match bonus
            if (matchedTokens === tokens.length)
                score += 30;
        }
        scored.push({ entry, score });
    }
    scored.sort((a, b) => {
        if (b.score !== a.score)
            return b.score - a.score;
        if (b.entry.tierRank !== a.entry.tierRank)
            return b.entry.tierRank - a.entry.tierRank;
        return a.entry.slug.localeCompare(b.entry.slug);
    });
    const limit = filter.limit && filter.limit > 0 ? filter.limit : scored.length;
    return scored.slice(0, limit).map((s) => s.entry);
}
