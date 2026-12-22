# Test trip policies on a disposable loopback-only PostgreSQL cluster, never the user's database.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$work = Join-Path $root ('.temp/trip-' + [guid]::NewGuid().ToString('N'))
$data = Join-Path $work 'data'
$port = Get-Random -Minimum 55000 -Maximum 64000
$previous = $env:PGPASSWORD
$started = $false
New-Item -ItemType Directory -Path $work | Out-Null
try {
    $env:PGPASSWORD = [guid]::NewGuid().ToString('N')
    $passwordFile = Join-Path $work 'password'
    Set-Content -LiteralPath $passwordFile -Value $env:PGPASSWORD -Encoding ascii
    & initdb -D $data -U postgres -A scram-sha-256 "--pwfile=$passwordFile" -E UTF8 --locale=C
    if ($LASTEXITCODE) { throw 'Cluster initialization failed.' }
    & pg_ctl -D $data -l (Join-Path $work 'server.log') -o "-h 127.0.0.1 -p $port" -w start
    if ($LASTEXITCODE) { throw 'Test server failed to start.' }
    $started = $true
    # Only emulate the Auth objects used by this migration. No Supabase services run here.
    $bootstrap = @"
create role anon;
create role authenticated;
create schema auth;
create table auth.users (id uuid primary key, aud text, role text, email text);
create function auth.uid() returns uuid language sql stable as
'select nullif(current_setting(''request.jwt.claim.sub'', true), '''')::uuid';
grant usage on schema auth to authenticated, anon;
"@
    $migration = Join-Path $root 'migrations/20261222090000_conductor_trip_foundation.sql'
    & psql -X -w -h 127.0.0.1 -p $port -U postgres -d postgres -v ON_ERROR_STOP=1 -c $bootstrap -f $migration -f (Join-Path $root 'seed.sql') -f (Join-Path $PSScriptRoot 'trip_access.sql')
    if ($LASTEXITCODE) { throw 'Trip database verification failed.' }
} finally {
    $env:PGPASSWORD = $previous
    if ($started) {
        & pg_ctl -D $data -m fast -w stop
        if ($LASTEXITCODE) { throw "Check test server at $data before cleanup." }
    }
    $resolved = (Resolve-Path -LiteralPath $work).Path
    if ($resolved -eq $work -and (Split-Path $resolved -Parent) -eq (Join-Path $root '.temp')) {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
