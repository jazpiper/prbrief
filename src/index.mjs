import * as core from '@actions/core';
import * as github from '@actions/github';
import fs from 'node:fs';

function groupBy(arr, keyFn) {
  const m = new Map();
  for (const x of arr) {
    const k = keyFn(x);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(x);
  }
  return m;
}

function safe(s) {
  return String(s || '').replace(/\r/g, '');
}

async function main() {
  try {
    const repoFull = core.getInput('repo', { required: true });
    const prNum = Number(core.getInput('pr', { required: true }));
    const [owner, repo] = repoFull.split('/');

    const token = process.env.GITHUB_TOKEN;
    if (!token) throw new Error('GITHUB_TOKEN is required');

    const octokit = github.getOctokit(token);

    const pr = await octokit.rest.pulls.get({ owner, repo, pull_number: prNum });
    const files = await octokit.paginate(octokit.rest.pulls.listFiles, { owner, repo, pull_number: prNum, per_page: 100 });
    const reviews = await octokit.paginate(octokit.rest.pulls.listReviews, { owner, repo, pull_number: prNum, per_page: 100 });
    const comments = await octokit.paginate(octokit.rest.pulls.listReviewComments, { owner, repo, pull_number: prNum, per_page: 100 });

    const commentsByFile = groupBy(comments, c => c.path || '(unknown)');

    const lines = [];
    lines.push('# PR Brief');
    lines.push('');
    lines.push(`Repo: ${owner}/${repo}`);
    lines.push(`PR: #${prNum} — ${pr.data.title}`);
    lines.push(`Author: ${pr.data.user?.login || 'unknown'}`);
    lines.push('');

    lines.push('## Description');
    lines.push(safe(pr.data.body) || '(empty)');
    lines.push('');

    lines.push('## Files changed');
    for (const f of files) lines.push(`- ${f.filename} (+${f.additions} -${f.deletions})`);
    lines.push('');

    lines.push('## Reviews');
    if (reviews.length === 0) {
      lines.push('- (none)');
    } else {
      for (const r of reviews) lines.push(`- ${r.user?.login || 'unknown'}: ${r.state} ${r.submitted_at || ''}`);
    }
    lines.push('');

    lines.push('## Review comments (grouped by file)');
    if (comments.length === 0) {
      lines.push('- (none)');
      lines.push('');
    } else {
      for (const [path, items] of commentsByFile.entries()) {
        lines.push(`### ${path}`);
        for (const c of items) {
          const loc = c.line ? `L${c.line}` : (c.original_line ? `L${c.original_line}` : '');
          lines.push(`- ${c.user?.login || 'unknown'} ${loc}: ${safe(c.body)}`);
        }
        lines.push('');
      }
    }

    fs.writeFileSync('PR_BRIEF.md', lines.join('\n') + '\n', 'utf-8');
    core.notice('Wrote PR_BRIEF.md');
  } catch (e) {
    core.setFailed(e?.stack || String(e));
  }
}

await main();
