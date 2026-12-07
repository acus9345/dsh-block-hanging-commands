import { test } from 'node:test'
import assert from 'node:assert/strict'
import { analyzeCommand, type RuleId } from '../src/rules.ts'

const blocked: Array<[string, RuleId]> = [
  ['vim src/index.ts', 'editor'],
  ['nano README.md', 'editor'],
  ['sudo vi /etc/hosts', 'editor'],
  ['cd app && emacs main.c', 'editor'],
  ['code --wait notes.md', 'editor'],
  ['subl -w notes.md', 'editor'],
  ['python', 'repl'],
  ['python3 -i script.py', 'repl'],
  ['node', 'repl'],
  ['psql -h localhost -U postgres mydb', 'repl'],
  ['mysql -u root', 'repl'],
  ['sqlite3 app.db', 'repl'],
  ['redis-cli -h 127.0.0.1', 'repl'],
  ['irb', 'repl'],
  ['bash', 'repl'],
  ['top', 'tui'],
  ['htop', 'tui'],
  ['yes', 'server'],
  ['watch -n 1 kubectl get pods', 'tui'],
  ['tmux attach -t dev', 'tui'],
  ['ssh deploy@prod', 'remote-shell'],
  ['ssh -i key.pem -p 2222 me@host', 'remote-shell'],
  ['ssh -N -L 5432:localhost:5432 bastion', 'remote-shell'],
  ['docker run -it ubuntu bash', 'container-tty'],
  ['docker exec -ti web sh', 'container-tty'],
  ['kubectl exec -it pod-1 -- bash', 'container-tty'],
  ['git commit', 'git-editor'],
  ['git commit -a', 'git-editor'],
  ['git commit --amend', 'git-editor'],
  ['git rebase --continue', 'git-editor'],
  ['git revert HEAD', 'git-editor'],
  ['git tag -a v1.0', 'git-editor'],
  ['git rebase -i HEAD~3', 'git-interactive'],
  ['git add -p', 'git-interactive'],
  ['git mergetool', 'git-interactive'],
  ['npm run dev', 'server'],
  ['pnpm dev', 'server'],
  ['yarn start', 'server'],
  ['npm start', 'server'],
  ['bun run serve', 'server'],
  ['npx vite', 'server'],
  ['next dev -p 3001', 'server'],
  ['python -m http.server 8000', 'server'],
  ['python manage.py runserver', 'server'],
  ['uvicorn app.main:app --reload', 'server'],
  ['flask run', 'server'],
  ['rails s', 'server'],
  ['php artisan serve', 'server'],
  ['docker compose up', 'server'],
  ['docker-compose up --build', 'server'],
  ['jupyter lab', 'server'],
  ['uv run uvicorn main:app', 'server'],
  ['npm run test:watch', 'watch'],
  ['npm test -- --watch', 'watch'],
  ['jest --watchAll', 'watch'],
  ['tsc -w', 'watch'],
  ['nodemon server.js', 'watch'],
  ['vitest watch', 'watch'],
  ['cargo watch -x test', 'watch'],
  ['ng test', 'watch'],
  ['tail -f logs/app.log', 'follow'],
  ['tail -F /var/log/syslog', 'follow'],
  ['journalctl -u nginx -f', 'follow'],
  ['docker logs -f web', 'follow'],
  ['kubectl logs -f deploy/api', 'follow'],
  ['kubectl port-forward svc/db 5432', 'follow'],
  ['ping google.com', 'follow'],
  ['nc -l 8080', 'follow'],
  ['npm init', 'prompt'],
  ['ssh-keygen -t ed25519', 'prompt'],
  ['crontab -e', 'prompt'],
  ['gh auth login', 'login'],
  ['npm login', 'login'],
  ['az login', 'login'],
  ['docker login ghcr.io', 'login'],
  ['bash -c "npm run dev"', 'server'],
  ['FOO=1 npm run dev', 'server'],
  ['npm install && npm run dev', 'server'],
]

