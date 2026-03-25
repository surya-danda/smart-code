const axios = require('axios');

const GITHUB_API_BASE = 'https://api.github.com';
const MAX_FILES = 5;
const CODE_EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx', '.py', '.java', '.go', '.cpp', '.c', '.cs', '.rb', '.php', '.rs', '.swift'];

/**
 * Parse a GitHub repo URL into owner/repo.
 * Supports: https://github.com/owner/repo and github.com/owner/repo
 */
function parseRepoUrl(url) {
  const match = url.match(/github\.com\/([^/]+)\/([^/\s?#]+)/);
  if (!match) throw new Error('Invalid GitHub repository URL');
  return { owner: match[1], repo: match[2].replace(/\.git$/, '') };
}

/**
 * Fetch the file tree of a GitHub repository.
 * Returns up to MAX_FILES code files.
 */
async function fetchRepoFiles(repoUrl) {
  const { owner, repo } = parseRepoUrl(repoUrl);
  const headers = { Accept: 'application/vnd.github.v3+json' };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `token ${process.env.GITHUB_TOKEN}`;
  }

  // Get default branch
  const repoInfo = await axios.get(`${GITHUB_API_BASE}/repos/${owner}/${repo}`, { headers, timeout: 10000 });
  const defaultBranch = repoInfo.data.default_branch || 'main';

  // Get file tree
  const treeRes = await axios.get(
    `${GITHUB_API_BASE}/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`,
    { headers, timeout: 15000 }
  );

  const allFiles = treeRes.data.tree || [];

  // Filter for code files, skip node_modules/dist/build
  const codeFiles = allFiles.filter((file) => {
    if (file.type !== 'blob') return false;
    const skipDirs = ['node_modules/', 'dist/', 'build/', '.git/', 'vendor/', '__pycache__/'];
    if (skipDirs.some((d) => file.path.includes(d))) return false;
    return CODE_EXTENSIONS.some((ext) => file.path.endsWith(ext));
  });

  // Limit to first MAX_FILES files
  const selectedFiles = codeFiles.slice(0, MAX_FILES);

  // Fetch content for each file
  const fileContents = await Promise.all(
    selectedFiles.map(async (file) => {
      try {
        const contentRes = await axios.get(
          `${GITHUB_API_BASE}/repos/${owner}/${repo}/contents/${file.path}`,
          { headers, timeout: 10000 }
        );
        const content = Buffer.from(contentRes.data.content, 'base64').toString('utf8');
        return {
          path: file.path,
          content,
          size: file.size,
        };
      } catch {
        return { path: file.path, content: null, error: 'Failed to fetch file content' };
      }
    })
  );

  return {
    owner,
    repo,
    defaultBranch,
    totalCodeFiles: codeFiles.length,
    analyzedFiles: fileContents.filter((f) => f.content),
  };
}

module.exports = { fetchRepoFiles, parseRepoUrl };
