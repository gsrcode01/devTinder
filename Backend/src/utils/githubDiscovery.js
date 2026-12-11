const cache = new Map();
const pendingPages = new Map();
const pageSize = 10;
const cacheDuration = 15 * 60 * 1000;

async function github(path, query, deadline) {
    const url = new URL(path, "https://api.github.com");
    url.search = new URLSearchParams(query).toString();
    const headers = {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2026-03-10",
        "User-Agent": "DevTinder",
    };
    if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    const timeout = AbortSignal.timeout(8000);
    const signal = deadline ? AbortSignal.any([timeout, deadline]) : timeout;
    const response = await fetch(url, { headers, signal });
    if (!response.ok) {
        const rateLimited = response.status === 429 || (
            response.status === 403 && (
                response.headers.get("x-ratelimit-remaining") === "0" ||
                response.headers.has("retry-after")
            )
        );
        throw Object.assign(new Error("GitHub request failed"), {
            status: rateLimited ? 429 : response.status,
        });
    }
    return response.json();
}

function publicUrl(value) {
    if (!value?.trim()) return undefined;
    try {
        const input = value.trim();
        const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(input) ? input : `https://${input}`);
        if (["http:", "https:"].includes(url.protocol) && !url.username && !url.password) {
            return url.href;
        }
    } catch {
        return undefined;
    }
}

function toCard(profile, repositories = []) {
    const publicRepos = repositories.filter((repo) => !repo.private && !repo.fork);
    const languageCounts = new Map();
    for (const repo of publicRepos) {
        if (repo.language) {
            languageCounts.set(repo.language, (languageCounts.get(repo.language) || 0) + 1);
        }
    }
    const skills = [...languageCounts.keys()].sort((a, b) => languageCounts.get(b) - languageCounts.get(a));

    return {
        _id: `github:${profile.id}`,
        firstName: profile.name?.trim() || profile.login,
        githubLogin: profile.login,
        photourl: publicUrl(profile.avatar_url),
        about: profile.bio,
        skills,
        location: profile.location,
        company: profile.company,
        portfolioUrl: publicUrl(profile.blog),
        githubUrl: publicUrl(profile.html_url),
        projects: publicRepos.slice(0, 5).map((repo) => ({
            id: repo.id,
            name: repo.name,
            url: publicUrl(repo.html_url),
            language: repo.language,
        })).filter((repo) => repo.url),
        followers: profile.followers,
    };
}

async function enrich(candidate, signal) {
    const endpoint = "/users/" + encodeURIComponent(candidate.login);
    const [profile, repositories] = await Promise.allSettled([
        github(endpoint, undefined, signal),
        github(endpoint + "/repos", { type: "owner", sort: "pushed", per_page: 30 }, signal),
    ]);
    return toCard(
        profile.status === "fulfilled" ? profile.value : candidate,
        repositories.status === "fulfilled" ? repositories.value : [],
    );
}

async function loadPage(page) {
    const result = await github("/search/users", {
        q: "location:india type:user",
        page,
        per_page: pageSize,
    });
    const data = [];
    const deadline = AbortSignal.timeout(4000);
    for (let offset = 0; offset < result.items.length; offset += 3) {
        const candidates = result.items.slice(offset, offset + 3);
        const cards = deadline.aborted
            ? candidates.map((candidate) => toCard(candidate))
            : await Promise.all(candidates.map((candidate) => enrich(candidate, deadline)));
        data.push(...cards);
    }
    const value = {
        data,
        hasMore: page * pageSize < Math.min(result.total_count, 1000),
    };
    cache.set(page, { value, expires: Date.now() + cacheDuration });
    return value;
}

function getIndiaDevelopers(page) {
    const cached = cache.get(page);
    if (cached?.expires > Date.now()) return cached.value;
    if (!pendingPages.has(page)) {
        pendingPages.set(page, loadPage(page).finally(() => pendingPages.delete(page)));
    }
    return pendingPages.get(page);
}

module.exports = { getIndiaDevelopers };\n