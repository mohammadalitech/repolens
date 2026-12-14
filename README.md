# RepoLens

**Understand any public GitHub repository at a glance.**

RepoLens is a lightweight, responsive repository explorer built with HTML, CSS and vanilla JavaScript. Enter a GitHub repository URL or `owner/repository` and get a compact report powered by the GitHub REST API.

## Live demo

Try RepoLens: https://mohammadalitech.github.io/repolens/

Source code: https://github.com/mohammadalitech/repolens

## Features

- Repository overview: description, visibility, primary language and license.
- Key metrics: stars, forks, open issues (GitHub’s count can include pull requests) and watchers.
- Language breakdown based on bytes reported by GitHub.
- Root directory browser for files and folders.
- Recent commit summaries.
- Top contributors by contribution count.
- Project details: default branch, creation date, last push and repository size.
- Rule-based project observations, including README/license presence and recent push activity.
- Responsive dark interface for desktop and mobile.

## Run locally

No build step, package manager or API key is required.

1. Clone the repository:
   ```bash
   git clone https://github.com/mohammadalitech/repolens.git
   cd repolens
   ```
2. Open `index.html` in a browser, or serve the folder with a local static server:
   ```bash
   python -m http.server 8000
   ```
3. Visit `http://localhost:8000`.

## How it works

The browser makes read-only requests to these GitHub REST API endpoints:

- `GET /repos/{owner}/{repo}`
- `GET /repos/{owner}/{repo}/languages`
- `GET /repos/{owner}/{repo}/contents`
- `GET /repos/{owner}/{repo}/commits`
- `GET /repos/{owner}/{repo}/contributors`

The app uses public endpoints and does not ask for a GitHub token. GitHub applies unauthenticated API rate limits, so repeated requests may temporarily be blocked. Private repositories are not supported.

## Insights are not an AI audit

The insight panel uses transparent rules over repository metadata (for example, whether a README or license is present and how recently the repository was pushed). It does not read or understand the full source code, run security scans, or use a machine-learning model.

## Project structure

\`\`\`text
repolens/
├── index.html
├── styles.css
├── app.js
├── README.md
├── LICENSE
├── .gitignore
├── tests/
│   └── smoke.test.cjs
└── .github/
    └── workflows/
        └── deploy.yml
\`\`\`

## Tests

The deployment workflow runs JavaScript syntax validation and Node.js smoke tests with `node --test` before publishing the site.

## Contributing

Issues and pull requests are welcome. For substantial changes, open an issue first to discuss the proposal.

## License

Released under the MIT License. See [LICENSE](LICENSE).

---

Built by [Mohammadali](https://github.com/mohammadalitech). Data is provided by the [GitHub REST API](https://docs.github.com/en/rest).