import { ObservatoryError, type CatalogSource } from "../catalog-types.js";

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
  repositoryId?: number;
  sources?: CatalogSource[];
  checkedAt?: string;
}

const API = "https://api.github.com";
const DOCUMENT_LIMIT = 24_000;

export function parseGithubRepo(input: string): { owner: string; repo: string } | null {
  if (typeof input !== "string" || /[\\\s%]/.test(input.trim())) return null;
  try {
    const url = new URL(input.trim());
    if (url.protocol !== "https:" || url.hostname.toLowerCase() !== "github.com" ||
        url.port || url.username || url.password || url.search || url.hash) return null;
    // Reject dot segments before URL's normalization can turn them into a different repository.
    if (/\/(?:\.|\.\.)(?:\/|$)/.test(input.trim())) return null;
    const match = url.pathname.match(/^\/([a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?)\/([a-z0-9_.-]{1,100})\/?$/i);
    if (!match) return null;
    const repo = match[2].replace(/\.git$/i, "");
    if (!repo || repo === "." || repo === "..") return null;
    return { owner: match[1].toLowerCase(), repo: repo.toLowerCase() };
  } catch {
    return null;
  }
}

/** Limits decoded response bytes, including responses without Content-Length. */
export async function readBoundedResponse(response: Response, limit: number): Promise<string> {
  if (Number(response.headers.get("content-length")) > limit) {
    await response.body?.cancel();
    throw new ObservatoryError("response_too_large", "Remote response exceeded the intake size limit", 502);
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const chunks: string[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > limit) {
        await reader.cancel();
        throw new ObservatoryError("response_too_large", "Remote response exceeded the intake size limit", 502);
      }
      chunks.push(decoder.decode(value, { stream: true }));
    }
    chunks.push(decoder.decode());
    return chunks.join("");
  } finally {
    reader.releaseLock();
  }
}

