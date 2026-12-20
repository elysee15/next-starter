// Architecture boundaries (spec §4.1). Every violation is an error.
//
// Oxlint overrides REPLACE a rule's options instead of merging them, so the
// `no-restricted-imports` rule is configured once per group of files, and the
// groups never overlap: each one carries its full list of restrictions.
// Type-only import: the file must load with no runtime dependency, because the
// lint test copies it alone into a temporary folder.
import type { OxlintConfig } from "oxlint";

type Path = { name: string; message: string };
type Pattern = { group?: string[]; regex?: string; message: string };
type Restrictions = { paths: Path[]; patterns: Pattern[] };

const FORBIDDEN_PACKAGES: Restrictions = {
  paths: [
    { name: "axios", message: "Use native fetch through @/lib/api-client (D12)." },
    { name: "dayjs", message: "Use date-fns through @/lib/dates." },
    { name: "moment", message: "Use date-fns through @/lib/dates." },
    { name: "luxon", message: "Use date-fns through @/lib/dates." },
    { name: "zod/v4", message: 'Import from "zod".' },
  ],
  patterns: [
    { regex: "^(axios|dayjs|moment|luxon)/", message: "Forbidden library (spec §4.1 rule 6)." },
  ],
};

const NO_SERVER: Restrictions = {
  paths: [],
  patterns: [
    {
      regex: "^@/server(/|$)|^(\\.\\./)+server(/|$)",
      message: "src/server is only imported by src/app/api/** and src/proxy.ts (rule 4).",
    },
  ],
};

const NO_FEATURES: Restrictions = {
  paths: [],
  patterns: [
    {
      regex: "^@/features(/|$)|^(\\.\\./)+features(/|$)",
      message: "Common layers never import a feature. Promote the code instead (D19).",
    },
  ],
};

// Inside a feature, own code is imported with relative paths only (spec §9).
const NO_FEATURE_ALIAS: Restrictions = {
  paths: [],
  patterns: [
    {
      regex: "^@/features(/|$)",
      message:
        "A feature never imports another feature; use relative paths inside your own feature (rule 1).",
    },
  ],
};

const PURE_MODELS: Restrictions = {
  paths: [
    { name: "@/lib/api-client", message: "models/ stays pure: no I/O (rule 3)." },
    { name: "react", message: "models/ stays pure: no React (rule 3)." },
    { name: "react-dom", message: "models/ stays pure: no React (rule 3)." },
  ],
  patterns: [
    {
      regex: "^(react|react-dom|next)/|^next$|^@/lib/auth(/|$)|^\\.\\./(hooks|components|api)(/|$)",
      message: "models/ stays pure: no React, Next, auth, hooks, components or api (rule 3).",
    },
  ],
};

// A relative import that climbs more levels than the file sits below
// src/features/<f>/ leaves the feature (rule 1).
// shortcut: covers files up to 4 folders deep inside a feature; add a depth if a feature nests deeper.
const FEATURE_DEPTHS = [1, 2, 3, 4] as const;
const escapeFeature = (depth: number): Restrictions => ({
  paths: [],
  patterns: [
    {
      regex: `^(\\.\\./){${depth},}`,
      message:
        "This relative import leaves the feature. A feature never imports another feature (rule 1).",
    },
  ],
});
const featureGlob = (depth: number, tail = "") =>
  `src/features/*/${"*/".repeat(depth - 1)}${tail}*.{ts,tsx}`;

const restrict = (...sets: Restrictions[]): ["error", Restrictions] => [
  "error",
  {
    paths: sets.flatMap((s) => s.paths),
    patterns: sets.flatMap((s) => s.patterns),
  },
];

const featureOverrides = FEATURE_DEPTHS.flatMap((depth) => {
  const files = [featureGlob(depth)];
  if (depth === 4) files.push("src/features/*/*/*/*/**/*.{ts,tsx}");
  const base = [FORBIDDEN_PACKAGES, NO_SERVER, NO_FEATURE_ALIAS, escapeFeature(depth)];
  return [
    {
      files,
      excludeFiles: ["src/features/*/models/**"],
      rules: { "no-restricted-imports": restrict(...base) },
    },
    ...(depth >= 2
      ? [
          {
            files: files.map((f) =>
              f
                .replace("src/features/*/", "src/features/*/models/")
                .replace("models/*/", "models/"),
            ),
            rules: { "no-restricted-imports": restrict(...base, PURE_MODELS) },
          },
        ]
      : []),
  ];
});

const config: OxlintConfig = {
  plugins: ["typescript", "react", "unicorn", "oxc", "import", "node"],
  categories: { correctness: "error" },
  ignorePatterns: [
    ".next/**",
    "storybook-static/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
  ],
  rules: {
    "react/no-danger": "error",
    "no-restricted-imports": restrict(FORBIDDEN_PACKAGES),
  },
  overrides: [
    {
      // Common layers and everything else under src/ that is not a feature, a route or the proxy.
      files: ["src/**/*.{ts,tsx}"],
      excludeFiles: [
        "src/features/**",
        "src/app/**",
        "src/proxy.ts",
        "src/server/**",
        "src/models/**",
      ],
      rules: { "no-restricted-imports": restrict(FORBIDDEN_PACKAGES, NO_SERVER, NO_FEATURES) },
    },
    {
      files: ["src/server/**/*.{ts,tsx}"],
      rules: { "no-restricted-imports": restrict(FORBIDDEN_PACKAGES, NO_FEATURES) },
    },
    {
      files: ["src/models/**/*.{ts,tsx}"],
      rules: {
        "no-restricted-imports": restrict(FORBIDDEN_PACKAGES, NO_SERVER, NO_FEATURES, PURE_MODELS),
      },
    },
    {
      // Routes compose features; only Route Handlers may reach src/server.
      files: ["src/app/**/*.{ts,tsx}"],
      excludeFiles: ["src/app/api/**"],
      rules: { "no-restricted-imports": restrict(FORBIDDEN_PACKAGES, NO_SERVER) },
    },
    ...featureOverrides,
    {
      files: ["src/**/*.{ts,tsx}"],
      excludeFiles: ["src/env.ts"],
      rules: { "node/no-process-env": "error", "no-console": "error" },
    },
    {
      files: ["src/lib/logger.ts"],
      rules: { "no-console": "off" },
    },
    {
      files: ["src/lib/auth/**/*.{ts,tsx}"],
      rules: {
        "no-restricted-globals": [
          "error",
          { name: "localStorage", message: "Tokens are never persisted (rule 7)." },
          { name: "sessionStorage", message: "Tokens are never persisted (rule 7)." },
        ],
      },
    },
  ],
};

export default config;
