export interface GithubHealth {
  stars: number;
  openIssues: number;
  pushedAt: string | null;
  license: string | null;
}

export async function fetchGithubHealth(
  repoUrl: string,
  token?: string,
): Promise<GithubHealth> {
  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/#]+)/i);
  if (!match) {
    throw new Error(`Not a GitHub URL: ${repoUrl}`);
  }
  const [, owner, repo] = match;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "ai-stack-observatory",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo.replace(/\.git$/, "")}`, {
    headers,
  });
  if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
  const body = (await res.json()) as {
    stargazers_count?: number;
    open_issues_count?: number;
    pushed_at?: string;
    license?: { spdx_id?: string };
  };
  return {
    stars: body.stargazers_count ?? 0,
    openIssues: body.open_issues_count ?? 0,
    pushedAt: body.pushed_at ?? null,
    license: body.license?.spdx_id ?? null,
  };
}