async function githubJson(path: string, token?: string, limit = 350_000): Promise<unknown> {
  let url = new URL(path, API);
  const signal = AbortSignal.timeout(12_000);
  try {
    for (let redirect = 0; redirect <= 3; redirect += 1) {
      if (url.origin !== API || url.username || url.password ||
          !/^\/(repos\/|repositories\/\d+(?:\/|$)|search\/repositories$)/.test(url.pathname)) {
        throw new ObservatoryError("github_redirect", "GitHub returned an unsafe redirect", 502);
      }
      const response = await fetch(url, {
        headers: {
          Accept: "application/vnd.github+json", "User-Agent": "ai-stack-observatory",
          "X-GitHub-Api-Version": "2022-11-28",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        redirect: "manual", signal,
      });
      if ([301, 302, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        await response.body?.cancel();
        if (!location) throw new ObservatoryError("github_redirect", "GitHub redirect has no destination", 502);
        url = new URL(location, url);
        continue;
      }
      if (!response.ok) {
        await response.body?.cancel();
        if (response.status === 404) throw new ObservatoryError("github_not_found", "GitHub repository or document is missing, private, or inaccessible to the configured token", 404);
        if (response.status === 429 || (response.status === 403 &&
            (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after")))) {
          throw new ObservatoryError("github_rate_limited", "GitHub rate limit reached; retry after the service limit resets", 429);
        }
        if (response.status === 401 || response.status === 403) throw new ObservatoryError("github_access_denied", "GitHub denied access; check token permissions or service rate limits", response.status);
        throw new ObservatoryError("github_unavailable", `GitHub HTTP ${response.status}`, 502);
      }
      return JSON.parse(await readBoundedResponse(response, limit)) as unknown;
    }
    throw new ObservatoryError("github_redirect", "GitHub exceeded the redirect limit", 502);
  } catch (error) {
    if (error instanceof ObservatoryError) throw error;
    throw new ObservatoryError("github_unavailable", signal.aborted ? "GitHub request timed out" : "GitHub returned an unreadable response or could not be reached", 502);
  }
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ObservatoryError("github_response", "GitHub returned an invalid object", 502);
  return value as Record<string, unknown>;
}
const text = (value: unknown): string | null => typeof value === "string" && value.trim() ? value : null;
const count = (value: unknown): number => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;

function relevantDocument(path: string): number {
  if (/^(?:license|copying)(?:\.(?:md|txt|rst))?$/i.test(path)) return 90;
  if (!/\.(md|mdx|rst|txt)$/i.test(path) || /(^|\/)(agents|claude|contributing|changelog|code_of_conduct)\./i.test(path)) return 0;
  if (/compat|limitations|unsupported/i.test(path)) return 100;
  if (/architect|storage|deploy|install|getting.started|quickstart|operations|security/i.test(path)) return 70;
  if (/(^|\/)readme\./i.test(path) && path.includes("/")) return 20;
  return 0;
}

async function fetchDocument(owner: string, repo: string, branch: string, path: string | null, token: string | undefined, checkedAt: string): Promise<CatalogSource> {
  const endpoint = path === null ? "readme" : `contents/${path.split("/").map(encodeURIComponent).join("/")}`;
  const id = path === null ? "readme" : `doc:${path}`;
  const url = `https://github.com/${owner}/${repo}/blob/${encodeURIComponent(branch)}/${path ?? "README.md"}`;
  try {
    let content: string;
    let actualPath = path ?? "README.md";
    if (path && !token) {
      // Public documents do not need to consume the anonymous GitHub API quota.
      const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(branch)}/${path.split("/").map(encodeURIComponent).join("/")}`;
      const response = await fetch(rawUrl, { redirect: "error", signal: AbortSignal.timeout(12_000) });
      if (!response.ok) {
        await response.body?.cancel();
        throw new ObservatoryError("github_document", `Primary document returned HTTP ${response.status}`, 502);
      }
      content = await readBoundedResponse(response, 200_000);
    } else {
      const body = object(await githubJson(`/repos/${owner}/${repo}/${endpoint}?ref=${encodeURIComponent(branch)}`, token));
      if (body.type !== "file" || body.encoding !== "base64" || typeof body.content !== "string") {
        throw new ObservatoryError("github_document", "GitHub did not return a bounded text document", 502);
      }
      content = Buffer.from(body.content, "base64").toString("utf8");
      actualPath = text(body.path) ?? actualPath;
    }
    if (!content.trim() || content.includes("\u0000")) throw new ObservatoryError("github_document", "Document is empty or not text", 502);
    return {
      id, url: `https://github.com/${owner}/${repo}/blob/${encodeURIComponent(branch)}/${actualPath.split("/").map(encodeURIComponent).join("/")}`,
      title: actualPath, checkedAt, excerpt: content.slice(0, DOCUMENT_LIMIT), status: "available",
      ...(content.length > DOCUMENT_LIMIT ? { error: `Excerpt truncated at ${DOCUMENT_LIMIT} characters` } : {}),
    };
  } catch (error) {
    return { id, url, title: path ?? "README", checkedAt, excerpt: "", status: "unavailable", error: error instanceof Error ? error.message : "Document could not be fetched" };
  }
}

export async function fetchGithubSnapshot(repoUrl: string, token?: string): Promise<GithubSnapshot> {
  const parsed = parseGithubRepo(repoUrl);
  if (!parsed) throw new ObservatoryError("invalid_github_url", "Enter an HTTPS github.com/owner/repository URL without credentials, query, fragment, or extra path", 400);
  const body = object(await githubJson(`/repos/${parsed.owner}/${parsed.repo}`, token));
  const canonical = typeof body.html_url === "string" ? parseGithubRepo(body.html_url) : null;
  if (!canonical || typeof body.id !== "number" || !Number.isSafeInteger(body.id) || body.id <= 0) {
    throw new ObservatoryError("github_response", "GitHub did not supply a valid canonical repository identity", 502);
  }
  const { owner, repo } = canonical;
  const checkedAt = new Date().toISOString();
  const branch = text(body.default_branch) ?? "HEAD";
  const metadata = JSON.stringify({
    id: body.id, full_name: `${owner}/${repo}`, description: body.description, license: body.license,
    language: body.language, topics: body.topics, archived: body.archived, pushed_at: body.pushed_at,
    default_branch: branch, homepage: body.homepage,
  });
  const sources: CatalogSource[] = [{
    id: "github-metadata", url: `${API}/repos/${owner}/${repo}`, title: "GitHub repository metadata",
    checkedAt, excerpt: metadata, status: "available",
  }];
  const readme = await fetchDocument(owner, repo, branch, null, token, checkedAt);
  sources.push(readme);
  // Read only documentation; never clone, install, execute, or follow external README URLs.
  const candidates = new Map<string, number>();
  for (const match of readme.excerpt.matchAll(/\]\(([^\s)]+)(?:\s+"[^"]*")?\)/g)) {
    const linked = match[1].replace(/^\.\//, "").split("#")[0];
    if (!linked || /[:?%\\]/.test(linked) || linked.startsWith("/") || linked.split("/").includes("..")) continue;
    const score = relevantDocument(linked);
    if (score) candidates.set(linked, score + 10);
  }
  try {
    const tree = object(await githubJson(`/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`, token, 2_000_000));
    if (!Array.isArray(tree.tree)) throw new Error("GitHub returned no document tree");
    for (const item of tree.tree.slice(0, 12_000)) {
      if (!item || typeof item !== "object") continue;
      const file = item as Record<string, unknown>;
      if (file.type !== "blob" || typeof file.path !== "string" || Number(file.size) > 200_000) continue;
      const score = relevantDocument(file.path);
      if (score) candidates.set(file.path, Math.max(score, candidates.get(file.path) ?? 0));
    }
    if (tree.truncated === true) sources.push({ id: "document-discovery", url: `${API}/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`, title: "Document discovery", checkedAt, excerpt: "", status: "unavailable", error: "GitHub truncated the repository tree; documentation coverage is partial" });
  } catch (error) {
    sources.push({ id: "document-discovery", url: `${API}/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`, title: "Document discovery", checkedAt, excerpt: "", status: "unavailable", error: error instanceof Error ? error.message : "Document tree could not be fetched" });
  }
  const paths = [...candidates].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 4).map(([path]) => path);
  sources.push(...await Promise.all(paths.map(path => fetchDocument(owner, repo, branch, path, token, checkedAt))));
  const license = body.license && typeof body.license === "object" ? text((body.license as Record<string, unknown>).spdx_id) : null;
  return {
    owner, repo, htmlUrl: `https://github.com/${owner}/${repo}`, repositoryId: body.id, checkedAt, sources,
    description: text(body.description), homepage: text(body.homepage), stars: count(body.stargazers_count),
    forks: count(body.forks_count), openIssues: count(body.open_issues_count), pushedAt: text(body.pushed_at),
    license: license === "NOASSERTION" ? null : license, language: text(body.language),
    topics: Array.isArray(body.topics) ? body.topics.filter((value): value is string => typeof value === "string").slice(0, 30) : [],
    defaultBranch: text(body.default_branch), readmeExcerpt: readme.excerpt,
  };
}

export async function fetchGithubHealth(repoUrl: string, token?: string): Promise<GithubHealth> {
  const parsed = parseGithubRepo(repoUrl);
  if (!parsed) throw new ObservatoryError("invalid_github_url", "Enter an HTTPS github.com/owner/repository URL without credentials, query, fragment, or extra path", 400);
  const body = object(await githubJson(`/repos/${parsed.owner}/${parsed.repo}`, token));
  const license = body.license && typeof body.license === "object" ? text((body.license as Record<string, unknown>).spdx_id) : null;
  return { stars: count(body.stargazers_count), openIssues: count(body.open_issues_count), pushedAt: text(body.pushed_at), license: license === "NOASSERTION" ? null : license };
}

export async function searchGithubRepositories(query: string, token?: string): Promise<string[]> {
  const body = object(await githubJson(`/search/repositories?q=${encodeURIComponent(query.slice(0, 240))}&per_page=8`, token));
  if (!Array.isArray(body.items)) throw new ObservatoryError("github_response", "GitHub returned invalid repository search results", 502);
  const urls: string[] = [];
  for (const item of body.items) {
    if (!item || typeof item !== "object") continue;
    const result = item as Record<string, unknown>;
    if (result.fork === true || result.archived === true || typeof result.html_url !== "string") continue;
    const repo = parseGithubRepo(result.html_url);
    if (repo) urls.push(`https://github.com/${repo.owner}/${repo.repo}`);
  }
  return [...new Set(urls)];
}