const allowed: string[] = [
  'ls -la',
  'vim --version',
  'python script.py',
  'python -c "print(1)"',
  'python -m pytest -q',
  'python - <<EOF\nprint(1)\nEOF',
  'echo "select 1" | psql mydb',
  'psql -c "select 1" mydb',
  'mysql -e "show tables" app',
  'sqlite3 app.db "select count(*) from users"',
  'redis-cli PING',
  'node index.js',
  'node -e "console.log(1)"',
  'top -b -n 1',
  'top -bn1',
  'npm run dev:build',
  'pnpm run start:migrate',
  'jest --watchAll=false',
  'yes | npx shadcn@latest init',
  'code src/app.ts',
  'ssh host uptime',
  'ssh -o BatchMode=yes host "ls /srv"',
  'docker run --rm ubuntu echo hi',
  'docker exec web ls',
  'git commit -m "fix: thing"',
  'git commit -am "wip"',
  'git commit --amend --no-edit',
  'GIT_EDITOR=true git rebase --continue',
  'git -c core.editor=true rebase -i HEAD~2',
  'git revert --no-edit HEAD',
  'git log --oneline -n 5',
  'git add -A',
  'npm run build',
  'npm test',
  'pnpm test -- --run',
  'npx vitest run',
  'vitest run',
  'jest --ci',
  'tsc --noEmit',
  'vite build',
  'docker compose up -d',
  'docker compose up --wait',
  'tail -n 100 app.log',
  'ping -c 4 google.com',
  'npm run dev &',
  'nohup npm run dev > dev.log 2>&1 &',
  'timeout 10 npm run dev',
  'npm init -y',
  'ssh-keygen -t ed25519 -f key -N ""',
  'echo "$TOKEN" | gh auth login --with-token',
  'docker login -u me --password-stdin ghcr.io',
  'cat README.md | less',
  'less README.md',
  'man git',
  'sudo apt install -y curl',
  'apt-get install curl',
  'bash scripts/setup.sh',
  'bash -c "echo hi"',
  'npm run dev -- --help',
  'echo "vim is great"',
  "grep -r 'npm run dev' docs",
  'kubectl logs deploy/api --tail 50',
  'pnpm install',
  'yarn add lodash',
  'git status',
  'make test',
  'cargo test',
  'go test ./...',
]

for (const [cmd, rule] of blocked) {
  test(`blocks: ${cmd}`, () => {
    const finding = analyzeCommand(cmd, { pty: false })
    assert.ok(finding, `expected ${rule}`)
    assert.equal(finding.rule, rule)
    assert.ok(finding.suggestion.length > 0)
  })
}

for (const cmd of allowed) {
  test(`allows: ${cmd.split('\n')[0]}`, () => {
    assert.equal(analyzeCommand(cmd, { pty: false }), undefined)
  })
}

test('pty mode enables pager and prompt rules', () => {
  assert.equal(analyzeCommand('less README.md', { pty: true })?.rule, 'pager')
  assert.equal(analyzeCommand('sudo apt install curl', { pty: true })?.rule, 'tty-prompt')
  assert.equal(analyzeCommand('sudo -n systemctl restart nginx', { pty: true }), undefined)
  assert.equal(analyzeCommand('vitest', { pty: true })?.rule, 'watch')
  assert.equal(analyzeCommand('vitest', { pty: false }), undefined)
})

test('disabledRules turns a rule off', () => {
  assert.equal(analyzeCommand('npm run dev', { pty: false, disabledRules: ['server'] }), undefined)
})

test('PowerShell: Windows paths, .exe/.cmd names, call operator, cmdlets', () => {
  const ps = { pty: false, disabledRules: [], dialect: 'powershell' as const }
  const rule = (c: string): string | undefined => analyzeCommand(c, ps)?.rule
  assert.equal(rule('C:\\Python312\\python.exe'), 'repl')
  assert.equal(rule('& "C:\\Program Files\\nodejs\\npm.cmd" run dev'), 'server')
  assert.equal(rule('npm.cmd run dev'), 'server')
  assert.equal(rule('Get-Content .\\app.log -Wait'), 'follow')
  assert.equal(rule('Read-Host "name"'), undefined)
  assert.equal(analyzeCommand('Read-Host "name"', { dialect: 'powershell', pty: true })?.rule, 'prompt')
  assert.equal(rule('pwsh'), 'repl')
  assert.equal(rule('pwsh -Command "npm run dev"'), 'server')
  assert.equal(rule('cmd /c npm start'), 'server')
  assert.equal(rule('git commit; npm test'), 'git-editor')
  assert.equal(rule('cmd /c C:\\Python312\\python.exe'), 'repl')
  assert.equal(rule('cmd /c "C:\\Program Files\\nodejs\\npm.cmd" run dev'), 'server')
  assert.equal(rule('pwsh -Command & "C:\\Program Files\\nodejs\\npm.cmd" run dev'), 'server')
  for (const ok of ['python .\\scripts\\run.py', 'git commit -m "fix C:\\x"', 'npm run build; npm test', 'Get-Content .\\app.log -Tail 50', 'pwsh -File build.ps1']) assert.equal(rule(ok), undefined, ok)
})

