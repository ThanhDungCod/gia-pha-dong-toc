import fs from "fs/promises";
import path from "path";
import { FamilyConfig, Person } from "@/types/family";

const DATA_DIR = path.join(process.cwd(), "data");
const FAMILY_LOCAL_PATH = path.join(DATA_DIR, "family.json");
const CONFIG_LOCAL_PATH = path.join(DATA_DIR, "config.json");

interface GitHubEnv {
  token: string;
  owner: string;
  repo: string;
  branch: string;
}

function getGitHubEnv(): GitHubEnv | null {
  const token = process.env.GITHUB_TOKEN?.trim();
  const owner = process.env.GITHUB_OWNER?.trim();
  const repo = process.env.GITHUB_REPO?.trim();
  const branch = process.env.GITHUB_BRANCH?.trim() || "main";

  if (token && owner && repo) {
    return { token, owner, repo, branch };
  }
  return null;
}

export function getStorageMode(): "github" | "local" {
  return getGitHubEnv() ? "github" : "local";
}

async function readGitHubFile<T>(
  repoPath: string,
  env: GitHubEnv
): Promise<{ data: T; sha: string }> {
  const url = `https://api.github.com/repos/${env.owner}/${env.repo}/contents/${repoPath}?ref=${encodeURIComponent(
    env.branch
  )}`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${env.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub read failed (${res.status}): ${text}`);
  }

  const json = (await res.json()) as { content: string; sha: string };
  const decoded = Buffer.from(json.content, "base64").toString("utf8");
  return {
    data: JSON.parse(decoded) as T,
    sha: json.sha,
  };
}

async function writeGitHubFile<T>(
  repoPath: string,
  data: T,
  commitMessage: string,
  env: GitHubEnv
): Promise<void> {
  // Lấy sha hiện tại để tránh conflict khi commit lên GitHub
  let sha: string | undefined;
  try {
    const current = await readGitHubFile<T>(repoPath, env);
    sha = current.sha;
  } catch {
    sha = undefined;
  }

  const contentString = JSON.stringify(data, null, 2) + "\n";
  const contentBase64 = Buffer.from(contentString, "utf8").toString("base64");

  const url = `https://api.github.com/repos/${env.owner}/${env.repo}/contents/${repoPath}`;
  const res = await fetch(url, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${env.token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({
      message: commitMessage,
      content: contentBase64,
      branch: env.branch,
      ...(sha ? { sha } : {}),
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub write failed (${res.status}): ${text}`);
  }
}

export async function readFamilyPeople(): Promise<Person[]> {
  const gh = getGitHubEnv();
  if (gh) {
    try {
      const { data } = await readGitHubFile<Person[]>("data/family.json", gh);
      return data;
    } catch (err) {
      console.warn("Falling back to local family.json:", err);
    }
  }
  const raw = await fs.readFile(FAMILY_LOCAL_PATH, "utf8");
  return JSON.parse(raw) as Person[];
}

export async function writeFamilyPeople(
  people: Person[],
  commitMessage = "Cập nhật dữ liệu gia phả"
): Promise<void> {
  const gh = getGitHubEnv();
  if (gh) {
    await writeGitHubFile("data/family.json", people, commitMessage, gh);
    // Nếu chạy local có cả env GitHub thì đồng bộ luôn file local (bỏ qua lỗi read-only trên Vercel)
    try {
      await fs.writeFile(
        FAMILY_LOCAL_PATH,
        JSON.stringify(people, null, 2) + "\n",
        "utf8"
      );
    } catch {
      // Vercel production filesystem là read-only, bỏ qua
    }
    return;
  }

  await fs.writeFile(
    FAMILY_LOCAL_PATH,
    JSON.stringify(people, null, 2) + "\n",
    "utf8"
  );
}

export async function readFamilyConfig(): Promise<FamilyConfig> {
  const gh = getGitHubEnv();
  if (gh) {
    try {
      const { data } = await readGitHubFile<FamilyConfig>("data/config.json", gh);
      return data;
    } catch (err) {
      console.warn("Falling back to local config.json:", err);
    }
  }
  const raw = await fs.readFile(CONFIG_LOCAL_PATH, "utf8");
  return JSON.parse(raw) as FamilyConfig;
}

export async function writeFamilyConfig(
  config: FamilyConfig,
  commitMessage = "Cập nhật thông tin phả ký dòng họ"
): Promise<void> {
  const gh = getGitHubEnv();
  if (gh) {
    await writeGitHubFile("data/config.json", config, commitMessage, gh);
    try {
      await fs.writeFile(
        CONFIG_LOCAL_PATH,
        JSON.stringify(config, null, 2) + "\n",
        "utf8"
      );
    } catch {
      // Vercel read-only filesystem
    }
    return;
  }

  await fs.writeFile(
    CONFIG_LOCAL_PATH,
    JSON.stringify(config, null, 2) + "\n",
    "utf8"
  );
}
