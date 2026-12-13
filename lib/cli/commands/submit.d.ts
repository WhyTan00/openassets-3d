export interface SubmitOptions {
    rootDir: string;
    slug: string;
    openPr?: boolean;
    skipRuntime?: boolean;
}
export declare function runSubmitCommand(opts: SubmitOptions): Promise<{
    ok: boolean;
    prTitle: string;
    prBody: string;
    prUrl?: string;
    issues: string[];
}>;