test('regression fixes: wrappers, runners, CRLF heredocs, git sequence editor, pty npx', () => {
  // CRLF heredocs must terminate before subsequent chained commands
  assert.equal(analyzeCommand('python3 - <<EOF\r\nprint(1)\r\nEOF\r\n&& npm run dev', { pty: false })?.rule, 'server')
  assert.equal(analyzeCommand('python3 - <<EOF\r\nprint(1)\r\nEOF\r\n&& echo ok', { pty: false }), undefined)
  // Noclobber redirection >| must not split as a pipe into the filename
  assert.equal(analyzeCommand('echo hi >| top', { pty: false }), undefined)
  // POSIX compound keywords before commands
  assert.equal(analyzeCommand('if true; then npm run dev; fi', { pty: false })?.rule, 'server')
  assert.equal(analyzeCommand('for f in a; do python3; done', { pty: false })?.rule, 'repl')
  assert.equal(analyzeCommand('if false; then echo ok; else vim a.txt; fi', { pty: false })?.rule, 'editor')
  assert.equal(analyzeCommand('! vim a.txt', { pty: false })?.rule, 'editor')
  // Package runner value flags and watch flags without --
  assert.equal(analyzeCommand('npm --prefix apps/web run dev', { pty: false })?.rule, 'server')
  assert.equal(analyzeCommand('pnpm --filter api dev', { pty: false })?.rule, 'server')
  assert.equal(analyzeCommand('pnpm -F dev build', { pty: false }), undefined)
  assert.equal(analyzeCommand('yarn --cwd apps/web start', { pty: false })?.rule, 'server')
  assert.equal(analyzeCommand('bun --cwd apps/web dev', { pty: false })?.rule, 'server')
  assert.equal(analyzeCommand('pnpm test --watch', { pty: false })?.rule, 'watch')
  assert.equal(analyzeCommand('yarn test --watch', { pty: false })?.rule, 'watch')
  assert.equal(analyzeCommand('bun test --watch', { pty: false })?.rule, 'watch')
  assert.equal(analyzeCommand('npm -w packages/web test', { pty: false }), undefined)
  assert.equal(analyzeCommand('pnpm -w test', { pty: false }), undefined)
  assert.equal(analyzeCommand('vitest --run', { pty: true }), undefined)
  // npm exec preserves inner command flags
  assert.equal(analyzeCommand('npm exec tsc -w', { pty: false })?.rule, 'watch')
  assert.equal(analyzeCommand('npm exec -c "npm run dev"', { pty: false })?.rule, 'server')
  assert.equal(analyzeCommand('npm exec psql -c "select 1" mydb', { pty: false }), undefined)
  assert.equal(analyzeCommand('npm exec git commit -m "fix"', { pty: false }), undefined)
  // command -v / -V inspects without running
  assert.equal(analyzeCommand('command -v vim', { pty: false }), undefined)
  assert.equal(analyzeCommand('command -V python3', { pty: false }), undefined)
  assert.equal(analyzeCommand('command -pv htop', { pty: false }), undefined)
  assert.equal(analyzeCommand('command -p vim', { pty: false })?.rule, 'editor')
  // GIT_SEQUENCE_EDITOR only exempts rebase -i, not git commit
  assert.equal(analyzeCommand('GIT_SEQUENCE_EDITOR=: git commit', { pty: false })?.rule, 'git-editor')
  assert.equal(analyzeCommand('git -c sequence.editor=: commit', { pty: false })?.rule, 'git-editor')
  assert.equal(analyzeCommand('GIT_SEQUENCE_EDITOR=: git rebase -i HEAD~2', { pty: false }), undefined)
  // npx/pnpx on PTY still enforces tty-prompt unless -y/--yes/--no-install/--no, while server wins for npx vite
  assert.equal(analyzeCommand('npx cowsay hi', { pty: true })?.rule, 'tty-prompt')
  assert.equal(analyzeCommand('pnpx cowsay hi', { pty: true })?.rule, 'tty-prompt')
  assert.equal(analyzeCommand('npx -y cowsay hi', { pty: true }), undefined)
  assert.equal(analyzeCommand('npx vite', { pty: true })?.rule, 'server')
  // gcloud ADC non-login subcommands vs login
  assert.equal(analyzeCommand('gcloud auth application-default print-access-token', { pty: false }), undefined)
  assert.equal(analyzeCommand('gcloud auth application-default login', { pty: false })?.rule, 'login')
  // flask/python flags before subcommand or -m/-c
  assert.equal(analyzeCommand('flask --app app run', { pty: false })?.rule, 'server')
  assert.equal(analyzeCommand('python -u -m http.server 8000', { pty: false })?.rule, 'server')
  assert.equal(analyzeCommand('python -c"print(1)"', { pty: false }), undefined)
})

