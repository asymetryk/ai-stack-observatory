export interface GithubHealth {
  stars: number;
  openIssues: number;
  pushedAt: string | null;
  license: string | null;
}

export interface GithubSnapshot extends GithubHealth {
  owner: string;
  repo: string;
  htmlUrl: string;
  description: string | null;
  homepage: string | null;
  forks: number;
  language: string | null;
  topics: string[];
  defaultBranch: string | null;
  readmeExcerpt: string;
}

const UA = { Accept: "application/vnd.github+json", "User-Agent": "ai-stack-observatory" };

function githubHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = { ...UA };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

export function parseGithubRepo(url: string): { owner: string; repo: string } | null {
  const match = url.match(/github\.com\/([^/]+)\/([^/#?]+)/i);
  if (!match) return null;
  return { owner: match[1], repo: match[2].replace(/\.git$/, "") };
}

async function fetchReadmeExcerpt(
  owner: string,
  repo: string,
  token?: string,
): Promise<string> {
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
    headers: githubHeaders(token),
  });
  if (!res.ok) return "";
  const body = (await res.json()) as { content?: string; encoding?: string };
  if (!body.content) return "";
  const raw =
    body.encoding === "base64"
      ? Buffer.from(body.content.replace(/\n/g, ""), "base64").toString("utf8")
      : body.content;
  return raw.slice(0, 8000);
}

export async function fetchGithubHealth(
  repoUrl: string,
  token?: string,
): Promise<GithubHealth> {
  const snapshot = await fetchGithubSnapshot(repoUrl, token);
  return {
    stars: snapshot.stars,
    openIssues: snapshot.openIssues,
    pushedAt: snapshot.pushedAt,
    license: snapshot.license,
  };
}

export async function fetchGithubSnapshot(
  repoUrl: string,
  token?: string,
): Promise<GithubSnapshot> {
  const parsed = parseGithubRepo(repoUrl);
  if (!parsed) throw new Error(`Not a GitHub URL: ${repoUrl}`);
  const { owner, repo } = parsed;
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers: githubHeaders(token),
  });
  if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
  const body = (await res.json()) as {
    description?: string | null;
    homepage?: string | null;
    html_url?: string;
    stargazers_count?: number;
    forks_count?: number;
    open_issues_count?: number;
    pushed_at?: string | null;
    license?: { spdx_id?: string } | null;
    language?: string | null;
    topics?: string[];
    default_branch?: string;
  };
  let readmeExcerpt = "";
  try {
    readmeExcerpt = await fetchReadmeExcerpt(owner, repo, token);
  } catch {
    readmeExcerpt = "";
  }
  return {
    owner,
    repo,
    htmlUrl: body.html_url ?? `https://github.com/${owner}/${repo}`,
    description: body.description ?? null,
    homepage: body.homepage || null,
    stars: body.stargazers_count ?? 0,
    forks: body.forks_count ?? 0,
    openIssues: body.open_issues_count ?? 0,
    pushedAt: body.pushed_at ?? null,
    license: body.license?.spdx_id ?? null,
    language: body.language ?? null,
    topics: body.topics ?? [],
    defaultBranch: body.default_branch ?? null,
    readmeExcerpt,
  };
}
