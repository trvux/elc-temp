#!/usr/bin/env python3
"""Writes ecosystem.config.js for pm2 (deploy.yml). Runs on the VPS, in /var/www/elc-tem.

  python3 -I write-ecosystem.py          write ecosystem.config.js here, from the environment
  python3 -I write-ecosystem.py --check  only check ROUTING (the runner does this before rsync)

ROUTING comes from the Actions variable `vars.ROUTING`: off | on | enforce. Not set means `on`
(log only), the state production has. It is never `enforce` unless someone sets it. Because the
file always carries ROUTING, the `pm2 delete && pm2 start` fallback keeps it too.

One forked instance, as the server really runs. Cluster with 2 is decided after 1.5.
"""
import json
import os
import sys

MODES = ("off", "on", "enforce")


def routing_mode(env):
    mode = env.get("ROUTING", "") or "on"
    if mode not in MODES:
        sys.exit(f"ROUTING must be one of {', '.join(MODES)} (Actions variable ROUTING), got {mode!r}")
    return mode


def config(env, home):
    return {
        "apps": [
            {
                "name": "elc-tem",
                "script": "server.js",
                "instances": 1,
                "exec_mode": "fork",
                "listen_timeout": 10000,
                "kill_timeout": 5000,
                "env": {
                    "PORT": "3000",
                    "HOSTNAME": "127.0.0.1",
                    "NODE_ENV": "production",
                    "GOOGLE_SERVICE_ACCOUNT_JSON": env.get("GOOGLE_SERVICE_ACCOUNT_JSON", ""),
                    "GO_API_URL": "http://localhost:8090",
                    "ROUTING": routing_mode(env),
                    "ROUTING_SNAPSHOT": os.path.join(home, ".elc-routing/table.json"),
                    # Same value as at build time, or Server Actions fail with "Failed to find Server Action".
                    "NEXT_SERVER_ACTIONS_ENCRYPTION_KEY": env.get("NEXT_SERVER_ACTIONS_ENCRYPTION_KEY", ""),
                },
            }
        ]
    }


def write(path, env, home):
    text = "module.exports = " + json.dumps(config(env, home)) + ";\n"
    # The file holds secrets: lock the mode before anything is written.
    fd = os.open(path, os.O_WRONLY | os.O_CREAT, 0o600)
    try:
        os.fchmod(fd, 0o600)
        os.ftruncate(fd, 0)
        os.write(fd, text.encode())
    finally:
        os.close(fd)


def main(argv, env):
    if argv == ["--check"]:
        routing_mode(env)
        return 0
    if argv:
        sys.exit("usage: write-ecosystem.py [--check]")
    write("ecosystem.config.js", env, os.path.expanduser("~"))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:], os.environ))