test('pass-2 regression fixes: heredocs, quoting, container flags, sudo, shell unwrapping, rules', () => {
  // Backslash-escaped heredoc delimiters must skip the body
  assert.equal(analyzeCommand('cat <<\\EOF\nvim a.txt\nEOF', { pty: false }), undefined)
  assert.equal(analyzeCommand('cat <<-\\EOF\n\tnpm run dev\nEOF\n&& echo ok', { pty: false }), undefined)
  assert.equal(analyzeCommand('cat <<\\EOF\necho hi\nEOF\n&& npm run dev', { pty: false })?.rule, 'server')
  // POSIX ANSI-C quoting ($'...') honors \' and \\ escapes
  assert.equal(analyzeCommand("echo $'don\\'t && npm run dev'", { pty: false }), undefined)
  assert.equal(analyzeCommand("git commit -m $'fix: don\\'t\\nvim'", { pty: false }), undefined)
  // PowerShell here-strings and block comments must not leak inner lines
  assert.equal(analyzeCommand("$s = @'\ndon't run\nnpm run dev\n'@\nWrite-Output $s", { pty: false, dialect: 'powershell' }), undefined)
  assert.equal(analyzeCommand('$s=@"\nsay "hi"\nvim a.txt\n"@\nWrite-Output $s', { pty: false, dialect: 'powershell' }), undefined)
  assert.equal(analyzeCommand('<#\nvim a.txt\nnpm run dev\n#>\nWrite-Output ok', { pty: false, dialect: 'powershell' }), undefined)
  assert.equal(analyzeCommand("pwsh -Command \"& { npm run dev }\"", { pty: false, dialect: 'powershell' })?.rule, 'server')
  assert.equal(analyzeCommand('{ vim a.txt; }', { pty: false })?.rule, 'editor')
  // Container/Kube subcommands with global flags and -f before logs
  assert.equal(analyzeCommand('docker compose -f compose.yml logs --tail 50', { pty: false }), undefined)
  assert.equal(analyzeCommand('docker-compose -f compose.yml logs --tail 50', { pty: false }), undefined)
  assert.equal(analyzeCommand('docker compose -f compose.yml logs -f', { pty: false })?.rule, 'follow')
  assert.equal(analyzeCommand('docker-compose -f compose.yml logs -f', { pty: false })?.rule, 'follow')
  assert.equal(analyzeCommand('docker exec web rm -f logs', { pty: false }), undefined)
  assert.equal(analyzeCommand('docker --context prod compose -f compose.yml up', { pty: false })?.rule, 'server')
  assert.equal(analyzeCommand('docker --context prod compose -f compose.yml up -d', { pty: false }), undefined)
  assert.equal(analyzeCommand('docker run -d -it ubuntu bash', { pty: false }), undefined)
  assert.equal(analyzeCommand('docker run -dit ubuntu bash', { pty: false }), undefined)
  assert.equal(analyzeCommand('docker run --interactive -t ubuntu bash', { pty: false })?.rule, 'container-tty')
  assert.equal(analyzeCommand('kubectl -n prod exec -it pod-1 -- bash', { pty: false })?.rule, 'container-tty')
  assert.equal(analyzeCommand('kubectl -n prod attach pod-1', { pty: false })?.rule, 'container-tty')
  assert.equal(analyzeCommand('kubectl -n prod port-forward svc/db 5432', { pty: false })?.rule, 'follow')
  assert.equal(analyzeCommand('kubectl -n prod logs -f deploy/api', { pty: false })?.rule, 'follow')
  assert.equal(analyzeCommand('kubectl -n prod logs deploy/api --tail 50', { pty: false }), undefined)
  assert.equal(analyzeCommand('kubectl events', { pty: false }), undefined)
  assert.equal(analyzeCommand('kubectl events -w', { pty: false })?.rule, 'follow')
  // sudo tty-prompt checks sudo's own flags, not the inner command's -n
  assert.equal(analyzeCommand('sudo tail -n 20 /var/log/syslog', { pty: true })?.rule, 'tty-prompt')
  assert.equal(analyzeCommand('sudo -n tail -n 20 /var/log/syslog', { pty: true }), undefined)
  // cmd /k keeps cmd open; script args after -File / script path must not trigger -Command / -c
  assert.equal(analyzeCommand('cmd /k echo hi', { pty: false, dialect: 'powershell' })?.rule, 'prompt')
  assert.equal(analyzeCommand('bash scripts/run.sh -c "npm run dev"', { pty: false }), undefined)
  assert.equal(analyzeCommand('pwsh -File build.ps1 -Command "npm run dev"', { pty: false, dialect: 'powershell' }), undefined)
  assert.equal(analyzeCommand('pwsh -ExecutionPolicy Bypass -Command "npm run dev"', { pty: false, dialect: 'powershell' })?.rule, 'server')
  // Outer stdin/stdout pipe propagation into single-command subshells
  assert.equal(analyzeCommand('echo "print(1)" | bash -c "python3"', { pty: false }), undefined)
  assert.equal(analyzeCommand('bash -c "yes" | head', { pty: false }), undefined)
  // Package runner exec with leading flags, bun --hot, vite --config build, manage.py on Windows
  assert.equal(analyzeCommand('pnpm --filter api exec vite', { pty: false })?.rule, 'server')
  assert.equal(analyzeCommand('npm --prefix apps/web exec tsc -w', { pty: false })?.rule, 'watch')
  assert.equal(analyzeCommand('pnpm dlx -p cowsay vim', { pty: false })?.rule, 'editor')
  assert.equal(analyzeCommand('bun --hot src/index.ts', { pty: false })?.rule, 'watch')
  assert.equal(analyzeCommand('bun run --hot server.ts', { pty: false })?.rule, 'watch')
  assert.equal(analyzeCommand('vite --config vite.prod.ts build', { pty: false }), undefined)
  assert.equal(analyzeCommand('vitest --root app watch', { pty: false })?.rule, 'watch')
  assert.equal(analyzeCommand('vitest run watch', { pty: false }), undefined)
  assert.equal(analyzeCommand('python .\\manage.py runserver', { pty: false, dialect: 'powershell' })?.rule, 'server')
  assert.equal(analyzeCommand('python -m fastapi dev main.py', { pty: false })?.rule, 'server')
  // git tag compact flags, clj aliases, ssh-keygen clustered read-only flags
  assert.equal(analyzeCommand('git tag -a v1.0 -m"release"', { pty: false }), undefined)
  assert.equal(analyzeCommand('git tag -am "release" v1.0', { pty: false }), undefined)
  assert.equal(analyzeCommand('git tag -as v1.0', { pty: false })?.rule, 'git-editor')
  assert.equal(analyzeCommand('clj -M:test', { pty: false }), undefined)
  assert.equal(analyzeCommand('ssh-keygen -lf id_ed25519.pub', { pty: false }), undefined)
})
